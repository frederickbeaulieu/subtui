import type { AlbumID3 } from "subsonic-api";

import { ColumnPane, createColumnState } from "@/components/panes/Column.tsx";
import { type MessageKey, translate } from "@/i18n/i18n.ts";
import { getAlbumList, MAX_LIST_SIZE } from "@/subsonic/api.ts";

const HOME_CATEGORY_REGISTRY = {
	newest: {
		name: "tabs.home.newest.name",
		description: "tabs.home.newest.description",
		fetch: () => getAlbumList({ type: "newest", size: MAX_LIST_SIZE }),
	},
	recentlyPlayed: {
		name: "tabs.home.recentlyPlayed.name",
		description: "tabs.home.recentlyPlayed.description",
		fetch: () => getAlbumList({ type: "recent", size: MAX_LIST_SIZE }),
	},
} satisfies Record<
	string,
	{
		name: MessageKey;
		description: MessageKey;
		fetch: () => Promise<AlbumID3[]>;
	}
>;

type HomeCategory = keyof typeof HOME_CATEGORY_REGISTRY;

const HOME_CATEGORIES = Object.keys(HOME_CATEGORY_REGISTRY) as HomeCategory[];

const state = createColumnState();

export const HomePane = () => (
	<ColumnPane
		title={translate("sections.home.name")}
		state={state}
		loadEntries={async () => HOME_CATEGORIES}
		hideEntryDescriptions
		describe={(category) => ({
			name: translate(HOME_CATEGORY_REGISTRY[category].name),
			description: translate(HOME_CATEGORY_REGISTRY[category].description),
		})}
		loadAlbums={(category) => HOME_CATEGORY_REGISTRY[category].fetch()}
	/>
);
