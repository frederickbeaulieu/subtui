import { For } from "solid-js";

import { createMeasure } from "@/lib/measure.ts";
import { HINTS } from "@/state/hints.ts";
import { theme } from "@/themes/themes.ts";

const TAB_GAP = 1;
// The spaces on each side of a tab's name.
const TAB_PADDING = 2;

// Tabs side by side, the active one lit, then the keys that switch them. When they do not
// all fit, the first ones go so that the active one shows.
export const TabLine = (props: { names: string[]; active: number }) => {
	const [size, onSizeChange] = createMeasure();

	const tabWidth = (name: string) => name.length + TAB_PADDING + TAB_GAP;
	const keysWidth = () => HINTS.tabs.keys.length + TAB_GAP;
	const first = () => {
		const room = size().width - keysWidth();
		let start = 0;
		let used = props.names
			.slice(0, props.active + 1)
			.reduce((sum, name) => sum + tabWidth(name), 0);
		while (start < props.active && used > room) {
			used -= tabWidth(props.names[start] ?? "");
			start++;
		}
		return start;
	};
	const shown = () => props.names.slice(first());
	const isActive = (index: number) => index + first() === props.active;

	return (
		<box
			flexDirection="row"
			gap={TAB_GAP}
			height={1}
			flexGrow={1}
			overflow="hidden"
			onSizeChange={onSizeChange}
		>
			<For each={shown()}>
				{(name, index) => (
					<text
						wrapMode="none"
						flexShrink={0}
						fg={isActive(index()) ? theme.bg : theme.muted}
						bg={isActive(index()) ? theme.highlight : undefined}
					>
						{isActive(index()) ? <b> {name} </b> : ` ${name} `}
					</text>
				)}
			</For>
			<text fg={theme.border} flexShrink={0} wrapMode="none">
				{HINTS.tabs.keys}
			</text>
		</box>
	);
};
