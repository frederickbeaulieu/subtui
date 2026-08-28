import { createSignal, For, onMount } from "solid-js";
import type { Child } from "subsonic-api";

import { api } from "@/subsonic/api.ts";

export const App = () => {
	const [songs, setSongs] = createSignal<Child[]>([]);
	const [error, setError] = createSignal<string | null>(null);

	onMount(async () => {
		try {
			const { randomSongs } = await api.getRandomSongs();
			setSongs(randomSongs.song ?? []);
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		}
	});

	return (
		<box border padding={1} title="Random Songs">
			{error() ? (
				<text fg="red">{error()}</text>
			) : songs().length === 0 ? (
				<text fg="#888">Loading…</text>
			) : (
				<For each={songs()}>
					{(song) => (
						<text>
							{song.artist ?? "Unknown"} — {song.title}
						</text>
					)}
				</For>
			)}
		</box>
	);
};
