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
