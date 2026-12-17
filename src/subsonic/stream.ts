import type { Audio } from "@opentui/core";
import { delay } from "es-toolkit";
import pRetry, { AbortError } from "p-retry";
import type { Child } from "subsonic-api";

import { api } from "@/subsonic/api.ts";

// OpenTUI decodes mp3, flac and raw PCM only. Naming the format also keeps Navidrome from
// downsampling to its default, opus.
const STREAM_FORMAT = "mp3";
const MAX_BIT_RATE = 320;
const MILLISECONDS_PER_SECOND = 1000;
const HTTP_TOO_MANY_REQUESTS = 429;
const RETRIES = 3;

// Navidrome answers 429 with Retry-After when its transcoding slots are full.
class RetryLater extends Error {
	constructor(readonly waitMs: number) {
		super(`HTTP ${HTTP_TOO_MANY_REQUESTS}`);
	}
}

// Navidrome sends an mp3 at or below the requested bitrate as the file itself, and ignores
// timeOffset then. A seek asks for just under the song's bitrate, so that it is transcoded
// from the right second at about the same quality.
const maxBitRate = (song: Child, seconds: number) =>
	seconds > 0
		? Math.min(MAX_BIT_RATE, (song.bitRate ?? MAX_BIT_RATE) - 1)
		: MAX_BIT_RATE;

const fetchAudio = (url: string, signal: AbortSignal) =>
	pRetry(
		async () => {
			const response = await fetch(url, { signal });
			if (response.status === HTTP_TOO_MANY_REQUESTS) {
				const seconds = Number(response.headers.get("retry-after") ?? 0);
				throw new RetryLater(seconds * MILLISECONDS_PER_SECOND);
			}
			if (!response.ok || !response.body) {
				throw new AbortError(`HTTP ${response.status}`);
			}
			return response.body;
		},
		{
			retries: RETRIES,
			signal,
			onFailedAttempt: async ({ error }) => {
				if (error instanceof RetryLater) await delay(error.waitMs, { signal });
			},
		},
	);

// Plays a song from a whole second.
export const openSongStream = (audio: Audio, song: Child, seconds: number) =>
	audio.playStreamSource(
		{
			async connect({ signal }) {
				const url = await api.streamURL({
					id: song.id,
					format: STREAM_FORMAT,
					maxBitRate: maxBitRate(song, seconds),
					timeOffset: seconds > 0 ? seconds : undefined,
				});
				return {
					body: await fetchAudio(url, signal),
					info: undefined,
				};
			},
		},
		// The player restarts a broken stream from where it was; a reconnect here would
		// restart it from the requested second.
		{ format: STREAM_FORMAT, reconnect: { maxRetries: 0 } },
	);
