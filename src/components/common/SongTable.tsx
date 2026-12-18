import { createMemo, For, Show } from "solid-js";
import type { Child } from "subsonic-api";

import { translate } from "@/i18n/i18n.ts";
import { scrollWindow } from "@/lib/layout.ts";
import { createMeasure } from "@/lib/measure.ts";
import { fit, fitEnd, fitStart } from "@/lib/text.ts";
import { formatPlayTime } from "@/lib/time.ts";
import { visualRange } from "@/state/keymap.ts";
import { current, isPaused } from "@/state/player.ts";
import { theme } from "@/themes/themes.ts";

// The columns after the title, with their widths; the title takes what they leave.
const COLUMN_REGISTRY = {
	artist: {
		title: "table.artist",
		width: 20,
		value: (song: Child) => song.artist,
	},
	album: {
		title: "table.album",
		width: 18,
		value: (song: Child) => song.album,
	},
	time: {
		title: "table.time",
		width: 6,
		value: (song: Child) => formatPlayTime(song.duration ?? 0),
	},
} as const;

type Column = keyof typeof COLUMN_REGISTRY;

const PLAYING_MARK = "▶";
const PAUSED_MARK = "⏸";
const CURSOR_MARK = "›";
const NO_MARK = " ";
// The row numbers, right-aligned, then the mark.
const NUMBER_WIDTH = 4;
const MARK_WIDTH = 2;
const COLUMN_GAP = 2;
const MIN_TITLE_WIDTH = 6;
// A narrow table leaves these columns out, in this order, before its titles get shorter
// than this.
const DROPPED_COLUMNS: readonly Column[] = ["album", "artist"];
const TITLE_ROOM = 24;
const SCROLLBAR_TRACK = "│";
const SCROLLBAR_THUMB = "┃";

type Props = {
	songs: Child[];
	cursor: number;
	isFocused: boolean;
	columns: Column[];
	// Overrides the artist column's width, for a narrow table.
	artistWidth?: number;
	hasHeader?: boolean;
	// The row of the song playing, in the queue; elsewhere a song plays wherever it is listed.
	playingRow?: number;
	empty: string;
};

const columnWidth = (column: Column, props: Props) =>
	column === "artist" && props.artistWidth !== undefined
		? props.artistWidth
		: COLUMN_REGISTRY[column].width;

const alignValue = (column: Column, text: string, width: number) =>
	column === "time" ? fitEnd(text, width) : fitStart(text, width);

