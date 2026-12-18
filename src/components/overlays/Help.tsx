import { For } from "solid-js";

import { type TextKey, translate } from "@/i18n/i18n.ts";
import {
	JUMP_TOP_KEY,
	keyLabel,
	NORMAL_KEYS,
	spacedKeysLabel,
} from "@/lib/keys.ts";
import { fit } from "@/lib/text.ts";
import { theme } from "@/themes/themes.ts";

const MAX_WIDTH = 118;
// The space after a group's longest keys.
const KEYS_GAP = 2;
const PADDING = 2;
const MARGIN = 2;
// The counts row's example: 5j moves five rows down, 12G goes to line 12.
const COUNT_EXAMPLE = 5;
const LINE_EXAMPLE = 12;

// Every key, by what it is for. The keys come from their bindings; only what they do is
// translated.
const HELP_GROUPS: { title: TextKey; rows: [string, TextKey][] }[] = [
	{
		title: "help.move",
		rows: [
			[spacedKeysLabel(NORMAL_KEYS.down, NORMAL_KEYS.up), "help.downUp"],
			[spacedKeysLabel(NORMAL_KEYS.fastDown, NORMAL_KEYS.fastUp), "help.fast"],
			[spacedKeysLabel(NORMAL_KEYS.left, NORMAL_KEYS.right), "help.columns"],
			[
				spacedKeysLabel(NORMAL_KEYS.sidebar, NORMAL_KEYS.pane),
				"help.sidebarPane",
			],
			[
				spacedKeysLabel(NORMAL_KEYS.previousTab, NORMAL_KEYS.nextTab),
				"help.tabs",
			],
			[spacedKeysLabel(NORMAL_KEYS.back), "help.back"],
			[
				spacedKeysLabel(
					[`${keyLabel(NORMAL_KEYS.jump)}${JUMP_TOP_KEY}`],
					NORMAL_KEYS.bottom,
				),
				"help.topBottom",
			],
			[
				spacedKeysLabel(NORMAL_KEYS.halfPageDown, NORMAL_KEYS.halfPageUp),
				"help.halfPage",
			],
			[
				`${COUNT_EXAMPLE}${spacedKeysLabel(NORMAL_KEYS.down)}, ${LINE_EXAMPLE}${spacedKeysLabel(NORMAL_KEYS.bottom)}`,
				"help.counts",
			],
			[
				translate("help.jumpKeys", { key: spacedKeysLabel(NORMAL_KEYS.jump) }),
				"help.jump",
			],
		],
	},
	{
		title: "help.act",
		rows: [
			[spacedKeysLabel(NORMAL_KEYS.activate), "help.playOpen"],
			[spacedKeysLabel(NORMAL_KEYS.enqueue), "help.enqueue"],
			[spacedKeysLabel(NORMAL_KEYS.remove), "help.remove"],
			[spacedKeysLabel(NORMAL_KEYS.nowPlaying), "help.nowPlaying"],
			[spacedKeysLabel(NORMAL_KEYS.filter), "help.filter"],
			[spacedKeysLabel(NORMAL_KEYS.command), "help.command"],
			[spacedKeysLabel(NORMAL_KEYS.visual), "help.visual"],
			[spacedKeysLabel(NORMAL_KEYS.finder), "help.finder"],
			[spacedKeysLabel(NORMAL_KEYS.help), "help.help"],
			[spacedKeysLabel(NORMAL_KEYS.quit), "help.quit"],
		],
	},
	{
		title: "help.play",
		rows: [
			[spacedKeysLabel(NORMAL_KEYS.togglePause), "help.pause"],
			[spacedKeysLabel(NORMAL_KEYS.next, NORMAL_KEYS.previous), "help.skip"],
			[
				spacedKeysLabel(NORMAL_KEYS.seekBack, NORMAL_KEYS.seekForward),
				"help.seek",
			],
			[
				spacedKeysLabel(NORMAL_KEYS.volumeDown, NORMAL_KEYS.volumeUp),
				"help.volume",
			],
			[spacedKeysLabel(NORMAL_KEYS.shuffle), "help.shuffle"],
			[spacedKeysLabel(NORMAL_KEYS.repeat), "help.repeat"],
		],
	},
];

const ROWS = Math.max(...HELP_GROUPS.map((group) => group.rows.length));
// The title and the space under it, the rows, and the borders and padding.
const HEIGHT = ROWS + 6;

const keysWidth = (rows: [string, TextKey][]) =>
	Math.max(...rows.map(([keys]) => keys.length)) + KEYS_GAP;

// ? shows every key over the view; esc, ? or q closes it.
export const Help = (props: { width: number; height: number }) => {
	const width = () => Math.min(MAX_WIDTH, props.width - 2 * MARGIN);
	const columnWidth = () =>
		Math.floor((width() - 2 * (PADDING + 1)) / HELP_GROUPS.length);

	return (
		<box
			position="absolute"
			left={Math.floor((props.width - width()) / 2)}
			top={Math.max(Math.floor((props.height - HEIGHT) / 2), 0)}
			zIndex={2}
			width={width()}
			height={HEIGHT}
			border
			borderStyle="rounded"
			borderColor={theme.focus}
			backgroundColor={theme.surface}
			title={translate("help.title")}
			titleColor={theme.focus}
			paddingX={PADDING}
			paddingTop={1}
			flexDirection="row"
		>
			<For each={HELP_GROUPS}>
				{(group) => (
					<box flexDirection="column" width={columnWidth()}>
						<text fg={theme.focus} bg={theme.surface}>
							<b>{translate(group.title)}</b>
						</text>
						<text bg={theme.surface}> </text>
						<For each={group.rows}>
							{([keys, label]) => (
								<text wrapMode="none" bg={theme.surface}>
									<b style={{ fg: theme.highlight, bg: theme.surface }}>
										{keys.padEnd(keysWidth(group.rows))}
									</b>
									<span style={{ fg: theme.fg, bg: theme.surface }}>
										{fit(
											translate(label),
											columnWidth() - keysWidth(group.rows) - 1,
										)}
									</span>
								</text>
							)}
						</For>
					</box>
				)}
			</For>
		</box>
	);
};
