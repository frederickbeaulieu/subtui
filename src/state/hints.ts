import { type Accessor, createSignal, onCleanup } from "solid-js";

import type { MessageKey } from "@/i18n/i18n.ts";

// keys is shown as typed (k/j, esc), only the label is translated.
type Hint = { keys: string; label: MessageKey };

const HINTS = {
	navigate: { keys: "k/j", label: "hints.navigate" },
	column: { keys: "h/l", label: "hints.column" },
	filter: { keys: "/", label: "hints.filter" },
	clearFilter: { keys: "esc", label: "hints.clearFilter" },
	back: { keys: "esc", label: "hints.back" },
	sidebar: { keys: "ctrl+h", label: "hints.sidebar" },
	pane: { keys: "ctrl+l", label: "hints.pane" },
	apply: { keys: "enter", label: "hints.apply" },
	clear: { keys: "esc", label: "hints.clear" },
	tabs: { keys: "S-h/S-l", label: "hints.tabs" },
	quit: { keys: "q", label: "hints.quit" },
	command: { keys: ":", label: "hints.command" },
	close: { keys: "esc", label: "hints.close" },
	suggestions: { keys: "C-n/C-p", label: "hints.navigate" },
	complete: { keys: "tab", label: "hints.complete" },
	run: { keys: "enter", label: "hints.run" },
	play: { keys: "enter", label: "hints.play" },
	enqueue: { keys: "a", label: "hints.enqueue" },
	playPause: { keys: "space", label: "hints.playPause" },
	skip: { keys: "n/p", label: "hints.skip" },
	volume: { keys: "-/+", label: "hints.volume" },
	remove: { keys: "d", label: "hints.remove" },
	nowPlaying: { keys: "o", label: "hints.nowPlaying" },
} as const satisfies Record<string, Hint>;

type HintSource = { isActive: Accessor<boolean>; hints: Accessor<Hint[]> };

const [sources, setSources] = createSignal<HintSource[]>([]);

// The hint bar shows the most recently registered source that is active, so a component
// mounted inside another (the filter box in a pane) takes over while it has the focus.
const registerHints = (source: HintSource) => {
	setSources((current) => [...current, source]);
	onCleanup(() =>
		setSources((current) => current.filter((other) => other !== source)),
	);
};

const activeHints = () =>
	sources()
		.findLast((source) => source.isActive())
		?.hints() ?? [];

export { activeHints, HINTS, type Hint, registerHints };
