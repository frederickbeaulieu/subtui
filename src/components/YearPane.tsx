import type { AlbumID3 } from "subsonic-api";

import {
	BrowsePane,
	createBrowseState,
	LoadedAlbums,
} from "@/components/BrowsePane.tsx";
import { translate, translateCount } from "@/i18n/i18n.ts";
import { getAlbumList, MAX_LIST_SIZE } from "@/subsonic/api.ts";

// No endpoint lists the years: they come from one byYear request over every year, newest first
// (fromYear later than toYear reverses the order). Albums without a year are left out.
const OLDEST_YEAR = 1;

type YearEntry = { year: number; albums: AlbumID3[] };

const state = createBrowseState<YearEntry>();

const loadYears = async (): Promise<YearEntry[]> => {
	const albums = await getAlbumList({
		type: "byYear",
		fromYear: new Date().getFullYear(),
		toYear: OLDEST_YEAR,
		size: MAX_LIST_SIZE,
	});
	const byYear = Map.groupBy(
		albums.filter((album) => album.year),
		(album) => album.year ?? 0,
	);
	return [...byYear].map(([year, yearAlbums]) => ({
		year,
		albums: yearAlbums,
	}));
};

export const YearPane = () => (
	<BrowsePane
		title={translate("sections.years.name")}
		state={state}
		loadEntries={loadYears}
		describe={(entry) => ({
			name: String(entry.year),
			description: translateCount(
				{ one: "counts.albums.one", other: "counts.albums.other" },
				entry.albums.length,
			),
		})}
		renderOpened={(entry) => <LoadedAlbums load={async () => entry.albums} />}
	/>
);
