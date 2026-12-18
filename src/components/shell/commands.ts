import type { Child } from "subsonic-api";

import { forgetAccount, isSetByEnvironment } from "@/config/account.ts";

import { type MessageKey, type TextKey, translate } from "@/i18n/i18n.ts";
import { errorText } from "@/lib/errors.ts";
import { keysLabel, NORMAL_KEYS } from "@/lib/keys.ts";
import { tagsOf } from "@/lib/tags.ts";
import { parsePlayTime } from "@/lib/time.ts";
import { showError } from "@/state/messages.ts";
import { MODE, setFocus, setMode } from "@/state/navigation.ts";
import {
	clearQueue,
	continueWith,
	current,
	cycleRepeat,
	MAX_VOLUME,
	next,
	play,
	previous,
	seek,
	seekTo,
	setVolumeLevel,
	togglePause,
	toggleShuffle,
} from "@/state/player.ts";
import { goToSection, SECTION_REGISTRY, SECTIONS } from "@/state/sections.ts";
import { toggleArtwork } from "@/state/settings.ts";
import {
	ACCOUNT,
	getRandomSongs,
	getSimilarSongs,
	getTopSongs,
	PLAY_MODE_SIZE,
} from "@/subsonic/api.ts";
import { switchTheme, THEME_CHOICES } from "@/themes/themes.ts";

// Exact names that win over a longer command they prefix: :q quits, as in vim, rather than
// opening the queue.
const COMMAND_ALIASES: Partial<Record<string, string>> = { q: "quit" };
// A command's name, then its argument, as in "volume 40".
const ARGUMENT_SEPARATOR = /\s+/;
// A seek's time is from where the song is when it starts with one of these: seek +10.
const SEEK_DIRECTIONS: Partial<Record<string, number>> = { "+": 1, "-": -1 };
// Between a command and its argument, in a suggestion that holds both: theme tokyonight-dark.
export const ARGUMENT_JOIN = " ";

const ACTION_REGISTRY = {
	artwork: { description: "commands.artwork" },
	pause: { description: "commands.pause" },
	next: { description: "commands.next" },
	previous: { description: "commands.previous" },
	seek: { description: "commands.seek" },
	shuffle: { description: "commands.shuffle" },
	repeat: { description: "commands.repeat" },
	volume: { description: "commands.volume" },
	theme: { description: "commands.theme" },
	random: { description: "commands.random" },
	mix: { description: "commands.mix" },
	top: { description: "commands.top" },
	clear: { description: "commands.clear" },
	login: { description: "commands.login" },
	logout: { description: "commands.logout" },
	quit: { description: "commands.quit" },
} satisfies Record<string, { description: MessageKey }>;

const COMMAND_ACTION = tagsOf(ACTION_REGISTRY);

type Action = keyof typeof ACTION_REGISTRY;

const ACTIONS = Object.keys(ACTION_REGISTRY) as Action[];

// The keys that do the same while browsing, shown beside the command: the popup is where the
// keys are listed.
const ACTION_KEYS: Partial<Record<Action, string>> = {
	pause: keysLabel(NORMAL_KEYS.togglePause),
	next: keysLabel(NORMAL_KEYS.next),
	previous: keysLabel(NORMAL_KEYS.previous),
	seek: keysLabel(NORMAL_KEYS.seekBack, NORMAL_KEYS.seekForward),
	shuffle: keysLabel(NORMAL_KEYS.shuffle),
	repeat: keysLabel(NORMAL_KEYS.repeat),
	volume: keysLabel(NORMAL_KEYS.volumeDown, NORMAL_KEYS.volumeUp),
	quit: keysLabel(NORMAL_KEYS.quit),
};

// A command returns a message instead of running when it cannot: the line stays open to show it.
export type Command = {
	name: string;
	description: string;
	keys: string;
	run: (argument: string) => TextKey | undefined;
};

// How a command leaves: quitting, or starting again on another account.
type Exits = { quit: () => void; restart: () => void };

// The volume command's argument: a percent from silence to full, else undefined.
const parsePercent = (argument: string) => {
	const percent = Number(argument);
	return argument !== "" && percent >= 0 && percent <= MAX_VOLUME
		? percent
		: undefined;
};

