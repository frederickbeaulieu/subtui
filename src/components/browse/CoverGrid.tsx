import { chunk } from "es-toolkit";
import { type Accessor, createEffect, createMemo, For, Show } from "solid-js";
import type { AlbumID3 } from "subsonic-api";

import { Cover } from "@/components/common/Cover.tsx";
import { translate } from "@/i18n/i18n.ts";
import { scrollWindow, TILE, tilesPerRow } from "@/lib/layout.ts";
import { createMeasure } from "@/lib/measure.ts";
import { fit } from "@/lib/text.ts";
import { current } from "@/state/player.ts";
import { showArtwork } from "@/state/settings.ts";
import { COVER_KIND } from "@/subsonic/covers.ts";
import { theme } from "@/themes/themes.ts";

const PLAYING_PREFIX = "▶ ";
// The line under the grid that says which row the cursor is on.
const FOOTER_ROWS = 1;
const TILE_GAP = TILE.pitchX - TILE.width;
// Tiles further down download their cover later.
const ROW_PRIORITY_STEP = 1;

type Props = {
	albums: AlbumID3[];
	cursor: number;
	isFocused: boolean;
	describe: (album: AlbumID3) => string;
	// Told how many tiles a row holds, so j and k can move a row.
	onRowLength: (length: number) => void;
};

const Tile = (props: {
	album: AlbumID3;
	isCursor: boolean;
	isFocused: boolean;
	description: string;
	priority: number;
}) => {
	const isPlaying = () => current()?.albumId === props.album.id;
	const borderColor = () => {
		if (!props.isCursor) return theme.bg;
		return props.isFocused ? theme.focus : theme.border;
	};
	const nameColor = () => {
		if (isPlaying()) return theme.accent;
		return props.isCursor ? theme.selectionFg : theme.fg;
	};
	const name = () =>
		fit(
			`${isPlaying() ? PLAYING_PREFIX : ""}${props.album.name}`,
			TILE.coverWidth,
		);

	return (
		<box
			width={TILE.width}
			height={TILE.height}
			flexShrink={0}
			border
			borderStyle={props.isCursor && props.isFocused ? "heavy" : "rounded"}
			borderColor={borderColor()}
			flexDirection="column"
		>
			<Show
				when={showArtwork() && props.album.coverArt}
				fallback={
					<box
						width={TILE.coverWidth}
						height={TILE.coverHeight}
						backgroundColor={theme.surface}
					/>
				}
			>
				{(id: Accessor<string>) => (
					<Cover
						id={id()}
						kind={COVER_KIND.tile}
						placeholder={COVER_KIND.thumbnail}
						width={TILE.coverWidth}
						height={TILE.coverHeight}
						priority={props.priority}
					/>
				)}
			</Show>
			<text wrapMode="none" fg={nameColor()}>
				{props.isCursor ? <b>{name()}</b> : name()}
			</text>
			<text wrapMode="none" fg={theme.muted}>
				{fit(props.description, TILE.coverWidth)}
			</text>
		</box>
	);
};

// Albums as covers in rows, as many rows as fit, scrolled so the cursor shows.
export const CoverGrid = (props: Props) => {
	const [size, onSizeChange] = createMeasure();

	const perRow = () => tilesPerRow(size().width);
	const rows = createMemo(() => chunk(props.albums, perRow()));
	const visibleRows = () =>
		Math.max(Math.floor((size().height - FOOTER_ROWS) / TILE.height), 1);
	const cursorRow = () => Math.floor(props.cursor / perRow());
	const start = createMemo(
		(previous: number) =>
			scrollWindow(previous, cursorRow(), visibleRows(), rows().length),
		0,
	);
	const shown = () => rows().slice(start(), start() + visibleRows());

	createEffect(() => props.onRowLength(perRow()));

	return (
		<box flexDirection="column" flexGrow={1} onSizeChange={onSizeChange}>
			<Show
				when={props.albums.length > 0}
				fallback={<text fg={theme.muted}>{translate("search.noMatch")}</text>}
			>
				<For each={shown()}>
					{(row, rowIndex) => (
						<box flexDirection="row" gap={TILE_GAP} flexShrink={0}>
							<For each={row}>
								{(album, column) => {
									const position = () =>
										(start() + rowIndex()) * perRow() + column();
									return (
										<Tile
											album={album}
											isCursor={position() === props.cursor}
											isFocused={props.isFocused}
											description={props.describe(album)}
											priority={-rowIndex() * ROW_PRIORITY_STEP}
										/>
									);
								}}
							</For>
						</box>
					)}
				</For>
				<box flexGrow={1} />
				<Show when={rows().length > visibleRows()}>
					<text fg={theme.muted} alignSelf="flex-end" flexShrink={0}>
						{translate("grid.row", {
							row: cursorRow() + 1,
							total: rows().length,
						})}
					</text>
				</Show>
			</Show>
		</box>
	);
};
