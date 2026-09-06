import { createSignal } from "solid-js";
import type { AlbumID3 } from "subsonic-api";

import { AlbumList } from "@/components/AlbumList.tsx";
import { TabbedPane } from "@/components/TabbedPane.tsx";
import type { MessageKey } from "@/i18n/i18n.ts";
import { translate } from "@/i18n/i18n.ts";
import { songQuery } from "@/state/filters.ts";
import { components } from "@/state/navigation.ts";
import { api } from "@/subsonic/api.ts";

const ALBUM_TABS_REGISTRY = {
	all: {
		name: "tabs.albums.all.name",
		description: "tabs.albums.all.description",
		fetch: async () =>
			(await api.getAlbumList2({ type: "alphabeticalByName", size: 500 }))
				.albumList2.album ?? [],
	},
	newest: {
		name: "tabs.albums.newest.name",
		description: "tabs.albums.newest.description",
		fetch: async () =>
			(await api.getAlbumList2({ type: "newest" })).albumList2.album ?? [],
	},
	recentlyPlayed: {
		name: "tabs.albums.recentlyPlayed.name",
		description: "tabs.albums.recentlyPlayed.description",
		fetch: async () =>
			(await api.getAlbumList2({ type: "recent" })).albumList2.album ?? [],
	},
	topRated: {
		name: "tabs.albums.topRated.name",
		description: "tabs.albums.topRated.description",
		fetch: async () =>
			(await api.getAlbumList2({ type: "highest" })).albumList2.album ?? [],
	},
	starred: {
		name: "tabs.albums.starred.name",
		description: "tabs.albums.starred.description",
		fetch: async () => (await api.getStarred2()).starred2.album ?? [],
	},
	random: {
		name: "tabs.albums.random.name",
		description: "tabs.albums.random.description",
		fetch: async () =>
			(await api.getAlbumList2({ type: "random" })).albumList2.album ?? [],
	},
	search: {
		name: "tabs.albums.search.name",
		description: "tabs.albums.search.description",
		fetch: async () =>
			(
				await api.search3({
					query: songQuery(),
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

const [albumsTab, setAlbumsTab] = createSignal<AlbumTab>("all");

const cycleAlbumTab = (delta: number) => {
	const index = ALBUM_TABS.indexOf(albumsTab());
	setAlbumsTab(
		ALBUM_TABS[(index + delta + ALBUM_TABS.length) % ALBUM_TABS.length] ??
			"all",
	);
};

const pane = components.pane;

export const AlbumPane = () => (
	<TabbedPane
		title={translate("sections.albums.name")}
		tabs={ALBUM_TABS}
		tab={albumsTab}
		setTab={setAlbumsTab}
		getName={(key) => translate(ALBUM_TABS_REGISTRY[key].name)}
		getDescription={(key) => translate(ALBUM_TABS_REGISTRY[key].description)}
		focused={pane.isFocused}
		load={(key) => ALBUM_TABS_REGISTRY[key].fetch()}
		renderList={(albums) => (
			<AlbumList albums={albums()} focused={pane.isFocused()} />
		)}
	/>
);

export { cycleAlbumTab };
