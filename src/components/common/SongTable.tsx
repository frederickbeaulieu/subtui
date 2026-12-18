import { type Accessor, createMemo, For, Show } from "solid-js";
import type { Child } from "subsonic-api";

import { translate } from "@/i18n/i18n.ts";
import { type Size, scrollWindow } from "@/lib/layout.ts";
import { createMeasure } from "@/lib/measure.ts";
import { tagsOf } from "@/lib/tags.ts";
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

export const TABLE_COLUMN = tagsOf(COLUMN_REGISTRY);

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
const DROPPED_COLUMNS: readonly Column[] = [
	TABLE_COLUMN.album,
	TABLE_COLUMN.artist,
];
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
	column === TABLE_COLUMN.artist && props.artistWidth !== undefined
		? props.artistWidth
		: COLUMN_REGISTRY[column].width;

const alignValue = (column: Column, text: string, width: number) =>
	column === TABLE_COLUMN.time ? fitEnd(text, width) : fitStart(text, width);

// Which columns fit, how wide the title is, and which rows show.
const createTableLayout = (props: Props, size: Accessor<Size>) => {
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
	const titleWidth = () =>
		Math.max(size().width - widthOf(columns()), MIN_TITLE_WIDTH);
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
	return { hasScrollbar, columns, titleWidth, start, shown, thumb };
};

type TableLayout = ReturnType<typeof createTableLayout>;

// How a row looks: the song playing lit, the cursor's row and a visual selection shaded.
const createRowLook = (props: Props) => {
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
	return { isPlaying, background, mark, titleColor };
};

type RowLook = ReturnType<typeof createRowLook>;

const TableHeader = (props: { table: Props; layout: TableLayout }) => (
	<text wrapMode="none" flexShrink={0}>
		<b style={{ fg: theme.muted }}>
			{" ".repeat(NUMBER_WIDTH + MARK_WIDTH)}
			{fitStart(translate("table.title"), props.layout.titleWidth())}
			<For each={props.layout.columns()}>
				{(column) =>
					" ".repeat(COLUMN_GAP) +
					alignValue(
						column,
						translate(COLUMN_REGISTRY[column].title),
						columnWidth(column, props.table),
					)
				}
			</For>
		</b>
	</text>
);

// A song: its number, the mark, its title, then its columns.
const SongRow = (props: {
	table: Props;
	layout: TableLayout;
	look: RowLook;
	song: Child;
	row: number;
}) => {
	const isCursor = () => props.row === props.table.cursor;
	const background = () => props.look.background(props.row);
	const isPlaying = () => props.look.isPlaying(props.song, props.row);
	return (
		<text wrapMode="none" height={1} bg={background()}>
			<span
				style={{
					fg: isCursor() ? theme.highlight : theme.muted,
					bg: background(),
				}}
			>
				{fitEnd(String(props.row + 1), NUMBER_WIDTH - 1)}{" "}
			</span>
			<span
				style={{
					fg: isPlaying() ? theme.accent : theme.selectionFg,
					bg: background(),
				}}
			>
				{fitStart(props.look.mark(props.song, props.row), MARK_WIDTH)}
			</span>
			<span
				style={{
					fg: props.look.titleColor(props.song, props.row),
					bg: background(),
				}}
			>
				{isCursor() ? (
					<b>{fitStart(props.song.title, props.layout.titleWidth())}</b>
				) : (
					fitStart(props.song.title, props.layout.titleWidth())
				)}
			</span>
			<For each={props.layout.columns()}>
				{(column) => (
					<span
						style={{
							fg: isPlaying() ? theme.accent : theme.muted,
							bg: background(),
						}}
					>
						{" ".repeat(COLUMN_GAP)}
						{alignValue(
							column,
							COLUMN_REGISTRY[column].value(props.song) ?? "",
							columnWidth(column, props.table),
						)}
					</span>
				)}
			</For>
		</text>
	);
};

// Where the rows shown sit in the whole list.
const Scrollbar = (props: { layout: TableLayout }) => (
	<box flexDirection="column" width={1} flexShrink={0}>
		<For each={props.layout.shown()}>
			{(_song, index) => {
				const isThumb = () =>
					index() >= props.layout.thumb().top &&
					index() < props.layout.thumb().top + props.layout.thumb().length;
				return (
					<text fg={isThumb() ? theme.muted : theme.surface}>
						{isThumb() ? SCROLLBAR_THUMB : SCROLLBAR_TRACK}
					</text>
				);
			}}
		</For>
	</box>
);

// Songs in rows, as many as fit, scrolled so the cursor shows. A visual selection is shaded.
export const SongTable = (props: Props) => {
	const [size, onSizeChange] = createMeasure();
	const layout = createTableLayout(props, size);
	const look = createRowLook(props);

	return (
		<box flexDirection="column" flexGrow={1} onSizeChange={onSizeChange}>
			<Show when={props.hasHeader}>
				<TableHeader table={props} layout={layout} />
			</Show>
			<Show
				when={props.songs.length > 0}
				fallback={
					<text fg={theme.muted} paddingLeft={NUMBER_WIDTH + MARK_WIDTH}>
						{fit(props.empty, layout.titleWidth())}
					</text>
				}
			>
				<box flexDirection="row" flexGrow={1}>
					<box flexDirection="column" flexGrow={1}>
						<For each={layout.shown()}>
							{(song, index) => (
								<SongRow
									table={props}
									layout={layout}
									look={look}
									song={song}
									row={layout.start() + index()}
								/>
							)}
						</For>
					</box>
					<Show when={layout.hasScrollbar()}>
						<Scrollbar layout={layout} />
					</Show>
				</box>
			</Show>
		</box>
	);
};
