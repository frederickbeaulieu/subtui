import { expect, test } from "bun:test";

import { formatPlayTime, parsePlayTime } from "@/lib/time.ts";

test("parsePlayTime reads minutes and seconds, or seconds alone", () => {
	expect(parsePlayTime("1:30")).toBe(90);
	expect(parsePlayTime("0:05")).toBe(5);
	expect(parsePlayTime("90")).toBe(90);
	expect(parsePlayTime("0")).toBe(0);
});

test("parsePlayTime refuses anything else", () => {
	for (const text of ["", "abc", "1:", ":30", "1:30:00", "1.5", "-10", "+10"]) {
		expect(parsePlayTime(text)).toBeUndefined();
	}
});

test("parsePlayTime reads what formatPlayTime writes", () => {
	expect(parsePlayTime(formatPlayTime(187))).toBe(187);
});
