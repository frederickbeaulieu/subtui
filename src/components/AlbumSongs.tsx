import { createResource } from "solid-js";
import type { AlbumID3 } from "subsonic-api";

import { ResourceView } from "@/components/ResourceView.tsx";
import { SongList } from "@/components/SongList.tsx";
import { translate } from "@/i18n/i18n.ts";
import { components } from "@/state/navigation.ts";
import { api } from "@/subsonic/api.ts";
import { theme } from "@/themes/themes.ts";

const HEADER_SEPARATOR = " · ";

const pane = components.pane;

const loadAlbumSongs = async (id: string) =>
	(await api.getAlbum({ id })).album.song ?? [];

export const AlbumSongs = (props: { album: AlbumID3 }) => {
	const [songs] = createResource(() => props.album.id, loadAlbumSongs);

	const header = () =>
		[props.album.name, props.album.artist, props.album.year]
			.filter((part) => part !== undefined && part !== "")
			.join(HEADER_SEPARATOR);

	return (
		<box flexDirection="column" flexGrow={1}>
			<text fg={theme.highlight}>{header()}</text>
			<ResourceView items={songs} emptyMessage={translate("app.empty")}>
				{(items) => <SongList songs={items()} focused={pane.isFocused()} />}
			</ResourceView>
		</box>
	);
};
