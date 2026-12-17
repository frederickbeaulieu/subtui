export const NEXT_KEYS: readonly string[] = ["j", "down"];
export const PREVIOUS_KEYS: readonly string[] = ["k", "up"];
// Rows moved at once with Shift, as in a select.
export const FAST_STEP = 5;
export const LEFT_KEYS: readonly string[] = ["h", "left"];
export const RIGHT_KEYS: readonly string[] = ["l", "right"];

// Compared with the typed character (key.sequence), not key.name: on layouts where / or : needs Shift
// (French Canadian), the terminal reports the base key, such as 3 or ., as the name.
export const SEARCH_CHARACTER = "/";
export const COMMAND_CHARACTER = ":";

export const BACK_KEY = "escape";
export const CONFIRM_KEY = "return";
export const QUIT_KEY = "q";
export const TAB_KEY = "tab";
export const SUGGESTION_NEXT_KEYS: readonly string[] = ["down", "ctrl+n"];
export const SUGGESTION_PREVIOUS_KEYS: readonly string[] = ["up", "ctrl+p"];

// Playback, while browsing. Compared with the typed character, like / and :.
export const PLAYER_KEYS = {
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
export const ENQUEUE_CHARACTER = "a";
export const REMOVE_CHARACTER = "d";
export const NOW_PLAYING_CHARACTER = "o";
