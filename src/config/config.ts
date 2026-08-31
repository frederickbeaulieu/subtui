// Constants for Subsonic server
export const SUBSONIC_URL = process.env.SUBSONIC_URL || "demo.navidrome.org";
export const SUBSONIC_USERNAME = process.env.SUBSONIC_USERNAME || "demo";
export const SUBSONIC_PASSWORD = process.env.SUBSONIC_PASSWORD || "demo";
// Theme selection (Should be the name of the .json file in themes/ folder)
export const THEME = process.env.THEME || "tokyonight";
export const THEME_VARIANT = process.env.THEME_VARIANT || "dark";
// Locale selection (From the LANG environment variable)
export const LOCALE = process.env.LANG || "en";
