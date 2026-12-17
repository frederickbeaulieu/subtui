import { useKeyboard, useTerminalDimensions } from "@opentui/solid";
import { For } from "solid-js";

import { adjacentItem } from "@/lib/collections.ts";
import { paneContentWidth } from "@/lib/layout.ts";
import { theme } from "@/themes/themes.ts";

const TAB_PAD = 3;
const TAB_WIDTH_MIN = 6;

type TabBarProps<K extends string> = {
	tabs: readonly K[];
	selected: () => K;
	getName: (key: K) => string;
	onSelect: (key: K) => void;
	focused: () => boolean;
	// Off where left and right already mean something else, such as moving between columns.
	arrowKeys?: boolean;
};

export const tabColors = (isSelected: boolean, isFocused: boolean) => {
	if (!isSelected) return { bg: theme.bg, fg: theme.muted };
	if (isFocused) return { bg: theme.tabActiveBg, fg: theme.tabActiveFg };
	return { bg: theme.tabActiveBgInactive, fg: theme.tabActiveFgInactive };
};

export const TabBar = <K extends string>(props: TabBarProps<K>) => {
	const dimensions = useTerminalDimensions();

	const available = () => paneContentWidth(dimensions().width);

	const widths = () => {
		const natural = props.tabs.map(
			(key) => props.getName(key).length + TAB_PAD * 2,
		);
		const total = natural.reduce((sum, width) => sum + width, 0);
		if (total <= available()) return natural;
		const uniform = Math.max(
			TAB_WIDTH_MIN,
			Math.floor(available() / props.tabs.length),
		);
		return props.tabs.map(() => uniform);
	};

	useKeyboard((key) => {
		if (!props.focused() || props.arrowKeys === false) return;
		if (key.name !== "left" && key.name !== "right") return;
		const delta = key.name === "left" ? -1 : 1;
		const next = adjacentItem(props.tabs, props.selected(), delta);
		if (next !== undefined) props.onSelect(next);
	});

	return (
		<box flexDirection="row" width="100%">
			<For each={props.tabs}>
				{(key, index) => {
					const colors = () =>
						tabColors(key === props.selected(), props.focused());
					return (
						<box
							width={widths()[index()] ?? TAB_WIDTH_MIN}
							height={1}
							paddingX={TAB_PAD}
							backgroundColor={colors().bg}
							onMouseUp={() => props.onSelect(key)}
						>
							<text fg={colors().fg}>{props.getName(key)}</text>
						</box>
					);
				}}
			</For>
		</box>
	);
};
