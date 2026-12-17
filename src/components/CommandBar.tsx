import { useKeyboard } from "@opentui/solid";
import { type Accessor, createMemo, createSignal, For, Show } from "solid-js";

import { type MessageKey, translate } from "@/i18n/i18n.ts";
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
	cycleRepeat,
	next,
	previous,
	togglePause,
	toggleShuffle,
} from "@/state/player.ts";
import {
	SECTION_REGISTRY,
	SECTIONS,
	setActiveSection,
} from "@/state/sections.ts";
import { toggleArtwork } from "@/state/settings.ts";
import { theme } from "@/themes/themes.ts";

const SUGGESTION_LIMIT = 8;

const ACTION_REGISTRY = {
	artwork: { description: "commands.artwork" },
	pause: { description: "commands.pause" },
	next: { description: "commands.next" },
	previous: { description: "commands.previous" },
	shuffle: { description: "commands.shuffle" },
	repeat: { description: "commands.repeat" },
	quit: { description: "commands.quit" },
} satisfies Record<string, { description: MessageKey }>;

type Action = keyof typeof ACTION_REGISTRY;

const ACTIONS = Object.keys(ACTION_REGISTRY) as Action[];

type Command = { name: string; description: string; run: () => void };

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

	const runAction: Record<Action, () => void> = {
		artwork: toggleArtwork,
		pause: togglePause,
		next,
		previous,
		shuffle: toggleShuffle,
		repeat: cycleRepeat,
		quit: () => void quit(),
	};

	const commands: Command[] = [
		...SECTIONS.map((section) => ({
			name: section,
			description: translate("commands.goTo", {
				section: translate(SECTION_REGISTRY[section].name),
			}),
			run: () => setActiveSection(section),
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
			commands.find((candidate) => candidate.name === typed()) ??
			matches()[highlighted()];
		if (chosen === undefined) {
			setError(translate("commands.unknown", { name: typed() }));
			return;
		}
		close();
		chosen.run();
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
