export const NEXT_KEYS: readonly string[] = ["j", "down"];
export const PREVIOUS_KEYS: readonly string[] = ["k", "up"];
export const LEFT_KEYS: readonly string[] = ["h", "left"];
export const RIGHT_KEYS: readonly string[] = ["l", "right"];

// Compared with the typed character (key.sequence), not key.name: on layouts where / needs Shift
// (French Canadian), the terminal reports the base key, such as 3 or ., as the name.
export const SEARCH_CHARACTER = "/";

export const BACK_KEY = "escape";
export const CONFIRM_KEY = "return";
export const QUIT_KEY = "q";
