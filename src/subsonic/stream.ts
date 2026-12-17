import type { Audio } from "@opentui/core";
import { delay } from "es-toolkit";
import pRetry, { AbortError } from "p-retry";
import type { Child } from "subsonic-api";

import { api } from "@/subsonic/api.ts";

// OpenTUI decodes mp3, flac and raw PCM only. Naming the format also keeps Navidrome from
// downsampling to its default, opus.
const STREAM_FORMAT = "mp3";
const MAX_BIT_RATE = 320;
const BYTES_PER_SECOND_PER_KBPS = 125;
const MILLISECONDS_PER_SECOND = 1000;
const HTTP_TOO_MANY_REQUESTS = 429;
const RETRIES = 3;

// Navidrome answers 429 with Retry-After when its transcoding slots are full.
class RetryLater extends Error {
	constructor(readonly waitMs: number) {
		super(`HTTP ${HTTP_TOO_MANY_REQUESTS}`);
	}
}

// Where a second of the song starts in its file. The audio sits after the tags, which can
// outweigh the music in a short song (an embedded cover), so it is counted from the end.
const byteOffset = (song: Child, seconds: number) => {
	const bytesPerSecond = (song.bitRate ?? 0) * BYTES_PER_SECOND_PER_KBPS;
	const tagBytes = Math.max(
		(song.size ?? 0) - (song.duration ?? 0) * bytesPerSecond,
		0,
	);
	return Math.round(tagBytes + seconds * bytesPerSecond);
};

const fetchAudio = (
	url: string,
	headers: Record<string, string>,
	signal: AbortSignal,
) =>
	pRetry(
		async () => {
			const response = await fetch(url, { headers, signal });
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

// Plays a song from a whole second. Navidrome sends an mp3 at or below MAX_BIT_RATE as the
// file itself, which honours a byte Range and ignores timeOffset; a transcode does the
// reverse. One request carries both, and each server answer applies the one it reads.
export const openSongStream = (audio: Audio, song: Child, seconds: number) =>
	audio.playStreamSource(
		{
			async connect({ signal }) {
				const url = await api.streamURL({
					id: song.id,
					format: STREAM_FORMAT,
					maxBitRate: MAX_BIT_RATE,
					timeOffset: seconds > 0 ? seconds : undefined,
				});
				const headers: Record<string, string> =
					seconds > 0 ? { Range: `bytes=${byteOffset(song, seconds)}-` } : {};
				return {
					body: await fetchAudio(url, headers, signal),
					info: undefined,
				};
			},
		},
		// The player restarts a broken stream from where it was; a reconnect here would
		// restart it from the requested second.
		{ format: STREAM_FORMAT, reconnect: { maxRetries: 0 } },
	);
