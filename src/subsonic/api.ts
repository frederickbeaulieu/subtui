import { SubsonicAPI } from "subsonic-api";

import {
	SUBSONIC_PASSWORD,
	SUBSONIC_URL,
	SUBSONIC_USERNAME,
} from "@/config/config.ts";

export const api = new SubsonicAPI({
	url: SUBSONIC_URL,
	auth: {
		username: SUBSONIC_USERNAME,
		password: SUBSONIC_PASSWORD,
	},
});

type AlbumListParams = Parameters<SubsonicAPI["getAlbumList2"]>[0];

export const getAlbumList = async (params: AlbumListParams) =>
	(await api.getAlbumList2(params)).albumList2.album ?? [];
