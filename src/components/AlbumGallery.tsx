import { useKeyboard, useTerminalDimensions } from "@opentui/solid";
import { createMemo, createSignal, For } from "solid-js";
import type { AlbumID3 } from "subsonic-api";

import { ALBUM_CELL_WIDTH, Album } from "@/components/Album.tsx";
import { GAP_WIDTH, PANE_CHROME, SIDEBAR_WIDTH } from "@/components/TabBar.tsx";

const CELL_GAP = 1;

type Props = {
	albums: AlbumID3[];
	focused?: boolean;
};

export const AlbumGallery = (props: Props) => {
	const dimensions = useTerminalDimensions();
	const [selected, setSelected] = createSignal(0);

	const visibleCount = () =>
		Math.max(
			1,
			Math.floor(
				(dimensions().width - SIDEBAR_WIDTH - GAP_WIDTH - PANE_CHROME) /
					(ALBUM_CELL_WIDTH + CELL_GAP),
			),
		);

	const cycle = (delta: number) => {
		const count = props.albums.length;
		if (count === 0) return;
		setSelected((selected() + delta + count) % count);
	};

	useKeyboard((key) => {
		if (!props.focused) return;
		if (key.name === "left" || key.name === "h") cycle(-1);
		if (key.name === "right" || key.name === "l") cycle(1);
	});

	const offset = createMemo(() =>
		Math.max(
			0,
			Math.min(
				selected() - visibleCount() + 1,
				props.albums.length - visibleCount(),
			),
		),
	);

	return (
		<box flexDirection="row" gap={CELL_GAP} width="100%" flexGrow={1}>
			<For each={props.albums.slice(offset(), offset() + visibleCount())}>
				{(album, index) => (
					<Album
						album={album}
						selected={offset() + index() === selected()}
						onSelect={() => setSelected(offset() + index())}
					/>
				)}
			</For>
		</box>
	);
};
