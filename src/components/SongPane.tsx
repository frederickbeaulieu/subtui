import { createEffect, createSignal } from "solid-js";
import type { Child } from "subsonic-api";

import { SongList } from "@/components/SongList.tsx";
import { focus, setSongsTab, songsTab } from "@/state/navigation.ts";
import { SONG_TABS, songTab } from "@/subsonic/song.ts";

let tabsRef: { setSelectedIndex: (index: number) => void } | undefined;

export const SongPane = () => {
	const [songs, setSongs] = createSignal<Child[]>([]);
	const [error, setError] = createSignal<string | null>(null);

	const load = async () => {
		setError(null);
		try {
			setSongs(await songTab(songsTab()).getSongs());
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		}
	};

	createEffect(() => {
		songsTab();
		void load();
	});

	createEffect(() => {
		const index = SONG_TABS.indexOf(songsTab());
		tabsRef?.setSelectedIndex(index);
	});

	return (
		<box border padding={1} title="Songs" flexGrow={1}>
			<tab_select
				ref={(el) => {
					tabsRef = el;
				}}
				width={36}
				tabWidth={12}
				showDescription={false}
				showUnderline={false}
				options={SONG_TABS.map((key) => ({
					tab: key,
					name: songTab(key).getName(),
					description: songTab(key).getDescription(),
				}))}
				onChange={(index) => setSongsTab(SONG_TABS[index] ?? "random")}
			/>
			{error() ? (
				<text fg="red">{error()}</text>
			) : songs().length === 0 ? (
				<text fg="#888">Loading…</text>
			) : (
				<SongList songs={songs()} focused={focus() === "pane"} />
			)}
		</box>
	);
};
