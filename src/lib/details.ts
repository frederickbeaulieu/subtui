import type { Child } from "subsonic-api";

import { translate } from "@/i18n/i18n.ts";

const DETAIL_SEPARATOR = " · ";

// The details given, without the missing ones, on one line.
export const joinDetails = (parts: (string | number | undefined)[]) =>
	parts
		.filter((part) => part !== undefined && part !== "")
		.join(DETAIL_SEPARATOR);

// The file's format and quality: MP3 · 320 kbps.
export const formatAudio = (song: Child) =>
	joinDetails([
		song.suffix?.toUpperCase(),
		song.bitRate === undefined
			? undefined
			: translate("player.bitRate", { bitRate: song.bitRate }),
	]);
