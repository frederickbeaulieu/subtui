import { useKeyboard, useTerminalDimensions } from "@opentui/solid";
import { deburr } from "es-toolkit";
import { truncate } from "es-toolkit/compat";
import {
	type Accessor,
	batch,
	createEffect,
	createMemo,
	createResource,
	createSignal,
	type JSX,
	on,
	type Resource,
	Show,
	untrack,
} from "solid-js";
import type { AlbumID3, Child } from "subsonic-api";

import { CoverList } from "@/components/CoverList.tsx";
import { FilterInput } from "@/components/FilterInput.tsx";
import { List } from "@/components/List.tsx";
import { Panel } from "@/components/Panel.tsx";
import { Preview } from "@/components/Preview.tsx";
import { ResourceView } from "@/components/ResourceView.tsx";
import { translate, translateCount } from "@/i18n/i18n.ts";
import {
	CONFIRM_KEY,
	ENQUEUE_CHARACTER,
	LEFT_KEYS,
	RIGHT_KEYS,
	SEARCH_CHARACTER,
} from "@/lib/keys.ts";
import { paneContentWidth } from "@/lib/layout.ts";
import { SECONDS_PER_MINUTE } from "@/lib/time.ts";
import { HINTS, type Hint, registerHints } from "@/state/hints.ts";
import { components, registerBack } from "@/state/navigation.ts";
import { enqueue, play } from "@/state/player.ts";
import { getAlbumSongs } from "@/subsonic/api.ts";
import { theme } from "@/themes/themes.ts";

const TITLE_SEPARATOR = " › ";
const SEPARATOR_MARGIN = 1;
const DETAIL_SEPARATOR = " · ";

// Share of the pane's width for each column, as in yazi: entry names are short, titles are long.
const COLUMN_GROW = { entries: 2, albums: 3, songs: 3 };
// Past these widths, a wide terminal gives its space to the songs column and its preview.
const COLUMN_MAX_WIDTH = { entries: 32, albums: 48 };

const ENTRIES_COLUMN = 0;
const ALBUMS_COLUMN = 1;
const SONGS_COLUMN = 2;

const pane = components.pane;
const search = components.search;

type Option = { name: string; description: string; coverArt?: string };

type ColumnState = {
	column: Accessor<number>;
	setColumn: (column: number) => void;
	entryCursor: Accessor<number>;
	setEntryCursor: (index: number) => void;
	albumCursor: Accessor<number>;
	setAlbumCursor: (index: number) => void;
	songCursor: Accessor<number>;
	setSongCursor: (index: number) => void;
};

type Props<E> = {
	title: string;
	state: ColumnState;
	loadEntries: () => Promise<E[]>;
	describe: (entry: E) => Option;
	// Without it, loadEntrySongs fills the second column.
	loadAlbums?: (entry: E) => Promise<AlbumID3[]>;
	// When given, the second column lists the entry's songs and there is no third column.
	loadEntrySongs?: (entry: E) => Promise<Child[]>;
	// For entries with a cover of their own, such as artists.
	entryCovers?: boolean;
	// For entries whose description only repeats their name.
	hideEntryDescriptions?: boolean;
	// Shown above the columns.
	header?: JSX.Element;
	// Keys the header adds, such as its tabs.
	headerHints?: Hint[];
};

// What one column shows under the filter. The cursor stays an index into the full list, so
// clearing the filter leaves the same item highlighted.
type ColumnView<T> = {
	visible: Accessor<T[]>;
	selected: Accessor<T | undefined>;
	position: Accessor<number>;
	select: (visibleIndex: number) => void;
};

const albumOption = (album: AlbumID3): Option => ({
	name: album.name,
	description: album.artist ?? album.year?.toString() ?? "",
	coverArt: album.coverArt,
});

const songOption = (song: Child): Option => ({
	name: song.title,
	description: song.artist ?? translate("songs.unknownArtist"),
	coverArt: song.coverArt,
});

// Case and accents are ignored: "feijao" finds "Feijão".
const normalize = (text: string) => deburr(text).toLowerCase();

const readyItems = <T,>(resource: Resource<T[]>) =>
	resource.state === "ready" ? resource() : [];

