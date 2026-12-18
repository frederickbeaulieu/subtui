import { DIVIDER_GAP } from "@/lib/layout.ts";
import { theme } from "@/themes/themes.ts";

// A vertical line between two parts of a view: a box with only its left border.
export const Divider = () => (
	<box
		width={1}
		marginX={DIVIDER_GAP}
		border={["left"]}
		borderColor={theme.surface}
		flexShrink={0}
	/>
);
