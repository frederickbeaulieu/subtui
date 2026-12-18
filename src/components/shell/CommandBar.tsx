import { useKeyboard, useTerminalDimensions } from "@opentui/solid";
import { clamp } from "es-toolkit";
import {
	type Accessor,
	createEffect,
	createMemo,
	createSignal,
	For,
	Show,
} from "solid-js";
import type { Child } from "subsonic-api";

import { type MessageKey, type TextKey, translate } from "@/i18n/i18n.ts";
import { actionFor, INPUT_KEYS, keysLabel, NORMAL_KEYS } from "@/lib/keys.ts";
import { useQuit } from "@/lib/quit.ts";
import { fit, fitStart } from "@/lib/text.ts";
import { parsePlayTime } from "@/lib/time.ts";
import { consume } from "@/state/keymap.ts";
import {
	isErrorMessage,
	type Message,
	message,
	showError,
} from "@/state/messages.ts";
import { mode, setFocus, setMode } from "@/state/navigation.ts";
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
	getRandomSongs,
	getSimilarSongs,
	getTopSongs,
	PLAY_MODE_SIZE,
} from "@/subsonic/api.ts";
import { switchTheme, THEME_CHOICES, theme } from "@/themes/themes.ts";

// The popup takes up to this share of the terminal's rows; past it the suggestions scroll
// with the highlight.
const SUGGESTION_SHARE = 0.6;
const POPUP_BORDER_ROWS = 2;
const MIN_SUGGESTIONS = 3;
const POPUP_MAX_WIDTH = 96;
const NAME_WIDTH = 10;
const POPUP_PADDING = 1;
// Between a command's name, its description and its keys.
const NAME_GAP = 1;
const KEYS_GAP = 2;
// Exact names that win over a longer command they prefix: :q quits, as in vim, rather than
// opening the queue.
const COMMAND_ALIASES: Partial<Record<string, string>> = { q: "quit" };
// A command's name, then its argument, as in "volume 40".
const ARGUMENT_SEPARATOR = /\s+/;
// A seek's time is from where the song is when it starts with one of these: seek +10.
const SEEK_DIRECTIONS: Partial<Record<string, number>> = { "+": 1, "-": -1 };
const PROMPT = ":";
// Between a command and its argument, in a suggestion that holds both: theme tokyonight-dark.
const ARGUMENT_JOIN = " ";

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
	quit: { description: "commands.quit" },
} satisfies Record<string, { description: MessageKey }>;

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
type Command = {
	name: string;
	description: string;
	keys: string;
	run: (argument: string) => TextKey | undefined;
};

const [text, setText] = createSignal("");
const [highlighted, setHighlighted] = createSignal(0);
// The first suggestion shown.
const [offset, setOffset] = createSignal(0);
const [error, setError] = createSignal<string>();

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

const close = () => setMode("normal");

const resetSuggestions = () => {
	setHighlighted(0);
	setOffset(0);
	setError(undefined);
};

// Each returns a message when it cannot run, undefined when it ran.
const createActions = (
	quit: () => void,
): Record<Action, (argument: string) => TextKey | undefined> => ({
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
		if (!THEME_CHOICES.includes(argument)) return "commands.themeUnknown";
		void switchTheme(argument);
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
	quit: () => void quit(),
});

const createCommands = (quit: () => void): Command[] => {
	const actions = createActions(quit);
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
			name: `theme ${choice}`,
			description: "",
			keys: "",
			run: () => actions.theme(choice),
		})),
	];
};

