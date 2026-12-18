import { createSignal } from "solid-js";

// Where the keys go while browsing: the rail of sections, or the section beside it.
const FOCUS_REGISTRY = { sidebar: {}, pane: {} } as const;

// What the keys do: browse, type into the filter, the command line or the finder, extend a
// visual selection, or read the keys.
const MODE_REGISTRY = {
	normal: {},
	filter: {},
	command: {},
	visual: {},
	finder: {},
	help: {},
} as const;

type Focus = keyof typeof FOCUS_REGISTRY;
type Mode = keyof typeof MODE_REGISTRY;

const [focus, setFocus] = createSignal<Focus>("pane");
const [mode, setMode] = createSignal<Mode>("normal");

const isPaneFocused = () => focus() === "pane";
const isSidebarFocused = () => focus() === "sidebar";

export { isPaneFocused, isSidebarFocused, mode, setFocus, setMode };
