import type { ArtistID3 } from "subsonic-api";

import {
	BrowsePane,
	createBrowseState,
	LoadedAlbums,
} from "@/components/BrowsePane.tsx";
import { translate, translateCount } from "@/i18n/i18n.ts";
import { api, SubsonicError } from "@/subsonic/api.ts";

// Navidrome answers getArtists with error 70 (not found) when the library has no album artist.
const NOT_FOUND_CODE = 70;

const state = createBrowseState<ArtistID3>();

const loadArtists = async () => {
	try {
		const { index = [] } = (await api.getArtists()).artists;
		return index.flatMap((letter) => letter.artist ?? []);
	} catch (error) {
		if (error instanceof SubsonicError && error.code === NOT_FOUND_CODE) {
			return [];
		}
		throw error;
	}
};

const loadArtistAlbums = async (artist: ArtistID3) =>
	(await api.getArtist({ id: artist.id })).artist.album ?? [];

export const ArtistPane = () => (
	<BrowsePane
		title={translate("sections.artists.name")}
		state={state}
		loadEntries={loadArtists}
		describe={(artist) => ({
			name: artist.name,
			description: translateCount(
				{ one: "counts.albums.one", other: "counts.albums.other" },
				artist.albumCount ?? 0,
			),
		})}
		renderOpened={(artist) => (
			<LoadedAlbums load={() => loadArtistAlbums(artist)} />
		)}
	/>
);
