import { For } from "solid-js";

import { type TextKey, translate } from "@/i18n/i18n.ts";
import { fit } from "@/lib/text.ts";
import { theme } from "@/themes/themes.ts";

const MAX_WIDTH = 118;
// The space after a group's longest keys.
const KEYS_GAP = 2;
const PADDING = 2;
const MARGIN = 2;

// Every key, by what it is for. The keys are written as typed; only what they do is
// translated.
const HELP_GROUPS: { title: TextKey; rows: [string, TextKey][] }[] = [
	{
		title: "help.move",
		rows: [
			["j / k", "help.downUp"],
			["J / K", "help.fast"],
			["h / l", "help.columns"],
			["ctrl+h / ctrl+l", "help.sidebarPane"],
			["S-h / S-l", "help.tabs"],
			["esc", "help.back"],
			["gg / G", "help.topBottom"],
			["ctrl+d / ctrl+u", "help.halfPage"],
			["5j, 12G", "help.counts"],
			["g + letter", "help.jump"],
		],
	},
	{
		title: "help.act",
		rows: [
			["enter", "help.playOpen"],
			["a", "help.enqueue"],
			["d", "help.remove"],
			["o", "help.nowPlaying"],
			["/", "help.filter"],
			[":", "help.command"],
			["V", "help.visual"],
			["ctrl+p", "help.finder"],
			["?", "help.help"],
			["q", "help.quit"],
		],
	},
	{
		title: "help.play",
		rows: [
			["space", "help.pause"],
			["n / p", "help.skip"],
			[", / .", "help.seek"],
			["- / +", "help.volume"],
			["s", "help.shuffle"],
			["r", "help.repeat"],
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
