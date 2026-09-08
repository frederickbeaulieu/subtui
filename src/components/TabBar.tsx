import { useKeyboard, useTerminalDimensions } from "@opentui/solid";
import { For } from "solid-js";

import { theme } from "@/themes/themes.ts";

export const SIDEBAR_WIDTH = 24;
export const GAP_WIDTH = 1;
export const PANE_CHROME = 4; // border + padding, both sides
const TAB_PAD = 3;
const TAB_WIDTH_MIN = 6;

type TabBarProps<K extends string> = {
	tabs: readonly K[];
	selected: () => K;
	getName: (key: K) => string;
	onSelect: (key: K) => void;
	focused: () => boolean;
};

export const TabBar = <K extends string>(props: TabBarProps<K>) => {
	const dimensions = useTerminalDimensions();

	const available = () =>
		dimensions().width - SIDEBAR_WIDTH - GAP_WIDTH - PANE_CHROME;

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
		if (!props.focused()) return;
		if (key.name !== "left" && key.name !== "right") return;
		const delta = key.name === "left" ? -1 : 1;
		const index = props.tabs.indexOf(props.selected());
		const next =
			props.tabs[(index + delta + props.tabs.length) % props.tabs.length];
		if (next !== undefined) props.onSelect(next);
	});

	return (
		<box flexDirection="row" width="100%" flexGrow={1}>
			<For each={props.tabs}>
				{(key, index) => {
					const isSelected = () => key === props.selected();
					return (
						<box
							width={widths()[index()] ?? TAB_WIDTH_MIN}
							height={1}
							paddingX={TAB_PAD}
							backgroundColor={
								isSelected()
									? props.focused()
										? theme.tabActiveBg
										: theme.tabActiveBgInactive
									: theme.bg
							}
							onMouseUp={() => props.onSelect(key)}
						>
							<text
								fg={
									isSelected()
										? props.focused()
											? theme.tabActiveFg
											: theme.tabActiveFgInactive
										: theme.muted
								}
							>
								{props.getName(key)}
							</text>
						</box>
					);
				}}
			</For>
		</box>
	);
};
