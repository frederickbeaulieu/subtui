import { expect, test } from "bun:test";

import { tagsOf } from "@/lib/tags.ts";

test("tagsOf names each entry of a registry after itself", () => {
	expect(tagsOf({ albums: { jump: "A" }, songs: 0 })).toEqual({
		albums: "albums",
		songs: "songs",
	});
});
