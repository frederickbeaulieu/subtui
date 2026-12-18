import { readdirSync, readFileSync } from "node:fs";
import { basename, extname, join } from "node:path";

const THEMES_FOLDER = join(import.meta.dir, "..", "..", "themes");
const THEME_EXTENSION = ".json";

// Imported as a macro, so it runs when the code is bundled and its result is written into
// the code: the installed binary carries every theme and reads no themes folder.
export const readThemeFiles = (): Record<string, unknown> =>
	Object.fromEntries(
		readdirSync(THEMES_FOLDER)
			.filter((file) => extname(file) === THEME_EXTENSION)
			.map((file) => [
				basename(file, THEME_EXTENSION),
				JSON.parse(readFileSync(join(THEMES_FOLDER, file), "utf8")),
			]),
	);