// Songs in rows, as many as fit, scrolled so the cursor shows. A visual selection is shaded.
export const SongTable = (props: Props) => {
	const [size, onSizeChange] = createMeasure();

	const rows = () => Math.max(size().height - (props.hasHeader ? 1 : 0), 1);
	const hasScrollbar = () => props.songs.length > rows();
	const widthOf = (columns: Column[]) =>
		columns.reduce(
			(sum, column) => sum + columnWidth(column, props) + COLUMN_GAP,
			NUMBER_WIDTH + MARK_WIDTH,
		) + (hasScrollbar() ? 1 : 0);
	const columns = createMemo(() =>
		DROPPED_COLUMNS.reduce(
			(kept, dropped) =>
				size().width - widthOf(kept) >= TITLE_ROOM
					? kept
					: kept.filter((column) => column !== dropped),
			props.columns,
		),
	);
	const fixedWidth = () => widthOf(columns());
	const titleWidth = () =>
		Math.max(size().width - fixedWidth(), MIN_TITLE_WIDTH);
	const start = createMemo(
		(previous: number) =>
			scrollWindow(previous, props.cursor, rows(), props.songs.length),
		0,
	);
	const shown = () => props.songs.slice(start(), start() + rows());
	const thumb = () => {
		const length = Math.max(
			Math.round((rows() / props.songs.length) * rows()),
			1,
		);
		const top = Math.round(
			(start() / Math.max(props.songs.length - rows(), 1)) * (rows() - length),
		);
		return { top, length };
	};

	const isPlaying = (song: Child, row: number) =>
		current() !== undefined &&
		(props.playingRow === undefined
			? song.id === current()?.id
			: row === props.playingRow);
	const isSelected = (row: number) => {
		const range = props.isFocused ? visualRange() : undefined;
		return range !== undefined && row >= range[0] && row <= range[1];
	};
	const background = (row: number) => {
		if (isSelected(row)) return theme.element;
		return row === props.cursor && props.isFocused
			? theme.selectionBg
			: undefined;
	};
	const mark = (song: Child, row: number) => {
		if (isPlaying(song, row)) return isPaused() ? PAUSED_MARK : PLAYING_MARK;
		return row === props.cursor && props.isFocused ? CURSOR_MARK : NO_MARK;
	};
	const titleColor = (song: Child, row: number) => {
		if (isPlaying(song, row)) return theme.accent;
		return row === props.cursor ? theme.selectionFg : theme.fg;
	};

	return (
		<box flexDirection="column" flexGrow={1} onSizeChange={onSizeChange}>
			<Show when={props.hasHeader}>
				<text wrapMode="none" flexShrink={0}>
					<b style={{ fg: theme.muted }}>
						{" ".repeat(NUMBER_WIDTH + MARK_WIDTH)}
						{fitStart(translate("table.title"), titleWidth())}
						<For each={columns()}>
							{(column) =>
								" ".repeat(COLUMN_GAP) +
								alignValue(
									column,
									translate(COLUMN_REGISTRY[column].title),
									columnWidth(column, props),
								)
							}
						</For>
					</b>
				</text>
			</Show>
			<Show
				when={props.songs.length > 0}
				fallback={
					<text fg={theme.muted} paddingLeft={NUMBER_WIDTH + MARK_WIDTH}>
						{fit(props.empty, titleWidth())}
					</text>
				}
			>
				<box flexDirection="row" flexGrow={1}>
					<box flexDirection="column" flexGrow={1}>
						<For each={shown()}>
							{(song, index) => {
								const row = () => start() + index();
								const isCursor = () => row() === props.cursor;
								return (
									<text wrapMode="none" height={1} bg={background(row())}>
										<span
											style={{
												fg: isCursor() ? theme.highlight : theme.muted,
												bg: background(row()),
											}}
										>
											{fitEnd(String(row() + 1), NUMBER_WIDTH - 1)}{" "}
										</span>
										<span
											style={{
												fg: isPlaying(song, row())
													? theme.accent
													: theme.selectionFg,
												bg: background(row()),
											}}
										>
											{fitStart(mark(song, row()), MARK_WIDTH)}
										</span>
										<span
											style={{
												fg: titleColor(song, row()),
												bg: background(row()),
											}}
										>
											{isCursor() ? (
												<b>{fitStart(song.title, titleWidth())}</b>
											) : (
												fitStart(song.title, titleWidth())
											)}
										</span>
										<For each={columns()}>
											{(column) => (
												<span
													style={{
														fg: isPlaying(song, row())
															? theme.accent
															: theme.muted,
														bg: background(row()),
													}}
												>
													{" ".repeat(COLUMN_GAP)}
													{alignValue(
														column,
														COLUMN_REGISTRY[column].value(song) ?? "",
														columnWidth(column, props),
													)}
												</span>
											)}
										</For>
									</text>
								);
							}}
						</For>
					</box>
					<Show when={hasScrollbar()}>
						<box flexDirection="column" width={1} flexShrink={0}>
							<For each={shown()}>
								{(_song, index) => {
									const isThumb = () =>
										index() >= thumb().top &&
										index() < thumb().top + thumb().length;
									return (
										<text fg={isThumb() ? theme.muted : theme.surface}>
											{isThumb() ? SCROLLBAR_THUMB : SCROLLBAR_TRACK}
										</text>
									);
								}}
							</For>
						</box>
					</Show>
				</box>
			</Show>
		</box>
	);
};
