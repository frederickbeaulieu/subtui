import type { Child } from "subsonic-api";

import { ColumnPane, createColumnState } from "@/components/ColumnPane.tsx";
import { type MessageKey, translate } from "@/i18n/i18n.ts";
import { api } from "@/subsonic/api.ts";

const SONG_CATEGORY_REGISTRY = {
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
} satisfies Record<
	string,
	{ name: MessageKey; description: MessageKey; fetch: () => Promise<Child[]> }
>;

type SongCategory = keyof typeof SONG_CATEGORY_REGISTRY;

const SONG_CATEGORIES = Object.keys(SONG_CATEGORY_REGISTRY) as SongCategory[];

const state = createColumnState();

export const SongPane = () => (
	<ColumnPane
		title={translate("sections.songs.name")}
		state={state}
		loadEntries={async () => SONG_CATEGORIES}
		hideEntryDescriptions
		describe={(category) => ({
			name: translate(SONG_CATEGORY_REGISTRY[category].name),
			description: translate(SONG_CATEGORY_REGISTRY[category].description),
		})}
		loadEntrySongs={(category) => SONG_CATEGORY_REGISTRY[category].fetch()}
	/>
);
