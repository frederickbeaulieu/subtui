import { SubsonicAPI } from "subsonic-api";

import { type Account, loadAccount } from "@/config/account.ts";
import { errorText } from "@/lib/errors.ts";

const FAILED_STATUS = "failed";
const URL_SCHEME = /^\w+:\/\//;
const NO_ACCOUNT =
	"No account: subtui calls the server only once one is logged in";

// Undefined until :login saved one: the app then starts on the login screen.
export const ACCOUNT = await loadAccount();

// The server as the rail shows it: its host, without the scheme.
export const SERVER_NAME = ACCOUNT?.server.replace(URL_SCHEME, "") ?? "";

// The most albums or songs Navidrome returns for one list request (size, count).
export const MAX_LIST_SIZE = 500;
// Songs fetched for a play mode: about three hours of music.
export const PLAY_MODE_SIZE = 50;

type FailedResponse = {
	status: typeof FAILED_STATUS;
	error: { code: number; message: string };
};

export class SubsonicError extends Error {
	constructor(
		readonly code: number,
		message: string,
	) {
		super(message);
	}
}

const isFailed = (response: unknown): response is FailedResponse =>
	(response as { status?: unknown } | undefined)?.status === FAILED_STATUS;

const clientFor = (account: Account) =>
	new SubsonicAPI({
		url: account.server,
		auth: { username: account.username, password: account.password },
	});

// None on the login screen, which imports this module but calls nothing through it.
const client = ACCOUNT === undefined ? undefined : clientFor(ACCOUNT);

// Why the server refuses the account, as it says it; undefined when it accepts it.
export const checkAccount = async (account: Account) => {
	try {
		const response: unknown = await clientFor(account).ping();
		return isFailed(response) ? response.error.message : undefined;
	} catch (error) {
		return errorText(error);
	}
};

// subsonic-api resolves a failed request with { status: "failed", error } instead of rejecting,
// so every call goes through this check: a caller then reads its fields or sees the server's error.
// getCoverArt and the other binary endpoints resolve a fetch Response, whose numeric status passes.
export const api = new Proxy({} as SubsonicAPI, {
	get(_, property) {
		if (client === undefined) throw new Error(NO_ACCOUNT);
		const value = Reflect.get(client, property, client);
		if (typeof value !== "function") return value;
		return async (...args: unknown[]) => {
			const response = await value.apply(client, args);
			if (isFailed(response)) {
				throw new SubsonicError(response.error.code, response.error.message);
			}
			return response;
		};
	},
});

type AlbumListParams = Parameters<SubsonicAPI["getAlbumList2"]>[0];

export const getAlbumList = async (params: AlbumListParams) =>
	(await api.getAlbumList2(params)).albumList2.album ?? [];

export const getAlbumSongs = async (id: string) =>
	(await api.getAlbum({ id })).album.song ?? [];

// Without a size, the server's default (10).
export const getRandomSongs = async (size?: number) =>
	(await api.getRandomSongs({ size })).randomSongs.song ?? [];

// Navidrome takes a song, album, artist or playlist id, and fills from the library when its
// external sources (Last.fm) know too few.
export const getSimilarSongs = async (id: string) =>
	(await api.getSimilarSongs2({ id, count: PLAY_MODE_SIZE })).similarSongs2
		.song ?? [];

// Without external sources, Navidrome returns the artist's starred or 5-star songs only.
export const getTopSongs = async (artistId: string) =>
	(await api.getTopSongs({ id: artistId, count: PLAY_MODE_SIZE })).topSongs
		.song ?? [];
