import { createSignal } from "solid-js";
import type { AlbumID3, Child } from "subsonic-api";

import { type TextKey, translate, translateCount } from "@/i18n/i18n.ts";
import { joinDetails } from "@/lib/details.ts";
import { tagsOf } from "@/lib/tags.ts";
import type { Section } from "@/state/sections.ts";
import {
	api,
	getAlbumList,
	getRandomSongs,
	MAX_LIST_SIZE,
	SubsonicError,
} from "@/subsonic/api.ts";

// A tab line of fixed lists, or a list of entries beside what the highlighted one holds.
const LAYOUT_REGISTRY = { tabs: {}, list: {} } as const;

// What the genres show of each genre, on the tabs above the grid.
const GENRE_CONTENT_REGISTRY = {
	albums: { name: "tabs.genre.albums.name" },
	songs: { name: "tabs.genre.songs.name" },
} satisfies Record<string, { name: TextKey }>;

// The entry, its albums (a grid with an album panel), its songs (a table), the album's songs.
const COLUMN_REGISTRY = { entries: 0, items: 1, tracks: 2 } as const;

// Navidrome answers getArtists with error 70 (not found) when the library has no album artist.
const NOT_FOUND_CODE = 70;
// No endpoint lists the years: they come from one byYear request over every year, newest
// first (fromYear later than toYear reverses the order). Albums without a year are left out.
const OLDEST_YEAR = 1;

const LAYOUT = tagsOf(LAYOUT_REGISTRY);

const GENRE_CONTENT = tagsOf(GENRE_CONTENT_REGISTRY);

type Layout = keyof typeof LAYOUT_REGISTRY;
type GenreContent = keyof typeof GENRE_CONTENT_REGISTRY;

// A tab or a list row: albums, songs, or both (a genre, whose tab chooses).
type Entry = {
	name: string;
	description: string;
	coverArt?: string;
	loadAlbums?: () => Promise<AlbumID3[]>;
	loadSongs?: () => Promise<Child[]>;
};

type Library = { layout: Layout; loadEntries: () => Promise<Entry[]> };

const [genreContent, setGenreContent] = createSignal<GenreContent>(
	GENRE_CONTENT.albums,
);

const GENRE_CONTENTS = Object.keys(GENRE_CONTENT_REGISTRY) as GenreContent[];

const albumsCount = (count: number) =>
	translateCount(
		{ one: "counts.albums.one", other: "counts.albums.other" },
		count,
	);

const songsCount = (count: number) =>
	translateCount(
		{ one: "counts.songs.one", other: "counts.songs.other" },
		count,
	);

// A fixed list, as a tab.
const tab = (
	name: TextKey,
	description: TextKey,
	load: Pick<Entry, "loadAlbums" | "loadSongs">,
): Entry => ({
	name: translate(name),
	description: translate(description),
	...load,
});

const albumList = (type: Parameters<typeof getAlbumList>[0]["type"]) => () =>
	getAlbumList({ type, size: MAX_LIST_SIZE });

const loadArtists = async (): Promise<Entry[]> => {
	try {
		const { index = [] } = (await api.getArtists()).artists;
		return index
			.flatMap((letter) => letter.artist ?? [])
			.map((artist) => ({
				name: artist.name,
				description: albumsCount(artist.albumCount ?? 0),
				coverArt: artist.coverArt,
				loadAlbums: async () =>
					(await api.getArtist({ id: artist.id })).artist.album ?? [],
			}));
	} catch (error) {
		if (error instanceof SubsonicError && error.code === NOT_FOUND_CODE) {
			return [];
		}
		throw error;
	}
};

const loadGenres = async (): Promise<Entry[]> =>
	((await api.getGenres()).genres.genre ?? [])
		.toSorted((first, second) => first.value.localeCompare(second.value))
		.map((genre) => ({
			name: genre.value,
			description: joinDetails([
				albumsCount(genre.albumCount ?? 0),
				songsCount(genre.songCount),
			]),
			loadAlbums: () =>
				getAlbumList({
					type: "byGenre",
					genre: genre.value,
					size: MAX_LIST_SIZE,
				}),
			loadSongs: async () =>
				(
					await api.getSongsByGenre({
						genre: genre.value,
						count: MAX_LIST_SIZE,
					})
				).songsByGenre.song ?? [],
		}));

const loadYears = async (): Promise<Entry[]> => {
	const albums = await getAlbumList({
		type: "byYear",
		fromYear: new Date().getFullYear(),
		toYear: OLDEST_YEAR,
		size: MAX_LIST_SIZE,
	});
	const byYear = Map.groupBy(
		albums.filter((album) => album.year),
		(album) => album.year ?? 0,
	);
	return [...byYear].map(([year, yearAlbums]) => ({
		name: String(year),
		description: albumsCount(yearAlbums.length),
		loadAlbums: async () => yearAlbums,
	}));
};

