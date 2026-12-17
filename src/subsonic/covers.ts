import { LRUCache } from "lru-cache";
import pLimit from "p-limit";

import { api } from "@/subsonic/api.ts";

// A few screens of thumbnails plus their previews.
const COVER_CACHE_SIZE = 500;
// A screenful of thumbnails is asked for at once; more requests in parallel only queue on the server.
const COVER_CONCURRENCY = 6;

type CoverRequest = { id: string; size: number };

const limit = pLimit(COVER_CONCURRENCY);

// Bytes, not the Response: a Response body reads only once, and one cover feeds several images
// (an album's thumbnail and its preview, every song of the album).
const covers = new LRUCache<string, Uint8Array, CoverRequest>({
	max: COVER_CACHE_SIZE,
	fetchMethod: (_key, _stale, { context }) =>
		limit(async () => {
			const response = await api.getCoverArt(context);
			if (!response.ok) {
				throw new Error(`cover ${context.id}: HTTP ${response.status}`);
			}
			return new Uint8Array(await response.arrayBuffer());
		}),
});

// Concurrent asks for the same cover share one request.
export const loadCover = (request: CoverRequest) =>
	covers.fetch(`${request.id}@${request.size}`, { context: request });
