import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

// The module reads the config file when it loads: an empty folder keeps the real one out.
const folder = await mkdtemp(join(tmpdir(), "subtui-themes-"));
process.env.XDG_CONFIG_HOME = folder;
const { startingChoice } = await import("@/themes/themes.ts");

afterAll(() => rm(folder, { recursive: true, force: true }));

describe("startingChoice", () => {
	test("starts on the theme :theme kept", () => {
		expect(startingChoice(undefined, undefined, "nord-light")).toBe(
			"nord-light",
		);
	});

	test("lets THEME and THEME_VARIANT win over the kept theme", () => {
		expect(startingChoice("dracula", "light", "nord-light")).toBe(
			"dracula-light",
		);
		expect(startingChoice(undefined, "light", "nord-light")).toBe(
			"tokyonight-light",
		);
	});

	test("falls back to the default for what no theme file has", () => {
		expect(startingChoice(undefined, undefined, "gone-dark")).toBe(
			"tokyonight-dark",
		);
		expect(startingChoice(undefined, undefined, 42)).toBe("tokyonight-dark");
		expect(startingChoice("gone", "dusk", undefined)).toBe("tokyonight-dark");
	});
});
