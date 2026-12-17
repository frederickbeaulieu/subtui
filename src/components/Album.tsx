import { type Accessor, Show } from "solid-js";
import type { AlbumID3 } from "subsonic-api";

import { Cover } from "@/components/Cover.tsx";
import { showArtwork } from "@/state/settings.ts";
import { theme } from "@/themes/themes.ts";

const ALBUM_CELL_WIDTH = 20;
const COVER_HEIGHT = 10;
const LABEL_WIDTH = 18;
const ELLIPSIS = "…";

const ALBUM_CELL_HEIGHT = COVER_HEIGHT + 2;

const truncate = (value: string, max: number) =>
	value.length <= max ? value : `${value.slice(0, max - 1)}${ELLIPSIS}`;

type Props = {
	album: AlbumID3;
	selected?: boolean;
	onSelect?: () => void;
};

export const Album = (props: Props) => (
	<box
		flexDirection="column"
		width={ALBUM_CELL_WIDTH}
		flexShrink={0}
		backgroundColor={props.selected ? theme.selectionBg : theme.bg}
		onMouseUp={() => props.onSelect?.()}
	>
		<Show when={showArtwork() && props.album.coverArt}>
			{(id: Accessor<string>) => <Cover id={id()} height={COVER_HEIGHT} />}
		</Show>
		<text fg={props.selected ? theme.selectionFg : theme.fg}>
			{truncate(props.album.name, LABEL_WIDTH)}
		</text>
		<text fg={theme.muted}>
			{truncate(props.album.artist ?? "", LABEL_WIDTH)}
		</text>
	</box>
);

export { ALBUM_CELL_HEIGHT, ALBUM_CELL_WIDTH };
