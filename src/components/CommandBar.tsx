import { useKeyboard, useTerminalDimensions } from "@opentui/solid";
import { clamp } from "es-toolkit";
import { type Accessor, createMemo, createSignal, For, Show } from "solid-js";
import type { Child } from "subsonic-api";

import { type MessageKey, type TextKey, translate } from "@/i18n/i18n.ts";
import {
	BACK_KEY,
	COMMAND_CHARACTER,
	PLAYER_KEYS,
	QUIT_KEY,
	SUGGESTION_NEXT_KEYS,
	SUGGESTION_PREVIOUS_KEYS,
	TAB_KEY,
} from "@/lib/keys.ts";
import { useQuit } from "@/lib/quit.ts";
import { parsePlayTime } from "@/lib/time.ts";
import { HINTS, registerHints } from "@/state/hints.ts";
import { components, type Focus, focus } from "@/state/navigation.ts";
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
	showMessage,
	togglePause,
	toggleShuffle,
} from "@/state/player.ts";
import {
	SECTION_REGISTRY,
	SECTIONS,
	setActiveSection,
} from "@/state/sections.ts";
import { toggleArtwork } from "@/state/settings.ts";
import {
	getRandomSongs,
	getSimilarSongs,
	getTopSongs,
	PLAY_MODE_SIZE,
} from "@/subsonic/api.ts";
import { theme } from "@/themes/themes.ts";

// The suggestions' box takes up to this share of the terminal's rows, leaving the browser
// room to draw; past it the suggestions scroll with the highlight.
const SUGGESTION_SHARE = 0.6;
// The box's two borders and the line that says which suggestions show.
const SUGGESTION_FRAME_ROWS = 3;
const MIN_SUGGESTIONS = 3;
// Exact names that win over a longer command they prefix: :q quits, as in vim, rather than
// opening the queue.
const COMMAND_ALIASES: Partial<Record<string, string>> = { q: "quit" };
// A command's name, then its argument, as in "volume 40".
const ARGUMENT_SEPARATOR = /\s+/;
// Keys that print as nothing visible.
const KEY_LABELS: Partial<Record<string, string>> = { " ": "space" };
const KEY_GAP = "  ";
// A seek's time is from where the song is when it starts with one of these: seek +10.
const SEEK_DIRECTIONS: Partial<Record<string, number>> = { "+": 1, "-": -1 };

const ACTION_REGISTRY = {
	artwork: { description: "commands.artwork" },
	pause: { description: "commands.pause" },
	next: { description: "commands.next" },
	previous: { description: "commands.previous" },
	seek: { description: "commands.seek" },
	shuffle: { description: "commands.shuffle" },
	repeat: { description: "commands.repeat" },
	volume: { description: "commands.volume" },
	random: { description: "commands.random" },
	mix: { description: "commands.mix" },
	top: { description: "commands.top" },
	clear: { description: "commands.clear" },
	quit: { description: "commands.quit" },
} satisfies Record<string, { description: MessageKey }>;

type Action = keyof typeof ACTION_REGISTRY;

const ACTIONS = Object.keys(ACTION_REGISTRY) as Action[];

// The keys that do the same while browsing, shown beside the command: the bar is where the
// keys are listed.
const ACTION_KEYS: Partial<Record<Action, readonly string[]>> = {
	pause: PLAYER_KEYS.togglePause,
	next: PLAYER_KEYS.next,
	previous: PLAYER_KEYS.previous,
	seek: [PLAYER_KEYS.seekBack[0], PLAYER_KEYS.seekForward[0]],
	shuffle: PLAYER_KEYS.shuffle,
	repeat: PLAYER_KEYS.repeat,
	// = is + without Shift: not worth listing.
	volume: [PLAYER_KEYS.volumeDown[0], PLAYER_KEYS.volumeUp[0]],
	quit: [QUIT_KEY],
};

// A command returns a message instead of running when it cannot: the bar stays open to show it.
type Command = {
	name: string;
	description: string;
	keys: string;
	run: (argument: string) => TextKey | undefined;
};

const keysLabel = (keys: readonly string[] = []) =>
	keys.map((key) => KEY_LABELS[key] ?? key).join("/");

// The volume command's argument: a percent from silence to full, else undefined.
const parsePercent = (argument: string) => {
	const percent = Number(argument);
	return argument !== "" && percent >= 0 && percent <= MAX_VOLUME
		? percent
		: undefined;
};

// Loads songs for a play mode; a mode that finds none says so on the player line.
const loadPlayMode = (
	load: () => Promise<Child[]>,
	start: (songs: Child[]) => void,
) =>
	void load().then(
		(songs) =>
			songs.length > 0 ? start(songs) : showMessage("player.noSongs"),
		() => showMessage("player.noSongs"),
	);

const command = components.command;

// Bindings are written as ctrl+n; OpenTUI reports the n with a ctrl flag.
const keyName = (key: { name: string; ctrl: boolean }) =>
	key.ctrl ? `ctrl+${key.name}` : key.name;

