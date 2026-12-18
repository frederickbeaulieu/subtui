import { chunk } from "es-toolkit";
import { For } from "solid-js";

import { type TextKey, translate } from "@/i18n/i18n.ts";
import { JUMP_BOTTOM_KEY, JUMP_TOP_KEY } from "@/lib/keys.ts";
import { fit } from "@/lib/text.ts";
import { SECTION_REGISTRY, SECTIONS } from "@/state/sections.ts";
import { theme } from "@/themes/themes.ts";

const WIDTH = 74;
const COLUMNS = 3;
const BORDER_ROWS = 2;
const PADDING = 1;
const ARROW = "→";
// Above the hint and bottom lines.
const BOTTOM_OFFSET = 2;
const RIGHT_OFFSET = 2;
const COLUMN_WIDTH = Math.floor((WIDTH - 2 * (PADDING + 1)) / COLUMNS);
// The key, the arrow and their spaces.
const LABEL_WIDTH = COLUMN_WIDTH - 5;

// What each key after g does: the list's ends, then the sections.
const JUMPS: { key: string; label: TextKey }[] = [
	{ key: JUMP_TOP_KEY, label: "jumps.top" },
	{ key: JUMP_BOTTOM_KEY, label: "jumps.bottom" },
	...SECTIONS.map((section) => ({
		key: SECTION_REGISTRY[section].jump,
		label: SECTION_REGISTRY[section].name,
	})),
];

const ROWS = Math.ceil(JUMPS.length / COLUMNS);

// After g: the keys that can follow, in columns, until one is pressed.
export const WhichKey = () => (
	<box
		position="absolute"
		bottom={BOTTOM_OFFSET}
		right={RIGHT_OFFSET}
		zIndex={1}
		width={WIDTH}
		height={ROWS + BORDER_ROWS + 1}
		border
		borderStyle="rounded"
		borderColor={theme.focus}
		backgroundColor={theme.surface}
		title={`${JUMP_TOP_KEY} …`}
		titleColor={theme.focus}
		paddingX={PADDING}
		paddingTop={1}
		flexDirection="row"
	>
		<For each={chunk(JUMPS, ROWS)}>
			{(column) => (
				<box flexDirection="column" width={COLUMN_WIDTH}>
					<For each={column}>
						{(jump) => (
							<text wrapMode="none" bg={theme.surface}>
								<b style={{ fg: theme.highlight, bg: theme.surface }}>
									{jump.key}
								</b>
								<span style={{ fg: theme.muted, bg: theme.surface }}>
									{" "}
									{ARROW}{" "}
								</span>
								<span style={{ fg: theme.fg, bg: theme.surface }}>
									{fit(translate(jump.label), LABEL_WIDTH)}
								</span>
							</text>
						)}
					</For>
				</box>
			)}
		</For>
	</box>
);
