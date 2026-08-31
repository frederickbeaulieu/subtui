import type { Child } from "subsonic-api";

import { songQuery } from "@/state/filters.ts";
import { api } from "@/subsonic/api.ts";

const SONG_TAB_REGISTRY = {
	random: {
		name: "Random",
		description: "Random songs",
		fetch: async () => (await api.getRandomSongs()).randomSongs.song ?? [],
	},
	starred: {
		name: "Starred",
		description: "Starred songs",
		fetch: async () => (await api.getStarred2()).starred2.song ?? [],
	},
	search: {
		name: "Search",
		description: "Search",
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
	{ name: string; description: string; fetch: () => Promise<Child[]> }
>;

type SongTab = keyof typeof SONG_TAB_REGISTRY;

const SONG_TABS = Object.keys(SONG_TAB_REGISTRY) as SongTab[];

const songTab = (key: SongTab) => ({
	getName: () => SONG_TAB_REGISTRY[key].name,
	getDescription: () => SONG_TAB_REGISTRY[key].description,
	getSongs: () => SONG_TAB_REGISTRY[key].fetch(),
});

export type { SongTab };
export { SONG_TABS, songTab };