// Opened with : from the sidebar or a pane, as in tuitui: suggestions above, the typed command below.
export const CommandBar = () => {
	const quit = useQuit();
	const dimensions = useTerminalDimensions();

	const [text, setText] = createSignal("");
	const [highlighted, setHighlighted] = createSignal(0);
	// The first suggestion shown.
	const [offset, setOffset] = createSignal(0);
	const [error, setError] = createSignal<string>();
	let returnFocus: Focus = "pane";

	// Each returns a message when it cannot run, undefined when it ran.
	const runAction: Record<Action, (argument: string) => TextKey | undefined> = {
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
	};

	const commands: Command[] = [
		...SECTIONS.map((section) => ({
			name: section,
			description: translate("commands.goTo", {
				section: translate(SECTION_REGISTRY[section].name),
			}),
			keys: "",
			run: () => void setActiveSection(section),
		})),
		...ACTIONS.map((action) => ({
			name: action,
			description: translate(ACTION_REGISTRY[action].description),
			keys: keysLabel(ACTION_KEYS[action]),
			run: runAction[action],
		})),
	];

	const words = () => text().trim().toLowerCase().split(ARGUMENT_SEPARATOR);
	const typedName = () => words()[0] ?? "";
	const argument = () => words().slice(1).join(" ");
	const matches = createMemo(() =>
		commands.filter((candidate) => candidate.name.startsWith(typedName())),
	);
	const visibleCount = () =>
		Math.max(
			Math.floor(dimensions().height * SUGGESTION_SHARE) -
				SUGGESTION_FRAME_ROWS,
			MIN_SUGGESTIONS,
		);
	// The window moves only as far as it must to keep the highlight in it, after a resize too.
	const windowStart = (highlight: number) =>
		clamp(offset(), Math.max(highlight - visibleCount() + 1, 0), highlight);
	const shown = createMemo(() => {
		const start = windowStart(highlighted());
		return matches().slice(start, start + visibleCount());
	});
	const isScrolling = () => matches().length > visibleCount();
	const isHighlighted = (row: number) =>
		row + windowStart(highlighted()) === highlighted();
	const range = () => {
		const start = windowStart(highlighted());
		return translate("commands.range", {
			first: start + 1,
			last: start + shown().length,
			total: matches().length,
		});
	};

	const open = () => {
		returnFocus = focus();
		setText("");
		setHighlighted(0);
		setOffset(0);
		setError(undefined);
		command.set();
	};

	const close = () => components[returnFocus].set();

	const run = () => {
		const chosen =
			commands.find(
				(candidate) =>
					candidate.name === (COMMAND_ALIASES[typedName()] ?? typedName()),
			) ?? matches()[highlighted()];
		if (chosen === undefined) {
			setError(translate("commands.unknown", { name: typedName() }));
			return;
		}
		const message = chosen.run(argument());
		if (message !== undefined) {
			setError(translate(message));
			return;
		}
		close();
	};

	const moveHighlight = (delta: number) => {
		const next = highlighted() + delta;
		if (next < 0 || next >= matches().length) return;
		setOffset(windowStart(next));
		setHighlighted(next);
	};

	registerHints({
		isActive: command.isFocused,
		hints: () => [HINTS.close, HINTS.suggestions, HINTS.complete, HINTS.run],
	});

	useKeyboard((key) => {
		const isBrowsing =
			components.sidebar.isFocused() || components.pane.isFocused();
		if (isBrowsing && key.sequence === COMMAND_CHARACTER) {
			key.preventDefault();
			open();
			return;
		}
		if (!command.isFocused()) return;
		const name = keyName(key);
		if (name === BACK_KEY) close();
		else if (SUGGESTION_NEXT_KEYS.includes(name)) moveHighlight(1);
		else if (SUGGESTION_PREVIOUS_KEYS.includes(name)) moveHighlight(-1);
		else if (name === TAB_KEY) {
			const suggestion = matches()[highlighted()];
			if (suggestion !== undefined) setText(suggestion.name);
		} else return;
		key.preventDefault();
	});

	return (
		<Show when={command.isFocused()}>
			<box flexDirection="column" flexShrink={0}>
				<Show when={error() !== undefined || matches().length > 0}>
					<box
						border
						borderColor={theme.borderFocused}
						paddingX={1}
						flexDirection="column"
					>
						<Show
							when={error()}
							fallback={
								<>
									<For each={shown()}>
										{(candidate, row) => (
											<box
												flexDirection="row"
												justifyContent="space-between"
												backgroundColor={
													isHighlighted(row()) ? theme.selectionBg : theme.bg
												}
											>
												<text
													fg={
														isHighlighted(row()) ? theme.selectionFg : theme.fg
													}
												>
													{candidate.name}
													<b style={{ fg: theme.accent }}>
														{candidate.keys === ""
															? ""
															: `${KEY_GAP}${candidate.keys}`}
													</b>
												</text>
												<text fg={theme.muted}>{candidate.description}</text>
											</box>
										)}
									</For>
									<Show when={isScrolling()}>
										<text fg={theme.muted}>{range()}</text>
									</Show>
								</>
							}
						>
							{(message: Accessor<string>) => (
								<text fg={theme.error}>{message()}</text>
							)}
						</Show>
					</box>
				</Show>
				<box flexDirection="row" height={1} paddingX={1}>
					<text fg={theme.muted}>{COMMAND_CHARACTER}</text>
					<input
						focused={command.isFocused()}
						value={text()}
						flexGrow={1}
						backgroundColor={theme.bg}
						focusedBackgroundColor={theme.bg}
						textColor={theme.fg}
						focusedTextColor={theme.fg}
						onInput={(value) => {
							setText(value);
							setHighlighted(0);
							setOffset(0);
							setError(undefined);
						}}
						onSubmit={run}
					/>
				</box>
			</box>
		</Show>
	);
};
