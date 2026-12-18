import { expect, test } from "bun:test";
import type { KeyEvent } from "@opentui/core";

import { actionFor, INPUT_KEYS, keyOf, NORMAL_KEYS } from "@/lib/keys.ts";

const press = (name: string, sequence: string, ctrl = false) =>
	({ name, sequence, ctrl }) as KeyEvent;

test("typed keys are matched by what they type, whatever key made them", () => {
	// A French Canadian layout reports Shift+3 for /, and Shift+. for :.
	expect(actionFor(NORMAL_KEYS, press("3", "/"))).toBe("filter");
	expect(actionFor(NORMAL_KEYS, press(".", ":"))).toBe("command");
	expect(actionFor(NORMAL_KEYS, press("g", "G"))).toBe("bottom");
	expect(actionFor(NORMAL_KEYS, press("space", " "))).toBe("togglePause");
});

test("special keys are matched by name, and ctrl by its letter", () => {
	expect(keyOf(press("escape", "\u001b"))).toBe("escape");
	expect(actionFor(NORMAL_KEYS, press("down", "\u001b[B"))).toBe("down");
	expect(actionFor(NORMAL_KEYS, press("d", "\u0004", true))).toBe(
		"halfPageDown",
	);
	expect(actionFor(INPUT_KEYS, press("n", "\u000e", true))).toBe("next");
});

test("no two actions share a key", () => {
	const keys = Object.values(NORMAL_KEYS).flat();
	expect(new Set(keys).size).toBe(keys.length);
});
