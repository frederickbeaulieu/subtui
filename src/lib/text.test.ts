import { expect, test } from "bun:test";

import { fit, fitEnd, fitStart } from "@/lib/text.ts";

test("text is cut to its width, the cut shown", () => {
	expect(fit("Abbey Road", 20)).toBe("Abbey Road");
	expect(fit("Abbey Road", 6)).toBe("Abbey…");
	expect(fit("Abbey Road", 0)).toBe("");
});

test("text is padded to its width, on either side", () => {
	expect(fitEnd("3:07", 6)).toBe("  3:07");
	expect(fitStart("Help", 6)).toBe("Help  ");
	expect(fitStart("Yellow Submarine", 6)).toBe("Yello…");
});
