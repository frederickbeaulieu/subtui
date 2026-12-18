import type { KeyEvent } from "@opentui/core";
import { tagsOf } from "@/lib/tags.ts";

// Keys OpenTUI names rather than types: they are matched by name, every other key by the
// character typed. On layouts where / or : needs Shift (French Canadian), the terminal
// reports the base key, such as 3 or ., as the name, so a typed key is never matched by name.
const NAMED_KEYS: readonly string[] = [
	"up",
	"down",
	"left",
	"right",
	"return",
	"escape",
	"tab",
	"backspace",
];

// What each key does while browsing.
export const NORMAL_KEYS = {
	down: ["j", "down"],
	up: ["k", "up"],
	fastDown: ["J"],
	fastUp: ["K"],
	left: ["h", "left"],
	right: ["l", "right"],
	sidebar: ["ctrl+h"],
	pane: ["ctrl+l"],
	previousTab: ["H"],
	nextTab: ["L"],
	filter: ["/"],
	command: [":"],
	back: ["escape"],
	activate: ["return"],
	enqueue: ["a"],
	remove: ["d"],
	nowPlaying: ["o"],
	quit: ["q"],
	jump: ["g"],
	bottom: ["G"],
	halfPageDown: ["ctrl+d"],
	halfPageUp: ["ctrl+u"],
	visual: ["V", "v"],
	help: ["?"],
	finder: ["ctrl+p", "ctrl+f"],
	togglePause: [" "],
	next: ["n"],
	previous: ["p"],
	seekBack: [","],
	seekForward: ["."],
	volumeDown: ["-"],
	volumeUp: ["+", "="],
	shuffle: ["s"],
	repeat: ["r"],
} as const satisfies Record<string, readonly string[]>;

// After g: g goes to the top, as in Vim; the sections take theirs from the rail.
export const JUMP_TOP_KEY = "g";
export const JUMP_BOTTOM_KEY = "G";
// A count before a move repeats it: 5j. 0 only continues a count.
export const COUNT_DIGITS = /^[1-9]$/;
export const COUNT_CONTINUE = "0";

// Rows moved at once with J and K, and with ctrl+d and ctrl+u.
export const FAST_STEP = 5;
export const HALF_PAGE = 10;

// While typing: in the filter, the command line, the finder, the login form and the theme
// picker.
export const INPUT_KEYS = {
	close: ["escape"],
	confirm: ["return"],
	complete: ["tab"],
	erase: ["backspace"],
	next: ["ctrl+n", "down", "ctrl+j"],
	previous: ["ctrl+p", "up", "ctrl+k"],
} as const satisfies Record<string, readonly string[]>;

// Keys the screen writes shorter than OpenTUI names them, or that print as nothing visible.
const KEY_LABELS: Partial<Record<string, string>> = {
	" ": "space",
	escape: "esc",
	return: "enter",
};
const KEY_SEPARATOR = "/";
const SPACED_KEY_SEPARATOR = " / ";

export const NORMAL_ACTION = tagsOf(NORMAL_KEYS);

export const INPUT_ACTION = tagsOf(INPUT_KEYS);

export type NormalAction = keyof typeof NORMAL_KEYS;

// A binding's first key as the screen writes it: as typed, but esc, enter and space.
export const keyLabel = ([first = ""]: readonly string[]) =>
	KEY_LABELS[first] ?? first;

// Several bindings at once, as the screen lists them: -/+.
export const keysLabel = (...bindings: (readonly string[])[]) =>
	bindings.map(keyLabel).join(KEY_SEPARATOR);

// The same, spaced, where the keys stand on their own: j / k.
export const spacedKeysLabel = (...bindings: (readonly string[])[]) =>
	bindings.map(keyLabel).join(SPACED_KEY_SEPARATOR);

// The key as the bindings above write it: ctrl+d, return, j, G, space as " ".
export const keyOf = (key: KeyEvent) => {
	if (key.ctrl) return `ctrl+${key.name}`;
	if (NAMED_KEYS.includes(key.name)) return key.name;
	return key.sequence;
};

export const actionFor = <Action extends string>(
	bindings: Record<Action, readonly string[]>,
	key: KeyEvent,
) => {
	const typed = keyOf(key);
	return (Object.keys(bindings) as Action[]).find((action) =>
		bindings[action].includes(typed),
	);
};
