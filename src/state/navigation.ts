import { createSignal } from "solid-js";
import { tagsOf } from "@/lib/tags.ts";

// Where the keys go while browsing: the rail of sections, or the section beside it.
const FOCUS_REGISTRY = { sidebar: {}, pane: {} } as const;

// What the keys do: browse, type into the filter, the command line, the finder, the login
// form or the theme picker, extend a visual selection, or read the keys. An overlay is a box
// drawn over the view.
const MODE_REGISTRY = {
	normal: { isOverlay: false },
	filter: { isOverlay: false },
	command: { isOverlay: true },
	visual: { isOverlay: false },
	finder: { isOverlay: true },
	help: { isOverlay: true },
	login: { isOverlay: true },
	themes: { isOverlay: true },
} as const;

const FOCUS = tagsOf(FOCUS_REGISTRY);

const MODE = tagsOf(MODE_REGISTRY);

type Focus = keyof typeof FOCUS_REGISTRY;
type Mode = keyof typeof MODE_REGISTRY;

const [focus, setFocus] = createSignal<Focus>(FOCUS.pane);
const [mode, setMode] = createSignal<Mode>(MODE.normal);

const isPaneFocused = () => focus() === FOCUS.pane;
const isSidebarFocused = () => focus() === FOCUS.sidebar;

export {
	isPaneFocused,
	isSidebarFocused,
	MODE,
	MODE_REGISTRY,
	mode,
	setFocus,
	setMode,
};
