import type { AlbumID3 } from "subsonic-api";

import { ColumnPane, createColumnState } from "@/components/panes/Column.tsx";
import { type MessageKey, translate } from "@/i18n/i18n.ts";
import { api, getAlbumList, MAX_LIST_SIZE } from "@/subsonic/api.ts";

const ALBUM_CATEGORY_REGISTRY = {
	all: {
		name: "tabs.albums.all.name",
		description: "tabs.albums.all.description",
		fetch: () =>
			getAlbumList({
				type: "alphabeticalByName",
				size: MAX_LIST_SIZE,
			}),
	},
	newest: {
		name: "tabs.albums.newest.name",
		description: "tabs.albums.newest.description",
		fetch: () => getAlbumList({ type: "newest", size: MAX_LIST_SIZE }),
	},
	recentlyPlayed: {
		name: "tabs.albums.recentlyPlayed.name",
		description: "tabs.albums.recentlyPlayed.description",
		fetch: () => getAlbumList({ type: "recent", size: MAX_LIST_SIZE }),
	},
	topRated: {
		name: "tabs.albums.topRated.name",
		description: "tabs.albums.topRated.description",
		fetch: () => getAlbumList({ type: "highest", size: MAX_LIST_SIZE }),
	},
	starred: {
		name: "tabs.albums.starred.name",
		description: "tabs.albums.starred.description",
		fetch: async () => (await api.getStarred2()).starred2.album ?? [],
	},
	random: {
		name: "tabs.albums.random.name",
		description: "tabs.albums.random.description",
		fetch: () => getAlbumList({ type: "random", size: MAX_LIST_SIZE }),
	},
} satisfies Record<
	string,
	{
		name: MessageKey;
		description: MessageKey;
		fetch: () => Promise<AlbumID3[]>;
	}
>;

type AlbumCategory = keyof typeof ALBUM_CATEGORY_REGISTRY;

const ALBUM_CATEGORIES = Object.keys(
	ALBUM_CATEGORY_REGISTRY,
) as AlbumCategory[];

const state = createColumnState();

export const AlbumPane = () => (
	<ColumnPane
		title={translate("sections.albums.name")}
		state={state}
		loadEntries={async () => ALBUM_CATEGORIES}
		hideEntryDescriptions
		describe={(category) => ({
			name: translate(ALBUM_CATEGORY_REGISTRY[category].name),
			description: translate(ALBUM_CATEGORY_REGISTRY[category].description),
		})}
		loadAlbums={(category) => ALBUM_CATEGORY_REGISTRY[category].fetch()}
	/>
);
