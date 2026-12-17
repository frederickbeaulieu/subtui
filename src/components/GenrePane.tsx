import { useKeyboard } from "@opentui/solid";
import { createSignal } from "solid-js";
import type { Genre } from "subsonic-api";

import { ColumnPane, createColumnState } from "@/components/ColumnPane.tsx";
import { TabBar } from "@/components/TabBar.tsx";
import { type MessageKey, translate, translateCount } from "@/i18n/i18n.ts";
import { adjacentItem } from "@/lib/collections.ts";
import { components } from "@/state/navigation.ts";
import { api, getAlbumList, MAX_LIST_SIZE } from "@/subsonic/api.ts";

const COUNT_SEPARATOR = " · ";

const pane = components.pane;

const GENRE_TABS_REGISTRY = {
	albums: { name: "tabs.genre.albums.name" },
	songs: { name: "tabs.genre.songs.name" },
} satisfies Record<string, { name: MessageKey }>;

type GenreTab = keyof typeof GENRE_TABS_REGISTRY;

const GENRE_TABS = Object.keys(GENRE_TABS_REGISTRY) as GenreTab[];

const state = createColumnState();
const [genreTab, setGenreTab] = createSignal<GenreTab>("albums");

const loadGenres = async () =>
	((await api.getGenres()).genres.genre ?? []).toSorted((first, second) =>
		first.value.localeCompare(second.value),
	);

const loadGenreAlbums = (genre: Genre) =>
	getAlbumList({ type: "byGenre", genre: genre.value, size: MAX_LIST_SIZE });

const loadGenreSongs = async (genre: Genre) =>
	(await api.getSongsByGenre({ genre: genre.value, count: MAX_LIST_SIZE }))
		.songsByGenre.song ?? [];

export const GenrePane = () => {
	// Left and right move between the columns here, so only Shift+H and Shift+L switch tabs.
	useKeyboard((key) => {
		if (!pane.isFocused() || !key.shift) return;
		const delta = key.name === "h" ? -1 : key.name === "l" ? 1 : 0;
		if (delta === 0) return;
		const next = adjacentItem(GENRE_TABS, genreTab(), delta);
		if (next !== undefined) setGenreTab(next);
	});

	return (
		<ColumnPane
			title={translate("sections.genres.name")}
			state={state}
			header={
				<TabBar
					tabs={GENRE_TABS}
					selected={genreTab}
					getName={(key) => translate(GENRE_TABS_REGISTRY[key].name)}
					onSelect={setGenreTab}
					focused={pane.isFocused}
					arrowKeys={false}
				/>
			}
			loadEntries={loadGenres}
			describe={(genre) => ({
				name: genre.value,
				description: [
					translateCount(
						{ one: "counts.albums.one", other: "counts.albums.other" },
						genre.albumCount,
					),
					translateCount(
						{ one: "counts.songs.one", other: "counts.songs.other" },
						genre.songCount,
					),
				].join(COUNT_SEPARATOR),
			})}
			loadAlbums={loadGenreAlbums}
			loadEntrySongs={genreTab() === "songs" ? loadGenreSongs : undefined}
		/>
	);
};
