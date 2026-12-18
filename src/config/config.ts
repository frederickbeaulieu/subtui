import { homedir } from "node:os";
import { join } from "node:path";

// THEME is the name of a JSON file in the root themes/ folder, without its extension. Either
// variable wins over the theme :theme kept.
export const DEFAULT_THEME = "tokyonight";
export const THEME = process.env.THEME || undefined;
export const THEME_VARIANT = process.env.THEME_VARIANT || undefined;
export const LOCALE = process.env.LANG || "en";
// The socket of the mpv that plays the music: an app started later finds it there and
// takes over what it plays.
export const MPV_SOCKET =
	process.env.MPV_SOCKET || join(homedir(), ".cache", "subtui", "mpv.sock");
