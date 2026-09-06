import { createSignal } from "solid-js";
import type { Child } from "subsonic-api";

import { SongList } from "@/components/SongList.tsx";
import { TabbedPane } from "@/components/TabbedPane.tsx";
import type { MessageKey } from "@/i18n/i18n.ts";
import { translate } from "@/i18n/i18n.ts";
import { songQuery } from "@/state/filters.ts";
import { components } from "@/state/navigation.ts";
import { api } from "@/subsonic/api.ts";

const SONG_TABS_REGISTRY = {
	random: {
		name: "tabs.random.name",
		description: "tabs.random.description",
		fetch: async () => (await api.getRandomSongs()).randomSongs.song ?? [],
	},
	starred: {
		name: "tabs.starred.name",
		description: "tabs.starred.description",
		fetch: async () => (await api.getStarred2()).starred2.song ?? [],
	},
	search: {
		name: "tabs.search.name",
		description: "tabs.search.description",
		fetch: async () =>
			(
				await api.search3({
					query: songQuery(),
					artistCount: 0,
					albumCount: 0,
				})
			).searchResult3.song ?? [],
	},
} satisfies Record<
	string,
	{ name: MessageKey; description: MessageKey; fetch: () => Promise<Child[]> }
>;

type SongTab = keyof typeof SONG_TABS_REGISTRY;

const SONG_TABS = Object.keys(SONG_TABS_REGISTRY) as SongTab[];

const [songsTab, setSongsTab] = createSignal<SongTab>("random");

const cycleSongTab = (delta: number) => {
	const index = SONG_TABS.indexOf(songsTab());
	setSongsTab(
		SONG_TABS[(index + delta + SONG_TABS.length) % SONG_TABS.length] ??
			"random",
	);
};

const pane = components.pane;

export const SongPane = () => (
	<TabbedPane
		title={translate("sections.songs.name")}
		tabs={SONG_TABS}
		tab={songsTab}
		setTab={setSongsTab}
		getName={(key) => translate(SONG_TABS_REGISTRY[key].name)}
		getDescription={(key) => translate(SONG_TABS_REGISTRY[key].description)}
		focused={pane.isFocused}
		load={(key) => SONG_TABS_REGISTRY[key].fetch()}
		renderList={(songs) => (
			<SongList songs={songs()} focused={pane.isFocused()} />
		)}
	/>
);

export { cycleSongTab };