// Loads songs for a play mode; a mode that finds none says so.
const loadPlayMode = (
	load: () => Promise<Child[]>,
	start: (songs: Child[]) => void,
) =>
	void load().then(
		(songs) =>
			songs.length > 0 ? start(songs) : showError(translate("player.noSongs")),
		() => showError(translate("player.noSongs")),
	);

// Each returns a message when it cannot run, undefined when it ran.
const createActions = ({
	quit,
	restart,
}: Exits): Record<Action, (argument: string) => TextKey | undefined> => ({
	artwork: () => void toggleArtwork(),
	pause: () => void togglePause(),
	next: () => void next(),
	previous: () => void previous(),
	seek: (argument) => {
		if (current() === undefined) return "commands.nothingPlaying";
		const direction = SEEK_DIRECTIONS[argument.charAt(0)];
		const seconds = parsePlayTime(
			direction === undefined ? argument : argument.slice(1),
		);
		if (seconds === undefined) return "commands.seekFormat";
		if (direction === undefined) seekTo(seconds);
		else seek(direction * seconds);
	},
	shuffle: () => void toggleShuffle(),
	repeat: () => void cycleRepeat(),
	volume: (argument) => {
		const percent = parsePercent(argument);
		if (percent === undefined) return "commands.volumeRange";
		setVolumeLevel(percent);
	},
	theme: (argument) => {
		if (argument === "") {
			setMode(MODE.themes);
			return;
		}
		if (!switchTheme(argument)) return "commands.themeUnknown";
	},
	random: () => loadPlayMode(() => getRandomSongs(PLAY_MODE_SIZE), play),
	mix: () => {
		const song = current();
		if (song === undefined) return "commands.nothingPlaying";
		return loadPlayMode(
			async () =>
				(await getSimilarSongs(song.id)).filter(
					(similar) => similar.id !== song.id,
				),
			continueWith,
		);
	},
	top: () => {
		const artistId = current()?.artistId;
		if (artistId === undefined) return "commands.nothingPlaying";
		return loadPlayMode(() => getTopSongs(artistId), continueWith);
	},
	clear: () => void clearQueue(),
	login: () => {
		if (isSetByEnvironment()) return "commands.environment";
		setMode(MODE.login);
	},
	logout: () => {
		if (isSetByEnvironment()) return "commands.environment";
		if (ACCOUNT === undefined) return;
		void forgetAccount(ACCOUNT).then(
			() => {
				// The queue's stream addresses hold the credentials just forgotten.
				clearQueue();
				restart();
			},
			(error: unknown) =>
				showError(
					translate("commands.logoutFailed", { reason: errorText(error) }),
				),
		);
	},
	quit: () => void quit(),
});

export const createCommands = (exits: Exits): Command[] => {
	const actions = createActions(exits);
	return [
		...SECTIONS.map((section) => ({
			name: section,
			description: translate("commands.goTo", {
				section: translate(SECTION_REGISTRY[section].name),
			}),
			keys: "",
			run: () => {
				goToSection(section);
				setFocus("pane");
				return undefined;
			},
		})),
		...ACTIONS.map((action) => ({
			name: action,
			description: translate(ACTION_REGISTRY[action].description),
			keys: ACTION_KEYS[action] ?? "",
			run: actions[action],
		})),
		// One per theme, so the popup lists them as :theme is typed.
		...THEME_CHOICES.map((choice) => ({
			name: `${COMMAND_ACTION.theme}${ARGUMENT_JOIN}${choice}`,
			description: "",
			keys: "",
			run: () => actions.theme(choice),
		})),
	];
};

// The typed line: the command's name, then its argument.
export const parseCommand = (text: string) => {
	const words = text.trim().toLowerCase().split(ARGUMENT_SEPARATOR);
	const name = words[0] ?? "";
	return {
		name,
		argument: words.slice(1).join(ARGUMENT_JOIN),
		typed: words.join(ARGUMENT_JOIN),
		resolved: COMMAND_ALIASES[name] ?? name,
	};
};
