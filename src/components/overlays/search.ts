import type { AlbumID3, ArtistID3, Child } from "subsonic-api";

import { formatAudio, joinDetails } from "@/lib/details.ts";
import { formatMinutes, formatPlayTime } from "@/lib/time.ts";
import { albumsCount, reveal, songsCount } from "@/state/library.ts";
import { setFocus } from "@/state/navigation.ts";
import { play } from "@/state/player.ts";
import { goToSection, SECTION } from "@/state/sections.ts";
import { api, getAlbumSongs } from "@/subsonic/api.ts";

// Each kind of result the server is asked for, at most.
const RESULT_COUNT = 20;

export const RESULT_KIND = {
	album: "album",
	artist: "artist",
	song: "song",
} as const;

export type Result =
	| {
			kind: typeof RESULT_KIND.album;
			name: string;
			detail: string;
			coverArt?: string;
			album: AlbumID3;
	  }
	| {
			kind: typeof RESULT_KIND.artist;
			name: string;
			detail: string;
			coverArt?: string;
			artist: ArtistID3;
	  }
	| {
			kind: typeof RESULT_KIND.song;
			name: string;
			detail: string;
			coverArt?: string;
			song: Child;
	  };

export const search = async (text: string): Promise<Result[]> => {
	const found = (
		await api.search3({
			query: text,
			albumCount: RESULT_COUNT,
			artistCount: RESULT_COUNT,
			songCount: RESULT_COUNT,
		})
	).searchResult3;
	return [
		...(found.album ?? []).map((album) => ({
			kind: RESULT_KIND.album,
			name: album.name,
			detail: joinDetails([album.artist, album.year]),
			coverArt: album.coverArt,
			album,
		})),
		...(found.artist ?? []).map((artist) => ({
			kind: RESULT_KIND.artist,
			name: artist.name,
			detail: albumsCount(artist.albumCount ?? 0),
			coverArt: artist.coverArt,
			artist,
		})),
		...(found.song ?? []).map((song) => ({
			kind: RESULT_KIND.song,
			name: song.title,
			detail: joinDetails([song.artist, song.album]),
			coverArt: song.coverArt,
			song,
		})),
	];
};

// Enter: a song plays its album from that song, an album or an artist opens in its section.
export const openResult = (result: Result) => {
	switch (result.kind) {
		case RESULT_KIND.song: {
			const { song } = result;
			if (song.albumId === undefined) {
				play([song]);
				return;
			}
			void getAlbumSongs(song.albumId).then((songs) =>
				play(
					songs,
					Math.max(
						songs.findIndex((other) => other.id === song.id),
						0,
					),
				),
			);
			return;
		}
		case RESULT_KIND.album:
			reveal(SECTION.albums, { albumId: result.album.id });
			goToSection(SECTION.albums);
			break;
		case RESULT_KIND.artist:
			reveal(SECTION.artists, { entryName: result.artist.name });
			goToSection(SECTION.artists);
			break;
	}
	setFocus("pane");
};

// What the preview says under the name: an album's genre and length, a song's year and
// format.
export const resultFacts = (result: Result) => {
	switch (result.kind) {
		case RESULT_KIND.album:
			return joinDetails([
				result.album.genre,
				songsCount(result.album.songCount),
				formatMinutes(result.album.duration),
			]);
		case RESULT_KIND.song:
			return joinDetails([
				result.song.year,
				result.song.genre,
				formatAudio(result.song),
				formatPlayTime(result.song.duration ?? 0),
			]);
		case RESULT_KIND.artist:
			return "";
	}
};
