import type { Child } from "subsonic-api";

import { List } from "@/components/List.tsx";
import { translate } from "@/i18n/i18n.ts";

type Props = {
	songs: Child[];
	focused?: boolean;
};

export const songOption = (song: Child) => ({
	name: song.title,
	description: song.artist ?? translate("songs.unknownArtist"),
});

export const SongList = (props: Props) => (
	<List focused={props.focused} options={props.songs.map(songOption)} />
);
