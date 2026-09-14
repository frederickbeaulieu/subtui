import { createEffect, createSignal } from "solid-js";
import type { AlbumID3 } from "subsonic-api";

import { api } from "@/subsonic/api.ts";
import { theme } from "@/themes/themes.ts";

const CELL_WIDTH = 20;
const COVER_HEIGHT = 10;
const LABEL_WIDTH = 18;
const COVER_ART_SIZE = 300;
const ELLIPSIS = "…";

const ALBUM_CELL_HEIGHT = COVER_HEIGHT + 2;

const truncate = (value: string, max: number) =>
	value.length <= max ? value : `${value.slice(0, max - 1)}${ELLIPSIS}`;

const Cover = (props: { album: AlbumID3 }) => {
	const [source, setSource] = createSignal<Response>();

	createEffect(() => {
		const id = props.album.coverArt;
		if (!id) return;
		api
			.getCoverArt({ id, size: COVER_ART_SIZE })
			.then(setSource)
			.catch(() => undefined);
	});

	return (
		<box height={COVER_HEIGHT} backgroundColor={theme.element}>
			<image source={source()} fit="cover" width="100%" height="100%" />
		</box>
	);
};

type Props = {
	album: AlbumID3;
	selected?: boolean;
	onSelect?: () => void;
};

export const Album = (props: Props) => (
	<box
		flexDirection="column"
		width={CELL_WIDTH}
		flexShrink={0}
		backgroundColor={props.selected ? theme.selectionBg : theme.bg}
		onMouseUp={() => props.onSelect?.()}
	>
		<Cover album={props.album} />
		<text fg={props.selected ? theme.selectionFg : theme.fg}>
			{truncate(props.album.name, LABEL_WIDTH)}
		</text>
		<text fg={theme.muted}>
			{truncate(props.album.artist ?? "", LABEL_WIDTH)}
		</text>
	</box>
);

export { ALBUM_CELL_HEIGHT, CELL_WIDTH as ALBUM_CELL_WIDTH };
