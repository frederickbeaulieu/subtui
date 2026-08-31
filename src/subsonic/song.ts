import type { Child } from "subsonic-api";
import type { MessageKey } from "@/i18n/i18n.ts";
import { translate } from "@/i18n/i18n.ts";
import { songQuery } from "@/state/filters.ts";
import { api } from "@/subsonic/api.ts";

const SONG_TAB_REGISTRY = {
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

type SongTab = keyof typeof SONG_TAB_REGISTRY;

const SONG_TABS = Object.keys(SONG_TAB_REGISTRY) as SongTab[];

const songTab = (key: SongTab) => ({
	getName: () => translate(SONG_TAB_REGISTRY[key].name),
	getDescription: () => translate(SONG_TAB_REGISTRY[key].description),
	getSongs: () => SONG_TAB_REGISTRY[key].fetch(),
});

export type { SongTab };
export { SONG_TABS, songTab };
