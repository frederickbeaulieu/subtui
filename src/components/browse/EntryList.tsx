import { createMemo, For, Show } from "solid-js";

import { translate } from "@/i18n/i18n.ts";
import { scrollWindow } from "@/lib/layout.ts";
import { createMeasure } from "@/lib/measure.ts";
import { fitStart } from "@/lib/text.ts";
import type { Entry } from "@/state/library.ts";
import { theme } from "@/themes/themes.ts";

// A name, then its description under it.
const ROW_HEIGHT = 2;
const CURSOR_MARK = "›";
const NO_MARK = " ";
const MARK_WIDTH = 2;

// The artists, genres or years, two lines each, scrolled so the cursor shows.
export const EntryList = (props: {
	entries: Entry[];
	cursor: number;
	isFocused: boolean;
	width: number;
}) => {
	const [size, onSizeChange] = createMeasure();

	const rows = () => Math.max(Math.floor(size().height / ROW_HEIGHT), 1);
	const start = createMemo(
		(previous: number) =>
			scrollWindow(previous, props.cursor, rows(), props.entries.length),
		0,
	);
	const shown = () => props.entries.slice(start(), start() + rows());
	const textWidth = () => props.width - MARK_WIDTH;

	return (
		<box
			flexDirection="column"
			width={props.width}
			flexShrink={0}
			onSizeChange={onSizeChange}
		>
			<Show
				when={props.entries.length > 0}
				fallback={<text fg={theme.muted}>{translate("search.noMatch")}</text>}
			>
				<For each={shown()}>
					{(entry, index) => {
						const isCursor = () => start() + index() === props.cursor;
						const background = () =>
							isCursor() && props.isFocused ? theme.selectionBg : undefined;
						const nameColor = () => {
							if (!isCursor()) return theme.fg;
							return props.isFocused ? theme.selectionFg : theme.highlight;
						};
						return (
							<box
								flexDirection="column"
								height={ROW_HEIGHT}
								backgroundColor={background()}
							>
								<text wrapMode="none" bg={background()}>
									<span style={{ fg: theme.selectionFg, bg: background() }}>
										{fitStart(
											isCursor() && props.isFocused ? CURSOR_MARK : NO_MARK,
											MARK_WIDTH,
										)}
									</span>
									<span style={{ fg: nameColor(), bg: background() }}>
										{isCursor() ? (
											<b>{fitStart(entry.name, textWidth())}</b>
										) : (
											fitStart(entry.name, textWidth())
										)}
									</span>
								</text>
								<text wrapMode="none" fg={theme.muted} bg={background()}>
									{" ".repeat(MARK_WIDTH)}
									{fitStart(entry.description, textWidth())}
								</text>
							</box>
						);
					}}
				</For>
			</Show>
		</box>
	);
};
