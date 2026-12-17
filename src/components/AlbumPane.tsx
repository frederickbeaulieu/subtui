import { createSignal } from "solid-js";
import type { AlbumID3 } from "subsonic-api";

import { AlbumList } from "@/components/AlbumList.tsx";
import { TabbedPane } from "@/components/TabbedPane.tsx";
import type { MessageKey } from "@/i18n/i18n.ts";
import { translate } from "@/i18n/i18n.ts";
import { components } from "@/state/navigation.ts";
import { api, getAlbumList } from "@/subsonic/api.ts";

const ALL_ALBUMS_SIZE = 500;

const ALBUM_TABS_REGISTRY = {
	all: {
		name: "tabs.albums.all.name",
		description: "tabs.albums.all.description",
		fetch: () =>
			getAlbumList({
				type: "alphabeticalByName",
				size: ALL_ALBUMS_SIZE,
			}),
	},
	newest: {
		name: "tabs.albums.newest.name",
		description: "tabs.albums.newest.description",
		fetch: () => getAlbumList({ type: "newest" }),
	},
	recentlyPlayed: {
		name: "tabs.albums.recentlyPlayed.name",
		description: "tabs.albums.recentlyPlayed.description",
		fetch: () => getAlbumList({ type: "recent" }),
	},
	topRated: {
		name: "tabs.albums.topRated.name",
		description: "tabs.albums.topRated.description",
		fetch: () => getAlbumList({ type: "highest" }),
	},
	starred: {
		name: "tabs.albums.starred.name",
		description: "tabs.albums.starred.description",
		fetch: async () => (await api.getStarred2()).starred2.album ?? [],
	},
	random: {
		name: "tabs.albums.random.name",
		description: "tabs.albums.random.description",
		fetch: () => getAlbumList({ type: "random" }),
	},
	search: {
		name: "tabs.albums.search.name",
		description: "tabs.albums.search.description",
		fetch: async () =>
			(
				await api.search3({
					query: albumQuery(),
					artistCount: 0,
					songCount: 0,
				})
			).searchResult3.album ?? [],
	},
} satisfies Record<
	string,
	{
		name: MessageKey;
		description: MessageKey;
		fetch: () => Promise<AlbumID3[]>;
	}
>;

type AlbumTab = keyof typeof ALBUM_TABS_REGISTRY;

const ALBUM_TABS = Object.keys(ALBUM_TABS_REGISTRY) as AlbumTab[];

const [albumQuery, setAlbumQuery] = createSignal("");
const [albumsTab, setAlbumsTab] = createSignal<AlbumTab>("all");

const pane = components.pane;

export const AlbumPane = () => (
	<TabbedPane
		title={translate("sections.albums.name")}
		tabs={ALBUM_TABS}
		tab={albumsTab}
		setTab={setAlbumsTab}
		getName={(key) => translate(ALBUM_TABS_REGISTRY[key].name)}
		focused={pane.isFocused}
		search={{ tab: "search", query: albumQuery, setQuery: setAlbumQuery }}
		load={(key) => ALBUM_TABS_REGISTRY[key].fetch()}
		renderList={(albums) => (
			<AlbumList albums={albums()} focused={pane.isFocused()} />
		)}
	/>
);
