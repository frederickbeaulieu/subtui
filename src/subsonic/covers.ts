import { LRUCache } from "lru-cache";
import PQueue from "p-queue";
import { tagsOf } from "@/lib/tags.ts";
import { api } from "@/subsonic/api.ts";

// Pixels asked of the server. A thumbnail spans 4×2 cells, about 40 pixels square; a tile of
// the album grid 14×7, about 140; the preview is downloaded only for the highlighted item.
const COVER_SIZES = { thumbnail: 48, tile: 160, preview: 600 } as const;

export const COVER_KIND = tagsOf(COVER_SIZES);

export type CoverKind = keyof typeof COVER_SIZES;

// A few screens of thumbnails plus their previews.
const COVER_CACHE_SIZE = 500;

// Each kind has its own queue, so the preview never waits behind a screenful of thumbnails.
// Several thumbnails and tiles download at once.
const queues: Record<CoverKind, PQueue> = {
	thumbnail: new PQueue({ concurrency: 6 }),
	tile: new PQueue({ concurrency: 4 }),
	preview: new PQueue({ concurrency: 2 }),
};

// The server resizes one image at a time, more or less: while the highlighted item's preview
// waits, no new thumbnail or tile is started ahead of it. Those already running finish.
const BACKGROUND_QUEUES = [queues.thumbnail, queues.tile];
queues.preview.addEventListener("add", () => {
	for (const queue of BACKGROUND_QUEUES) queue.pause();
});
queues.preview.addEventListener("next", () => {
	if (queues.preview.size === 0 && queues.preview.pending === 0) {
		for (const queue of BACKGROUND_QUEUES) queue.start();
	}
});

type Download = {
	promise: Promise<Uint8Array>;
	controller: AbortController;
	wanted: number;
};

// Bytes, not the Response: a Response body reads only once, and one cover feeds several images.
const cache = new LRUCache<string, Uint8Array>({ max: COVER_CACHE_SIZE });
const downloads = new Map<string, Download>();

const keyOf = (id: string, kind: CoverKind) => `${id}@${kind}`;

// Fetched here rather than with getCoverArt, which takes no signal: a download let go of while
// running then stops, instead of holding the server after its slot was given away.
const download = async (id: string, kind: CoverKind, signal?: AbortSignal) => {
	const url = await api.getCoverArtURL({ id, size: COVER_SIZES[kind] });
	const response = await fetch(url, { signal });
	if (!response.ok) {
		throw new Error(`cover ${id}: HTTP ${response.status}`);
	}
	return new Uint8Array(await response.arrayBuffer());
};

const startDownload = (id: string, kind: CoverKind, priority: number) => {
	const key = keyOf(id, kind);
	const controller = new AbortController();
	const promise = queues[kind]
		.add(
			async ({ signal }) => {
				const bytes = await download(id, kind, signal);
				cache.set(key, bytes);
				return bytes;
			},
			{ priority, signal: controller.signal },
		)
		.finally(() => {
			if (downloads.get(key) === entry) downloads.delete(key);
		});
	// Every holder may have let go: a dropped download must not crash the app.
	promise.catch(() => undefined);
	const entry: Download = { promise, controller, wanted: 0 };
	downloads.set(key, entry);
	return entry;
};

export const cachedCover = (id: string, kind: CoverKind) =>
	cache.get(keyOf(id, kind));

// Asks for a cover until release(). Holders of the same cover share one download, and one
// nobody holds any more leaves the queue, so covers scrolled past never delay those in view.
// A higher priority starts first.
export const requestCover = (id: string, kind: CoverKind, priority = 0) => {
	const cached = cachedCover(id, kind);
	if (cached) {
		return { promise: Promise.resolve(cached), release: () => undefined };
	}
	const entry =
		downloads.get(keyOf(id, kind)) ?? startDownload(id, kind, priority);
	entry.wanted++;
	let released = false;
	return {
		promise: entry.promise,
		release: () => {
			if (released) return;
			released = true;
			entry.wanted--;
			if (entry.wanted === 0) {
				downloads.delete(keyOf(id, kind));
				entry.controller.abort();
			}
		},
	};
};
