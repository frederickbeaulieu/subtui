import type { Accessor } from "solid-js";
import type { Columns } from "@/components/browse/columns.ts";
import { clampIndex, readyItems, wrapIndex } from "@/lib/lists.ts";
import { registerKeys } from "@/state/keymap.ts";
import {
	COLUMN_REGISTRY,
	type Entry,
	GENRE_CONTENTS,
	genreContent,
	setGenreContent,
	showsSongs,
} from "@/state/library.ts";
import { isPaneFocused } from "@/state/navigation.ts";
import { enqueue, play } from "@/state/player.ts";
import type { Section } from "@/state/sections.ts";
import { SECTION } from "@/state/sections.ts";
import { getAlbumSongs } from "@/subsonic/api.ts";

// Every song of an entry: its own, or those of each of its albums.
const songsOfEntry = async (entry: Entry) => {
	if (showsSongs(entry)) return (await entry.loadSongs?.()) ?? [];
	const albums = (await entry.loadAlbums?.()) ?? [];
	return (
		await Promise.all(albums.map((album) => getAlbumSongs(album.id)))
	).flat();
};

// Enter: an entry or an album opens, a song plays.
const activate = (columns: Columns) => {
	const { songView, trackView } = columns;
	switch (columns.column()) {
		case COLUMN_REGISTRY.entries:
			columns.setColumn(COLUMN_REGISTRY.items);
			return;
		case COLUMN_REGISTRY.items:
			if (columns.isSongList()) play(songView.visible(), songView.position());
			else if (columns.album() !== undefined) {
				columns.setColumn(COLUMN_REGISTRY.tracks);
			}
			return;
		default:
			play(trackView.visible(), trackView.position());
	}
};

// a: the songs of what is highlighted join the queue.
const addToQueue = (columns: Columns) => {
	switch (columns.column()) {
		case COLUMN_REGISTRY.entries: {
			const current = columns.entryView.selected();
			if (current !== undefined) void songsOfEntry(current).then(enqueue);
			return;
		}
		case COLUMN_REGISTRY.items: {
			if (columns.isSongList()) {
				const song = columns.songView.selected();
				if (song !== undefined) enqueue([song]);
				return;
			}
			const current = columns.album();
			if (current !== undefined) {
				void getAlbumSongs(current.id).then(enqueue);
			}
			return;
		}
		default: {
			const song = columns.trackView.selected();
			if (song !== undefined) enqueue([song]);
		}
	}
};

// In the grid, h goes back a tile, and from a row's first tile to the entries.
const moveLeft = (columns: Columns, rowLength: number) => {
	const { albumView } = columns;
	const position = albumView.position();
	if (
		!columns.isInGrid() ||
		(position % rowLength === 0 && !columns.isTabbed)
	) {
		columns.setColumn(columns.column() - 1);
		return;
	}
	albumView.select(clampIndex(position - 1, albumView.visible().length));
};

const moveRight = (columns: Columns) => {
	const { albumView } = columns;
	if (!columns.isInGrid()) {
		if (columns.column() === COLUMN_REGISTRY.entries) {
			columns.setColumn(COLUMN_REGISTRY.items);
		}
		return;
	}
	albumView.select(
		clampIndex(albumView.position() + 1, albumView.visible().length),
	);
};

// H and L: the next tab, or a genre's albums or songs.
const switchTab = (columns: Columns, section: Section, delta: number) => {
	const { state } = columns;
	if (columns.isTabbed) {
		const count = readyItems(columns.entries).length;
		if (count === 0) return;
		state.setEntryCursor(wrapIndex(state.entryCursor() + delta, count));
		columns.setItemCursor(0);
		state.setColumn(COLUMN_REGISTRY.items);
		return;
	}
	if (section !== SECTION.genres) return;
	const contentIndex = GENRE_CONTENTS.indexOf(genreContent());
	const next =
		GENRE_CONTENTS[wrapIndex(contentIndex + delta, GENRE_CONTENTS.length)];
	if (next === undefined) return;
	setGenreContent(next);
	columns.setItemCursor(0);
	columns.setColumn(columns.column());
};

export const registerBrowseKeys = (
	columns: Columns,
	section: Section,
	rowLength: Accessor<number>,
) =>
	registerKeys({
		isActive: isPaneFocused,
		list: {
			length: () => columns.activeView().visible().length,
			cursor: () => columns.activeView().position(),
			setCursor: (index) => columns.activeView().select(index),
			rowLength: () => (columns.isInGrid() ? rowLength() : 1),
			isSongList: () => columns.songsOfColumn() !== undefined,
			songsBetween: (from, to) =>
				columns.songsOfColumn()?.slice(from, to + 1) ?? [],
		},
		activate: () => activate(columns),
		enqueue: () => addToQueue(columns),
		left: () => moveLeft(columns, rowLength()),
		right: () => moveRight(columns),
		back: () => columns.setColumn(columns.column() - 1),
		switchTab: (delta) => switchTab(columns, section, delta),
		isFilterable: true,
	});
