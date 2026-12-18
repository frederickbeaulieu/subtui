import { useKeyboard } from "@opentui/solid";
import { type Accessor, createMemo, createSignal, For, Show } from "solid-js";
import type { Child } from "subsonic-api";

import { type MessageKey, type TextKey, translate } from "@/i18n/i18n.ts";
import {
	BACK_KEY,
	COMMAND_CHARACTER,
	SUGGESTION_NEXT_KEYS,
	SUGGESTION_PREVIOUS_KEYS,
	TAB_KEY,
} from "@/lib/keys.ts";
import { useQuit } from "@/lib/quit.ts";
import { HINTS, registerHints } from "@/state/hints.ts";
import { components, type Focus, focus } from "@/state/navigation.ts";
import {
	clearQueue,
	continueWith,
	current,
	cycleRepeat,
	next,
	play,
	previous,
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

const SUGGESTION_LIMIT = 8;
// Exact names that win over a longer command they prefix: :q quits, as in vim, rather than
// opening the queue.
const COMMAND_ALIASES: Partial<Record<string, string>> = { q: "quit" };

const ACTION_REGISTRY = {
	artwork: { description: "commands.artwork" },
	pause: { description: "commands.pause" },
	next: { description: "commands.next" },
	previous: { description: "commands.previous" },
	shuffle: { description: "commands.shuffle" },
	repeat: { description: "commands.repeat" },
	random: { description: "commands.random" },
	mix: { description: "commands.mix" },
	top: { description: "commands.top" },
	clear: { description: "commands.clear" },
	quit: { description: "commands.quit" },
} satisfies Record<string, { description: MessageKey }>;

type Action = keyof typeof ACTION_REGISTRY;

const ACTIONS = Object.keys(ACTION_REGISTRY) as Action[];

// A command returns a message instead of running when it cannot: the bar stays open to show it.
type Command = {
	name: string;
	description: string;
	run: () => TextKey | undefined;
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

	const [text, setText] = createSignal("");
	const [highlighted, setHighlighted] = createSignal(0);
	const [error, setError] = createSignal<string>();
	let returnFocus: Focus = "pane";

	// Each returns a message when it cannot run, undefined when it ran.
	const runAction: Record<Action, () => TextKey | undefined> = {
		artwork: () => void toggleArtwork(),
		pause: () => void togglePause(),
		next: () => void next(),
		previous: () => void previous(),
		shuffle: () => void toggleShuffle(),
		repeat: () => void cycleRepeat(),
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
			run: () => void setActiveSection(section),
		})),
		...ACTIONS.map((action) => ({
			name: action,
			description: translate(ACTION_REGISTRY[action].description),
			run: runAction[action],
		})),
	];

	const typed = () => text().trim().toLowerCase();
	const matches = createMemo(() =>
		commands.filter((candidate) => candidate.name.startsWith(typed())),
	);

	const open = () => {
		returnFocus = focus();
		setText("");
		setHighlighted(0);
		setError(undefined);
		command.set();
	};

	const close = () => components[returnFocus].set();

	const run = () => {
		const chosen =
			commands.find(
				(candidate) => candidate.name === (COMMAND_ALIASES[typed()] ?? typed()),
			) ?? matches()[highlighted()];
		if (chosen === undefined) {
			setError(translate("commands.unknown", { name: typed() }));
			return;
		}
		const message = chosen.run();
		if (message !== undefined) {
			setError(translate(message));
			return;
		}
		close();
	};

	const moveHighlight = (delta: number) => {
		const next = highlighted() + delta;
		if (next >= 0 && next < Math.min(matches().length, SUGGESTION_LIMIT)) {
			setHighlighted(next);
		}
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
								<For each={matches().slice(0, SUGGESTION_LIMIT)}>
									{(candidate, index) => (
										<box
											flexDirection="row"
											justifyContent="space-between"
											backgroundColor={
												index() === highlighted() ? theme.selectionBg : theme.bg
											}
										>
											<text
												fg={
													index() === highlighted()
														? theme.selectionFg
														: theme.fg
												}
											>
												{candidate.name}
											</text>
											<text fg={theme.muted}>{candidate.description}</text>
										</box>
									)}
								</For>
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
							setError(undefined);
						}}
						onSubmit={run}
					/>
				</box>
			</box>
		</Show>
	);
};
