import { clamp } from "es-toolkit";
import { type Accessor, createEffect, createResource } from "solid-js";
import type { AlbumID3, Child } from "subsonic-api";

import {
	ENTRY_LIST_MIN_MAIN_WIDTH,
	PANEL_MIN_MAIN_WIDTH,
	PANEL_SPAN,
} from "@/lib/layout.ts";
import { readyItems } from "@/lib/lists.ts";
import { createFilteredView } from "@/state/filter.ts";
import {
	type BrowseState,
	COLUMN_REGISTRY,
	type Entry,
	LAYOUT,
	type Library,
	showsSongs,
} from "@/state/library.ts";
import { isPaneFocused } from "@/state/navigation.ts";
import { getAlbumSongs } from "@/subsonic/api.ts";

// The entries, as tabs or a list: the list narrowed by the filter while it has the keys.
const createEntryColumn = (library: Library, state: BrowseState) => {
	const isTabbed = library.layout === LAYOUT.tabs;
	const [entries] = createResource(library.loadEntries);
	const entryView = createFilteredView({
		all: () => readyItems(entries),
		name: (entry) => entry.name,
		isFiltered: () => state.column() === COLUMN_REGISTRY.entries,
		cursor: state.entryCursor,
		setCursor: (index) => {
			state.setEntryCursor(index);
			state.setItemCursor(0);
			state.setTrackCursor(0);
		},
	});
	const entry = () =>
		isTabbed ? readyItems(entries)[state.entryCursor()] : entryView.selected();
	return { isTabbed, entries, entryView, entry };
};

// What the highlighted entry holds: its albums, or its songs.
const createItemColumn = (
	entry: Accessor<Entry | undefined>,
	state: BrowseState,
) => {
	const isSongList = () => {
		const current = entry();
		return current !== undefined && showsSongs(current);
	};
	const [albums] = createResource(
		() => (isSongList() ? undefined : entry()),
		async (current) => (await current.loadAlbums?.()) ?? [],
	);
	const [songs] = createResource(
		() => (isSongList() ? entry() : undefined),
		async (current) => (await current.loadSongs?.()) ?? [],
	);
	const setItemCursor = (index: number) => {
		state.setItemCursor(index);
		state.setTrackCursor(0);
	};
	const albumView = createFilteredView<AlbumID3>({
		all: () => readyItems(albums),
		name: (album) => album.name,
		isFiltered: () => state.column() === COLUMN_REGISTRY.items,
		cursor: state.itemCursor,
		setCursor: setItemCursor,
	});
	const songView = createFilteredView<Child>({
		all: () => readyItems(songs),
		name: (song) => song.title,
		isFiltered: () => state.column() === COLUMN_REGISTRY.items,
		cursor: state.itemCursor,
		setCursor: setItemCursor,
	});
	const album = () => (isSongList() ? undefined : albumView.selected());
	return {
		isSongList,
		albums,
		songs,
		setItemCursor,
		albumView,
		songView,
		album,
	};
};

// The highlighted album's songs.
const createTrackColumn = (
	album: Accessor<AlbumID3 | undefined>,
	state: BrowseState,
) => {
	const [tracks] = createResource(
		() => album()?.id,
		(id) => getAlbumSongs(id),
	);
	const trackView = createFilteredView<Child>({
		all: () => readyItems(tracks),
		name: (song) => song.title,
		isFiltered: () => state.column() === COLUMN_REGISTRY.tracks,
		cursor: state.trackCursor,
		setCursor: state.setTrackCursor,
	});
	return { tracks, trackView };
};

// A section's three columns, the one with the keys, and the moves between them.
export const createColumns = (library: Library, state: BrowseState) => {
	const entryColumn = createEntryColumn(library, state);
	const itemColumn = createItemColumn(entryColumn.entry, state);
	const trackColumn = createTrackColumn(itemColumn.album, state);
	const { isSongList, albumView, songView } = itemColumn;
	const { entryView } = entryColumn;
	const { trackView } = trackColumn;

	const column = () => state.column();
	const isColumn = (target: number) => isPaneFocused() && column() === target;
	const lastColumn = () =>
		isSongList() ? COLUMN_REGISTRY.items : COLUMN_REGISTRY.tracks;
	const setColumn = (target: number) =>
		state.setColumn(clamp(target, state.firstColumn, lastColumn()));
	const isInGrid = () => column() === COLUMN_REGISTRY.items && !isSongList();
	const activeView = () => {
		switch (column()) {
			case COLUMN_REGISTRY.entries:
				return entryView;
			case COLUMN_REGISTRY.items:
				return isSongList() ? songView : albumView;
			default:
				return trackView;
		}
	};
	const songsOfColumn = (): Child[] | undefined => {
		if (column() === COLUMN_REGISTRY.tracks) return trackView.visible();
		if (column() === COLUMN_REGISTRY.items && isSongList()) {
			return songView.visible();
		}
		return undefined;
	};

	return {
		state,
		...entryColumn,
		...itemColumn,
		...trackColumn,
		column,
		isColumn,
		setColumn,
		isInGrid,
		activeView,
		songsOfColumn,
	};
};

export type Columns = ReturnType<typeof createColumns>;

// The finder asked for an entry or an album: shown once its list has loaded.
export const revealWanted = (columns: Columns) => {
	const { state } = columns;
	createEffect(() => {
		const wanted = state.wantedEntry();
		const loaded = readyItems(columns.entries);
		if (wanted === undefined || loaded.length === 0) return;
		const index = loaded.findIndex((candidate) => candidate.name === wanted);
		state.setWantedEntry(undefined);
		if (index < 0) return;
		columns.entryView.select(index);
		columns.setColumn(COLUMN_REGISTRY.items);
	});
	createEffect(() => {
		const wanted = state.wantedAlbum();
		const loaded = readyItems(columns.albums);
		if (wanted === undefined || loaded.length === 0) return;
		const index = loaded.findIndex((candidate) => candidate.id === wanted);
		state.setWantedAlbum(undefined);
		if (index < 0) return;
		columns.setItemCursor(index);
		columns.setColumn(COLUMN_REGISTRY.tracks);
	});
};

// What the section's view has room for at its width.
export const createWidths = (width: Accessor<number>, columns: Columns) => {
	const hasPanel = () => width() - PANEL_SPAN >= PANEL_MIN_MAIN_WIDTH;
	const mainWidth = () => width() - (hasPanel() ? PANEL_SPAN : 0);
	const hasEntryList = () =>
		!columns.isTabbed &&
		(mainWidth() >= ENTRY_LIST_MIN_MAIN_WIDTH ||
			columns.column() === COLUMN_REGISTRY.entries);
	// Narrow, the entry list takes the whole width while it has the keys, the album's
	// songs while they have them.
	const hasItems = () =>
		mainWidth() >= ENTRY_LIST_MIN_MAIN_WIDTH ||
		columns.column() !== COLUMN_REGISTRY.entries;
	const isPanelInPlace = () =>
		!hasPanel() &&
		columns.column() === COLUMN_REGISTRY.tracks &&
		columns.album() !== undefined;
	return { hasPanel, mainWidth, hasEntryList, hasItems, isPanelInPlace };
};

export type Widths = ReturnType<typeof createWidths>;
