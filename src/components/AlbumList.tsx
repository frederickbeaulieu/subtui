import { createEffect, createSignal, Show, untrack } from "solid-js";
import type { AlbumID3 } from "subsonic-api";

import { AlbumSongs } from "@/components/AlbumSongs.tsx";
import { List } from "@/components/List.tsx";
import { registerBack } from "@/state/navigation.ts";

type Props = {
	albums: AlbumID3[];
	focused?: boolean;
};

export const albumOption = (album: AlbumID3) => ({
	name: album.name,
	description: album.artist ?? album.year?.toString() ?? "",
});

export const AlbumList = (props: Props) => {
	const [opened, setOpened] = createSignal<AlbumID3>();
	const [cursor, setCursor] = createSignal(0);

	createEffect(() => {
		if (opened() === undefined) return;
		registerBack(() => setOpened(undefined));
	});

	return (
		<Show
			when={opened()}
			keyed
			fallback={
				<List
					focused={props.focused}
					options={props.albums.map(albumOption)}
					selectedIndex={untrack(cursor)}
					onChange={setCursor}
					onSelect={(index) => {
						const album = props.albums[index];
						if (album !== undefined) setOpened(album);
					}}
				/>
			}
		>
			{(album: AlbumID3) => <AlbumSongs album={album} />}
		</Show>
	);
};
