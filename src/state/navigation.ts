import { createSignal } from "solid-js";

// Where the keys go while browsing: the rail of sections, or the section beside it.
const FOCUS_REGISTRY = { sidebar: {}, pane: {} } as const;

// What the keys do: browse, type into the filter, the command line or the finder, extend a
// visual selection, or read the keys. An overlay is a box drawn over the view.
const MODE_REGISTRY = {
	normal: { isOverlay: false },
	filter: { isOverlay: false },
	command: { isOverlay: true },
	visual: { isOverlay: false },
	finder: { isOverlay: true },
	help: { isOverlay: true },
} as const;

type Focus = keyof typeof FOCUS_REGISTRY;
type Mode = keyof typeof MODE_REGISTRY;

const [focus, setFocus] = createSignal<Focus>("pane");
const [mode, setMode] = createSignal<Mode>("normal");

const isPaneFocused = () => focus() === "pane";
const isSidebarFocused = () => focus() === "sidebar";

export {
	isPaneFocused,
	isSidebarFocused,
	MODE_REGISTRY,
	mode,
	setFocus,
	setMode,
};
