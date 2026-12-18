import { homedir } from "node:os";
import { join } from "node:path";

export const SUBSONIC_URL = process.env.SUBSONIC_URL || "demo.navidrome.org";
export const SUBSONIC_USERNAME = process.env.SUBSONIC_USERNAME || "demo";
export const SUBSONIC_PASSWORD = process.env.SUBSONIC_PASSWORD || "demo";
// THEME is the name of a JSON file in the root themes/ folder, without its extension.
export const DEFAULT_THEME = "tokyonight";
export const THEME = process.env.THEME || DEFAULT_THEME;
export const THEME_VARIANT = process.env.THEME_VARIANT || "dark";
export const LOCALE = process.env.LANG || "en";
// The socket of the mpv that plays the music: an app started later finds it there and
// takes over what it plays.
export const MPV_SOCKET =
	process.env.MPV_SOCKET || join(homedir(), ".cache", "subtui", "mpv.sock");
