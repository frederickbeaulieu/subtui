import type { Genre } from "subsonic-api";

import { BrowsePane, createBrowseState } from "@/components/BrowsePane.tsx";
import { translate, translateCount } from "@/i18n/i18n.ts";
import { api, getAlbumList, MAX_LIST_SIZE } from "@/subsonic/api.ts";

const COUNT_SEPARATOR = " · ";

const state = createBrowseState<Genre>();

const loadGenres = async () =>
	((await api.getGenres()).genres.genre ?? []).toSorted((first, second) =>
		first.value.localeCompare(second.value),
	);

const loadGenreAlbums = (genre: Genre) =>
	getAlbumList({ type: "byGenre", genre: genre.value, size: MAX_LIST_SIZE });

export const GenrePane = () => (
	<BrowsePane
		title={translate("sections.genres.name")}
		state={state}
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
	/>
);
