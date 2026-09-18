import { useKeyboard, useTerminalDimensions } from "@opentui/solid";
import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import type { AlbumID3 } from "subsonic-api";

import {
	ALBUM_CELL_HEIGHT,
	ALBUM_CELL_WIDTH,
	Album,
} from "@/components/Album.tsx";
import { GAP_WIDTH, PANE_CHROME, SIDEBAR_WIDTH } from "@/components/TabBar.tsx";
import { translate } from "@/i18n/i18n.ts";
import { theme } from "@/themes/themes.ts";

const CELL_GAP = 1;

type Props = {
	albums: AlbumID3[];
	focused?: boolean;
	active?: boolean;
	onSeeMore?: () => void;
};

export const AlbumGallery = (props: Props) => {
	const dimensions = useTerminalDimensions();
	const [selected, setSelected] = createSignal(0);

	createEffect(() => {
		if (props.active) setSelected(0);
	});

	const total = () => props.albums.length + (props.onSeeMore ? 1 : 0);

	const visibleCount = () =>
		Math.max(
			1,
			Math.floor(
				(dimensions().width - SIDEBAR_WIDTH - GAP_WIDTH - PANE_CHROME) /
					(ALBUM_CELL_WIDTH + CELL_GAP),
			),
		);

	const move = (delta: number) => {
		const next = selected() + delta;
		if (next >= 0 && next < total()) setSelected(next);
	};

	const isSeeMore = () => selected() === props.albums.length;

	const selectionVisible = () => props.active ?? true;

	useKeyboard((key) => {
		if (!props.focused) return;
		if (key.ctrl || key.meta || key.shift || key.option) return;
		if (key.name === "left" || key.name === "h") move(-1);
		if (key.name === "right" || key.name === "l") move(1);
		if (key.name === "return" && isSeeMore()) props.onSeeMore?.();
	});

	const offset = createMemo(() =>
		Math.max(
			0,
			Math.min(selected() - visibleCount() + 1, total() - visibleCount()),
		),
	);

	const end = () => Math.min(offset() + visibleCount(), props.albums.length);

	return (
		<box flexDirection="row" gap={CELL_GAP} width="100%" flexGrow={1}>
			<For each={props.albums.slice(offset(), end())}>
				{(album, index) => (
					<Album
						album={album}
						selected={selectionVisible() && offset() + index() === selected()}
						onSelect={() => setSelected(offset() + index())}
					/>
				)}
			</For>
			<Show
				when={
					props.onSeeMore && offset() + visibleCount() > props.albums.length
				}
			>
				<box
					flexDirection="column"
					width={ALBUM_CELL_WIDTH}
					height={ALBUM_CELL_HEIGHT}
					flexShrink={0}
					justifyContent="center"
					backgroundColor={
						isSeeMore() && selectionVisible() ? theme.selectionBg : theme.bg
					}
					onMouseUp={() => props.onSeeMore?.()}
				>
					<text
						fg={
							isSeeMore() && selectionVisible()
								? theme.selectionFg
								: theme.muted
						}
						marginLeft={1}
					>
						{translate("app.seeMore")}
					</text>
				</box>
			</Show>
		</box>
	);
};
