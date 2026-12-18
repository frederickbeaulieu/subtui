import { expect, test } from "bun:test";

import { clampIndex, wrapIndex } from "@/lib/lists.ts";

test("clampIndex keeps an index on a row of the list", () => {
	expect(clampIndex(-1, 5)).toBe(0);
	expect(clampIndex(2, 5)).toBe(2);
	expect(clampIndex(9, 5)).toBe(4);
	expect(clampIndex(3, 0)).toBe(0);
});

test("wrapIndex goes around both ends", () => {
	expect(wrapIndex(3, 3)).toBe(0);
	expect(wrapIndex(-1, 3)).toBe(2);
	expect(wrapIndex(1, 3)).toBe(1);
});
