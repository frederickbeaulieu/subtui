import type { AlbumID3 } from "subsonic-api";

import { List } from "@/components/List.tsx";

type Props = {
	albums: AlbumID3[];
	focused?: boolean;
};

export const AlbumList = (props: Props) => (
	<List
		focused={props.focused}
		options={props.albums.map((album) => ({
			name: album.name,
			description: album.artist ?? album.year?.toString() ?? "",
		}))}
	/>
);