const createColumnView = <T,>(options: {
	all: Accessor<T[]>;
	name: (item: T) => string;
	query: Accessor<string | undefined>;
	cursor: Accessor<number>;
	setCursor: (index: number) => void;
}): ColumnView<T> => {
	const visible = createMemo(() => {
		const query = options.query();
		if (!query) return options.all();
		const needle = normalize(query);
		return options
			.all()
			.filter((item) => normalize(options.name(item)).includes(needle));
	});
	// A memo: the next column reloads only when the highlighted item itself changes, not each
	// time the filter recomputes the visible list around it.
	const selected = createMemo(() => {
		const item = options.all()[options.cursor()];
		return item !== undefined && visible().includes(item) ? item : undefined;
	});
	const position = () => {
		const item = selected();
		return item === undefined ? 0 : visible().indexOf(item);
	};
	const select = (visibleIndex: number) => {
		const item = visible()[visibleIndex];
		if (item !== undefined) options.setCursor(options.all().indexOf(item));
	};
	return { visible, selected, position, select };
};

// Created at module level by each section, so the active column and the cursors outlive the
// pane, which Browser remounts whenever the sidebar changes section.
export const createColumnState = (): ColumnState => {
	const [column, setColumn] = createSignal(ENTRIES_COLUMN);
	const [entryCursor, setEntryCursor] = createSignal(0);
	const [albumCursor, setAlbumCursor] = createSignal(0);
	const [songCursor, setSongCursor] = createSignal(0);
	return {
		column,
		setColumn,
		entryCursor,
		setEntryCursor,
		albumCursor,
		setAlbumCursor,
		songCursor,
		setSongCursor,
	};
};

type Size = { width: number; height: number };

type PreviewContent = { coverArt?: string; lines: string[] };

const Column = (props: {
	grow: number;
	maxWidth?: number;
	onResize?: (size: Size) => void;
	children: JSX.Element;
}) => (
	<box
		flexDirection="column"
		flexGrow={props.grow}
		flexBasis={0}
		maxWidth={props.maxWidth}
		onSizeChange={function () {
			props.onResize?.({ width: this.width, height: this.height });
		}}
	>
		{props.children}
	</box>
);

const joinDetails = (parts: (string | number | undefined)[]) =>
	parts
		.filter((part) => part !== undefined && part !== "")
		.join(DETAIL_SEPARATOR);

const albumDetails = (album: AlbumID3) => [
	album.name,
	album.artist ?? "",
	joinDetails([album.year, album.genre]),
	joinDetails([
		translateCount(
			{ one: "counts.songs.one", other: "counts.songs.other" },
			album.songCount,
		),
		translate("counts.minutes", {
			count: Math.round(album.duration / SECONDS_PER_MINUTE),
		}),
	]),
];

const songDetails = (song: Child) => [
	song.title,
	song.artist ?? translate("songs.unknownArtist"),
	song.album ?? "",
	joinDetails([song.year]),
];

// A vertical line between two columns: a box with only its left border, one cell wide.
const Separator = () => (
	<box
		width={1}
		marginX={SEPARATOR_MARGIN}
		border={["left"]}
		borderColor={theme.border}
	/>
);

// Rebuilds its children whenever `on` changes. A select reads its selected index only once,
// and the options setter clamps that index silently, so a list whose items were filtered
// starts again from the position of its highlighted item.
const Remount = (props: { on: unknown; children: () => JSX.Element }) => {
	const children = createMemo(
		on(
			() => props.on,
			() => props.children(),
		),
	);
	return <>{children()}</>;
};

const FilteredList = <T,>(props: {
	view: ColumnView<T>;
	query: string;
	option: (item: T) => Option;
	focused: boolean;
	showDescription?: boolean;
	// Rows show their cover; for lists whose items have different ones.
	withCovers?: boolean;
}) => (
	<Show
		when={props.view.visible().length > 0}
		fallback={<text fg={theme.muted}>{translate("search.noMatch")}</text>}
	>
		<Remount on={props.query}>
			{() => (
				<Show
					when={props.withCovers}
					fallback={
						<List
							focused={props.focused}
							showDescription={props.showDescription}
							options={props.view.visible().map(props.option)}
							selectedIndex={untrack(props.view.position)}
							onChange={props.view.select}
						/>
					}
				>
					<CoverList
						focused={props.focused}
						options={props.view.visible().map(props.option)}
						selectedIndex={untrack(props.view.position)}
						onChange={props.view.select}
					/>
				</Show>
			)}
		</Remount>
	</Show>
);