// What each browsing section lists; Now playing and the queue have views of their own.
const LIBRARY: Partial<Record<Section, Library>> = {
	home: {
		layout: LAYOUT.tabs,
		loadEntries: async () => [
			tab("tabs.home.newest.name", "tabs.home.newest.description", {
				loadAlbums: albumList("newest"),
			}),
			tab(
				"tabs.home.recentlyPlayed.name",
				"tabs.home.recentlyPlayed.description",
				{ loadAlbums: albumList("recent") },
			),
		],
	},
	songs: {
		layout: LAYOUT.tabs,
		loadEntries: async () => [
			tab("tabs.random.name", "tabs.random.description", {
				loadSongs: () => getRandomSongs(),
			}),
			tab("tabs.starred.name", "tabs.starred.description", {
				loadSongs: async () => (await api.getStarred2()).starred2.song ?? [],
			}),
		],
	},
	albums: {
		layout: LAYOUT.tabs,
		loadEntries: async () => [
			tab("tabs.albums.all.name", "tabs.albums.all.description", {
				loadAlbums: albumList("alphabeticalByName"),
			}),
			tab("tabs.albums.newest.name", "tabs.albums.newest.description", {
				loadAlbums: albumList("newest"),
			}),
			tab(
				"tabs.albums.recentlyPlayed.name",
				"tabs.albums.recentlyPlayed.description",
				{ loadAlbums: albumList("recent") },
			),
			tab("tabs.albums.topRated.name", "tabs.albums.topRated.description", {
				loadAlbums: albumList("highest"),
			}),
			tab("tabs.albums.starred.name", "tabs.albums.starred.description", {
				loadAlbums: async () => (await api.getStarred2()).starred2.album ?? [],
			}),
			tab("tabs.albums.random.name", "tabs.albums.random.description", {
				loadAlbums: albumList("random"),
			}),
		],
	},
	artists: { layout: LAYOUT.list, loadEntries: loadArtists },
	genres: { layout: LAYOUT.list, loadEntries: loadGenres },
	years: { layout: LAYOUT.list, loadEntries: loadYears },
};

// A genre shows its albums or its songs, as its tab says; other entries have one or the other.
const showsSongs = (entry: Entry) =>
	entry.loadSongs !== undefined &&
	(entry.loadAlbums === undefined || genreContent() === GENRE_CONTENT.songs);

// Kept here, not in the view, so that leaving a section and coming back finds the same place.
const createBrowseState = (layout: Layout) => {
	const firstColumn =
		layout === LAYOUT.tabs ? COLUMN_REGISTRY.items : COLUMN_REGISTRY.entries;
	const [column, setColumn] = createSignal<number>(firstColumn);
	const [entryCursor, setEntryCursor] = createSignal(0);
	const [itemCursor, setItemCursor] = createSignal(0);
	const [trackCursor, setTrackCursor] = createSignal(0);
	// Shown once loaded, as the finder asks: the entry of that name, the album of that id.
	const [wantedEntry, setWantedEntry] = createSignal<string>();
	const [wantedAlbum, setWantedAlbum] = createSignal<string>();
	return {
		firstColumn,
		column,
		setColumn,
		entryCursor,
		setEntryCursor,
		itemCursor,
		setItemCursor,
		trackCursor,
		setTrackCursor,
		wantedEntry,
		setWantedEntry,
		wantedAlbum,
		setWantedAlbum,
	};
};

type BrowseState = ReturnType<typeof createBrowseState>;

const browseStates = new Map<Section, BrowseState>();

const browseStateOf = (section: Section, layout: Layout) => {
	const known = browseStates.get(section);
	if (known !== undefined) return known;
	const created = createBrowseState(layout);
	browseStates.set(section, created);
	return created;
};

// Opens a section on an entry or an album, once its lists have loaded.
const reveal = (
	section: Section,
	wanted: { entryName?: string; albumId?: string },
) => {
	const library = LIBRARY[section];
	if (library === undefined) return;
	const state = browseStateOf(section, library.layout);
	state.setColumn(state.firstColumn);
	state.setEntryCursor(0);
	state.setWantedEntry(wanted.entryName);
	state.setWantedAlbum(wanted.albumId);
};

export type { BrowseState, Entry, Library };
export {
	albumsCount,
	browseStateOf,
	COLUMN_REGISTRY,
	GENRE_CONTENT_REGISTRY,
	GENRE_CONTENTS,
	genreContent,
	LAYOUT,
	LIBRARY,
	reveal,
	setGenreContent,
	showsSongs,
	songsCount,
};
