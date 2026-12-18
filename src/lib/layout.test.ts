import { expect, test } from "bun:test";

import { letterSpaced, scrollWindow, tilesPerRow } from "@/lib/layout.ts";

test("tiles fit their width, the last without its gap", () => {
	expect(tilesPerRow(15)).toBe(1);
	expect(tilesPerRow(16)).toBe(1);
	expect(tilesPerRow(33)).toBe(2);
	expect(tilesPerRow(94)).toBe(5);
});

test("the window follows the cursor as little as it must", () => {
	// Rows 0 to 9 shown: a cursor inside them moves nothing.
	expect(scrollWindow(0, 5, 10, 50)).toBe(0);
	// Past the bottom, the cursor's row becomes the last shown.
	expect(scrollWindow(0, 12, 10, 50)).toBe(3);
	// Above the top, it becomes the first.
	expect(scrollWindow(20, 4, 10, 50)).toBe(4);
	// Never past the end, as after the list got shorter.
	expect(scrollWindow(45, 47, 10, 50)).toBe(40);
	expect(scrollWindow(3, 2, 10, 5)).toBe(0);
});

test("headings are spaced out, words further apart", () => {
	expect(letterSpaced("Up next")).toBe("U P   N E X T");
	expect(letterSpaced("À suivre")).toBe("À   S U I V R E");
});