export const ColumnPane = <E,>(props: Props<E>) => {
	const state = props.state;
	const dimensions = useTerminalDimensions();

	const [query, setQuery] = createSignal("");

	const lastColumn = () =>
		props.loadEntrySongs ? ALBUMS_COLUMN : SONGS_COLUMN;
	const column = () => Math.min(state.column(), lastColumn());
	const songsColumn = lastColumn;
	const queryFor = (index: number) =>
		column() === index ? query() : undefined;

	const [entries] = createResource(props.loadEntries);
	const entryView = createColumnView({
		all: () => readyItems(entries),
		name: (entry) => props.describe(entry).name,
		query: () => queryFor(ENTRIES_COLUMN),
		cursor: state.entryCursor,
		setCursor: (index) => {
			state.setEntryCursor(index);
			state.setAlbumCursor(0);
			state.setSongCursor(0);
		},
	});
	const entry = entryView.selected;

	const [albums] = createResource(
		() => {
			const load = props.loadEntrySongs ? undefined : props.loadAlbums;
			const current = entry();
			return load && current !== undefined ? { load, current } : undefined;
		},
		({ load, current }) => load(current),
	);
	const albumView = createColumnView({
		all: () => readyItems(albums),
		name: (album) => album.name,
		query: () => queryFor(ALBUMS_COLUMN),
		cursor: state.albumCursor,
		setCursor: (index) => {
			state.setAlbumCursor(index);
			state.setSongCursor(0);
		},
	});
	const album = albumView.selected;

	const [albumSongs] = createResource(
		() => album()?.id,
		(id) => getAlbumSongs(id),
	);
	const [entrySongs] = createResource(
		() => {
			const load = props.loadEntrySongs;
			const current = entry();
			return load && current !== undefined ? { load, current } : undefined;
		},
		({ load, current }) => load(current),
	);
	const songs = () => (props.loadEntrySongs ? entrySongs : albumSongs);
	const songView = createColumnView({
		all: () => readyItems(songs()),
		name: (song) => song.title,
		query: () => queryFor(songsColumn()),
		cursor: state.songCursor,
		setCursor: state.setSongCursor,
	});

	const [songColumnSize, setSongColumnSize] = createSignal<Size>({
		width: 0,
		height: 0,
	});

	// What the songs column is about: the highlighted album, or the highlighted song when the
	// entry's songs are listed directly.
	const preview = () => {
		if (props.loadEntrySongs) {
			const song = songView.selected();
			return song && { coverArt: song.coverArt, lines: songDetails(song) };
		}
		const current = album();
		return (
			current && { coverArt: current.coverArt, lines: albumDetails(current) }
		);
	};

	const activeView = () => {
		if (column() === ENTRIES_COLUMN) return entryView;
		if (column() === songsColumn()) return songView;
		return albumView;
	};

	const isActive = (index: number) => pane.isFocused() && column() === index;

	const hasColumn = (index: number) =>
		index === ENTRIES_COLUMN ||
		(index === ALBUMS_COLUMN && entry() !== undefined) ||
		(index === SONGS_COLUMN && album() !== undefined);

	const title = () => {
		const parts = [props.title];
		const current = entry();
		if (column() >= ALBUMS_COLUMN && current !== undefined) {
			parts.push(props.describe(current).name);
		}
		const currentAlbum = album();
		if (column() >= SONGS_COLUMN && currentAlbum !== undefined) {
			parts.push(currentAlbum.name);
		}
		// OpenTUI draws no title at all when it is wider than the border.
		return truncate(parts.join(TITLE_SEPARATOR), {
			length: paneContentWidth(dimensions().width),
		});
	};

	// Typing jumps to the first match, as in a file explorer; clearing keeps the highlighted item.
	// One batch: the list rebuilt for the new query starts on the first match, not on the
	// previous item when it matches too.
	const filter = (text: string) =>
		batch(() => {
			setQuery(text);
			if (text !== "") activeView().select(0);
		});

	const moveColumn = (delta: number) => {
		const next = column() + delta;
		if (next < ENTRIES_COLUMN || next > lastColumn() || !hasColumn(next)) {
			return;
		}
		setQuery("");
		state.setColumn(next);
	};

	const enqueueHighlighted = () => {
		if (column() === songsColumn()) {
			const song = songView.selected();
			if (song !== undefined) enqueue([song]);
			return;
		}
		const current = album();
		if (column() === ALBUMS_COLUMN && current !== undefined) {
			void getAlbumSongs(current.id).then(enqueue);
		}
	};

	registerHints({
		isActive: pane.isFocused,
		hints: () => {
			const isFiltered = query() !== "";
			const isSongColumn = column() === songsColumn();
			return [
				HINTS.navigate,
				HINTS.column,
				...(isSongColumn ? [HINTS.play] : []),
				...(column() > ENTRIES_COLUMN ? [HINTS.enqueue] : []),
				...(props.headerHints ?? []),
				isFiltered ? HINTS.clearFilter : HINTS.filter,
				...(!isFiltered && column() > ENTRIES_COLUMN ? [HINTS.back] : []),
				HINTS.sidebar,
			];
		},
	});

	useKeyboard((key) => {
		if (!pane.isFocused()) return;
		if (key.sequence === SEARCH_CHARACTER) {
			key.preventDefault();
			search.set();
			return;
		}
		if (key.ctrl || key.meta || key.shift || key.option) return;
		if (key.sequence === ENQUEUE_CHARACTER) {
			key.preventDefault();
			enqueueHighlighted();
			return;
		}
		if (key.name === CONFIRM_KEY && column() === songsColumn()) {
			key.preventDefault();
			// What the column shows: a filtered list plays only its matches.
			play(songView.visible(), songView.position());
			return;
		}
		const delta =
			RIGHT_KEYS.includes(key.name) || key.name === CONFIRM_KEY
				? 1
				: LEFT_KEYS.includes(key.name)
					? -1
					: 0;
		if (delta === 0) return;
		// The list focused by the move would otherwise receive the same key.
		key.preventDefault();
		moveColumn(delta);
	});

	// Back clears the filter first, then moves one column left.
	createEffect(() => {
		if (query() !== "") {
			registerBack(() => setQuery(""));
			return;
		}
		if (column() === ENTRIES_COLUMN) return;
		registerBack(() => moveColumn(-1));
	});

	const songList = (index: number) => (
		<>
			<Show when={preview()}>
				{(current: Accessor<PreviewContent>) => (
					<Preview
						coverArt={current().coverArt}
						lines={current().lines}
						size={songColumnSize()}
					/>
				)}
			</Show>
			<ResourceView items={songs()} emptyMessage={translate("app.empty")}>
				{() => (
					<FilteredList
						view={songView}
						query={query()}
						option={songOption}
						focused={isActive(index)}
						withCovers={props.loadEntrySongs !== undefined}
					/>
				)}
			</ResourceView>
		</>
	);

	return (
		<Panel
			title={title()}
			focused={pane.isFocused() || search.isFocused()}
			flexGrow={1}
		>
			{props.header}
			<box flexDirection="row" flexGrow={1}>
				<Column grow={COLUMN_GROW.entries} maxWidth={COLUMN_MAX_WIDTH.entries}>
					<ResourceView items={entries} emptyMessage={translate("app.empty")}>
						{() => (
							<FilteredList
								view={entryView}
								query={query()}
								option={props.describe}
								focused={isActive(ENTRIES_COLUMN)}
								showDescription={!props.hideEntryDescriptions}
								withCovers={props.entryCovers}
							/>
						)}
					</ResourceView>
				</Column>
				<Separator />
				<Column
					grow={COLUMN_GROW.albums}
					maxWidth={props.loadEntrySongs ? undefined : COLUMN_MAX_WIDTH.albums}
					onResize={props.loadEntrySongs ? setSongColumnSize : undefined}
				>
					<Show when={entry()} keyed>
						{(_entry: E) => (
							<Show
								when={props.loadEntrySongs}
								fallback={
									<ResourceView
										items={albums}
										emptyMessage={translate("app.empty")}
									>
										{() => (
											<FilteredList
												view={albumView}
												query={query()}
												option={albumOption}
												withCovers
												focused={isActive(ALBUMS_COLUMN)}
											/>
										)}
									</ResourceView>
								}
							>
								{songList(ALBUMS_COLUMN)}
							</Show>
						)}
					</Show>
				</Column>
				<Show when={!props.loadEntrySongs}>
					<Separator />
					<Column grow={COLUMN_GROW.songs} onResize={setSongColumnSize}>
						<Show when={album()} keyed>
							{(_album: AlbumID3) => songList(SONGS_COLUMN)}
						</Show>
					</Column>
				</Show>
			</box>
			<Show when={search.isFocused() || query() !== ""}>
				<FilterInput query={query} setQuery={filter} />
			</Show>
		</Panel>
	);
};
