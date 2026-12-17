import { useKeyboard, useTerminalDimensions } from "@opentui/solid";
import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import type { AlbumID3 } from "subsonic-api";

import {
	ALBUM_CELL_HEIGHT,
	ALBUM_CELL_WIDTH,
	Album,
} from "@/components/Album.tsx";
import { translate } from "@/i18n/i18n.ts";
import { CONFIRM_KEY, LEFT_KEYS, RIGHT_KEYS } from "@/lib/keys.ts";
import { paneContentWidth } from "@/lib/layout.ts";
import { theme } from "@/themes/themes.ts";

const CELL_GAP = 1;

type Props = {
	albums: AlbumID3[];
	focused?: boolean;
	active?: boolean;
	onSeeMore?: () => void;
	onOpen?: (album: AlbumID3) => void;
};

export const AlbumGallery = (props: Props) => {
	const dimensions = useTerminalDimensions();
	const [selected, setSelected] = createSignal(0);

	const total = () => props.albums.length + (props.onSeeMore ? 1 : 0);

	const visibleCount = () =>
		Math.max(
			1,
			Math.floor(
				paneContentWidth(dimensions().width) / (ALBUM_CELL_WIDTH + CELL_GAP),
			),
		);

	const isSeeMore = () => selected() === props.albums.length;

	const selectionVisible = () => props.active ?? true;

	const offset = createMemo(() =>
		Math.max(
			0,
			Math.min(selected() - visibleCount() + 1, total() - visibleCount()),
		),
	);

	const end = () => Math.min(offset() + visibleCount(), props.albums.length);

	const move = (delta: number) => {
		const next = selected() + delta;
		if (next >= 0 && next < total()) setSelected(next);
	};

	createEffect(() => {
		if (props.active) setSelected(0);
	});

	useKeyboard((key) => {
		if (!props.focused) return;
		if (key.ctrl || key.meta || key.shift || key.option) return;
		if (LEFT_KEYS.includes(key.name)) move(-1);
		if (RIGHT_KEYS.includes(key.name)) move(1);
		if (key.name !== CONFIRM_KEY) return;
		if (isSeeMore()) {
			props.onSeeMore?.();
			return;
		}
		const album = props.albums[selected()];
		if (album !== undefined) props.onOpen?.(album);
	});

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