// Opened with : while browsing: the typed command on the bottom line, the suggestions in a
// box above it, each with what it does and the key that does the same. Otherwise the line
// shows the last message.
export const CommandBar = () => {
	const quit = useQuit();
	const dimensions = useTerminalDimensions();
	const commands = createCommands(quit);

	const isOpen = () => mode() === "command";
	const words = () => text().trim().toLowerCase().split(ARGUMENT_SEPARATOR);
	const typedName = () => words()[0] ?? "";
	const argument = () => words().slice(1).join(ARGUMENT_JOIN);
	const typed = () => words().join(ARGUMENT_JOIN);
	// A suggestion with its argument, such as a theme, shows only once its command is typed:
	// the themes would bury the other commands.
	const matches = createMemo(() =>
		commands.filter((candidate) =>
			candidate.name.includes(ARGUMENT_JOIN)
				? text().includes(ARGUMENT_JOIN) && candidate.name.startsWith(typed())
				: candidate.name.startsWith(typedName()),
		),
	);
	const visibleCount = () =>
		Math.max(
			Math.floor(dimensions().height * SUGGESTION_SHARE) - POPUP_BORDER_ROWS,
			MIN_SUGGESTIONS,
		);
	// The window moves only as far as it must to keep the highlight in it, after a resize too.
	const windowStart = (highlight: number) =>
		clamp(offset(), Math.max(highlight - visibleCount() + 1, 0), highlight);
	const shown = createMemo(() => {
		const start = windowStart(highlighted());
		return matches().slice(start, start + visibleCount());
	});
	const isHighlighted = (row: number) =>
		row + windowStart(highlighted()) === highlighted();
	const popupWidth = () => Math.min(POPUP_MAX_WIDTH, dimensions().width);
	// Wider for a name with its argument, such as a theme's.
	const nameWidth = () =>
		Math.max(NAME_WIDTH, ...shown().map((candidate) => candidate.name.length));
	const descriptionWidth = (candidate: Command) =>
		popupWidth() -
		2 * (POPUP_PADDING + 1) -
		nameWidth() -
		(candidate.keys === "" ? 0 : candidate.keys.length + KEYS_GAP) -
		NAME_GAP;

	const run = () => {
		const name = COMMAND_ALIASES[typedName()] ?? typedName();
		const suggestion = matches()[highlighted()];
		const chosen = suggestion?.name.includes(ARGUMENT_JOIN)
			? suggestion
			: (commands.find((candidate) => candidate.name === name) ?? suggestion);
		if (chosen === undefined) {
			setError(translate("commands.unknown", { name: typedName() }));
			return;
		}
		const failure = chosen.run(argument());
		if (failure !== undefined) {
			setError(translate(failure));
			return;
		}
		close();
	};

	const moveHighlight = (delta: number) => {
		const target = highlighted() + delta;
		if (target < 0 || target >= matches().length) return;
		setOffset(windowStart(target));
		setHighlighted(target);
	};

	createEffect(() => {
		if (!isOpen()) return;
		setText("");
		resetSuggestions();
	});

	useKeyboard((key) => {
		if (!isOpen()) return;
		switch (actionFor(INPUT_KEYS, key)) {
			case "close":
				close();
				break;
			case "next":
				moveHighlight(1);
				break;
			case "previous":
				moveHighlight(-1);
				break;
			case "complete": {
				const suggestion = matches()[highlighted()];
				if (suggestion !== undefined) setText(`${suggestion.name} `);
				break;
			}
			default:
				return;
		}
		consume(key);
	});

	return (
		<>
			<Show when={isOpen() && matches().length > 0}>
				<box
					position="absolute"
					bottom={1}
					left={0}
					zIndex={1}
					width={popupWidth()}
					height={shown().length + POPUP_BORDER_ROWS}
					border
					borderStyle="rounded"
					borderColor={theme.border}
					backgroundColor={theme.surface}
					title={translate("commands.title")}
					titleColor={theme.muted}
					bottomTitle={`${highlighted() + 1}/${matches().length}`}
					bottomTitleAlignment="right"
					paddingX={POPUP_PADDING}
					flexDirection="column"
				>
					<For each={shown()}>
						{(candidate, row) => {
							const background = () =>
								isHighlighted(row()) ? theme.element : theme.surface;
							return (
								<box
									flexDirection="row"
									justifyContent="space-between"
									backgroundColor={background()}
								>
									<text wrapMode="none" bg={background()}>
										<span
											style={{
												fg: isHighlighted(row()) ? theme.selectionFg : theme.fg,
												bg: background(),
											}}
										>
											{isHighlighted(row()) ? (
												<b>{fitStart(candidate.name, nameWidth())}</b>
											) : (
												fitStart(candidate.name, nameWidth())
											)}{" "}
										</span>
										<span style={{ fg: theme.muted, bg: background() }}>
											{fit(candidate.description, descriptionWidth(candidate))}
										</span>
									</text>
									<text fg={theme.highlight} bg={background()} flexShrink={0}>
										{candidate.keys}
									</text>
								</box>
							);
						}}
					</For>
				</box>
			</Show>
			<box height={1} flexShrink={0} flexDirection="row" paddingX={2}>
				<Show
					when={isOpen()}
					fallback={
						<Show when={message()}>
							{(shownMessage: Accessor<Message>) => (
								<text
									wrapMode="none"
									fg={
										isErrorMessage(shownMessage()) ? theme.error : theme.success
									}
								>
									{isErrorMessage(shownMessage()) ? (
										<b>{shownMessage().text}</b>
									) : (
										shownMessage().text
									)}
								</text>
							)}
						</Show>
					}
				>
					<text fg={theme.focus} flexShrink={0}>
						<b>{PROMPT}</b>
					</text>
					<input
						focused={isOpen()}
						value={text()}
						flexGrow={1}
						backgroundColor={theme.bg}
						focusedBackgroundColor={theme.bg}
						textColor={theme.fg}
						focusedTextColor={theme.fg}
						cursorColor={theme.fg}
						onInput={(value) => {
							setText(value);
							resetSuggestions();
						}}
						onSubmit={run}
					/>
					<Show when={error()}>
						{(shownError: Accessor<string>) => (
							<text fg={theme.error} flexShrink={0}>
								{shownError()}
							</text>
						)}
					</Show>
				</Show>
			</box>
		</>
	);
};
