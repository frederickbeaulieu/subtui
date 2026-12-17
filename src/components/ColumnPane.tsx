import { useKeyboard } from "@opentui/solid";
import {
	type Accessor,
	createEffect,
	createResource,
	createSignal,
	type JSX,
	Show,
	untrack,
} from "solid-js";
import type { AlbumID3, Child } from "subsonic-api";

import { List } from "@/components/List.tsx";
import { Panel } from "@/components/Panel.tsx";
import { ResourceView } from "@/components/ResourceView.tsx";
import { SongList } from "@/components/SongList.tsx";
import { translate } from "@/i18n/i18n.ts";
import { CONFIRM_KEY, LEFT_KEYS, RIGHT_KEYS } from "@/lib/keys.ts";
import { components, registerBack } from "@/state/navigation.ts";
import { getAlbumSongs } from "@/subsonic/api.ts";
import { theme } from "@/themes/themes.ts";

const TITLE_SEPARATOR = " › ";

// Share of the pane's width for each column, as in yazi: entry names are short, titles are long.
const COLUMN_GROW = { entries: 2, albums: 3, songs: 3 };

const ENTRIES_COLUMN = 0;
const ALBUMS_COLUMN = 1;
const SONGS_COLUMN = 2;

const pane = components.pane;

const albumOption = (album: AlbumID3) => ({
	name: album.name,
	description: album.artist ?? album.year?.toString() ?? "",
});

type ColumnState = {
	column: Accessor<number>;
	setColumn: (column: number) => void;
	entryCursor: Accessor<number>;
	setEntryCursor: (index: number) => void;
	albumCursor: Accessor<number>;
	setAlbumCursor: (index: number) => void;
};

type Props<E> = {
	title: string;
	state: ColumnState;
	loadEntries: () => Promise<E[]>;
	describe: (entry: E) => { name: string; description: string };
	loadAlbums: (entry: E) => Promise<AlbumID3[]>;
	// For entries whose description only repeats their name.
	hideEntryDescriptions?: boolean;
	// Shown above the columns.
	header?: JSX.Element;
	// When given, the second column lists the entry's songs and there is no third column.
	loadEntrySongs?: (entry: E) => Promise<Child[]>;
};

// Created at module level by each section, so the active column and the cursors outlive the
// pane, which Browser remounts whenever the sidebar changes section.
export const createColumnState = (): ColumnState => {
	const [column, setColumn] = createSignal(ENTRIES_COLUMN);
	const [entryCursor, setEntryCursor] = createSignal(0);
	const [albumCursor, setAlbumCursor] = createSignal(0);
	return {
		column,
		setColumn,
		entryCursor,
		setEntryCursor,
		albumCursor,
		setAlbumCursor,
	};
};

const SEPARATOR_MARGIN = 1;

const Column = (props: { grow: number; children: JSX.Element }) => (
	<box flexDirection="column" flexGrow={props.grow} flexBasis={0}>
		{props.children}
	</box>
);

// A vertical line between two columns: a box with only its left border, one cell wide.
const Separator = () => (
	<box
		width={1}
		marginX={SEPARATOR_MARGIN}
		border={["left"]}
		borderColor={theme.border}
	/>
);

export const ColumnPane = <E,>(props: Props<E>) => {
	const state = props.state;

	const [entries] = createResource(props.loadEntries);
	const entry = () =>
		entries.state === "ready" ? entries()[state.entryCursor()] : undefined;

	const [albums] = createResource(
		() => (props.loadEntrySongs ? undefined : entry()),
		(current) => props.loadAlbums(current),
	);
	const album = () =>
		albums.state === "ready" ? albums()[state.albumCursor()] : undefined;

	const [albumSongs] = createResource(
		() => album()?.id,
		(id) => getAlbumSongs(id),
	);

	const [entrySongs] = createResource(
		() => {
			const load = props.loadEntrySongs;
			const current = entry();
			return load && current !== undefined ? { load, current } : undefined;
		},
		({ load, current }) => load(current),
	);

	const lastColumn = () =>
		props.loadEntrySongs ? ALBUMS_COLUMN : SONGS_COLUMN;
	const column = () => Math.min(state.column(), lastColumn());
	const isActive = (index: number) => pane.isFocused() && column() === index;

	const hasColumn = (index: number) =>
		index === ENTRIES_COLUMN ||
		(index === ALBUMS_COLUMN && entry() !== undefined) ||
		(index === SONGS_COLUMN && album() !== undefined);

	const moveColumn = (delta: number) => {
		const next = column() + delta;
		if (next < ENTRIES_COLUMN || next > lastColumn() || !hasColumn(next)) {
			return;
		}
		state.setColumn(next);
	};

	useKeyboard((key) => {
		if (!pane.isFocused()) return;
		if (key.ctrl || key.meta || key.shift || key.option) return;
		const delta =
			RIGHT_KEYS.includes(key.name) || key.name === CONFIRM_KEY
				? 1
				: LEFT_KEYS.includes(key.name)
					? -1
					: 0;
		if (delta === 0) return;
		// The list focused by the move would otherwise receive the same key.
		key.preventDefault();
		moveColumn(delta);
	});

	createEffect(() => {
		if (column() === ENTRIES_COLUMN) return;
		registerBack(() => moveColumn(-1));
	});

	const title = () => {
		const current = entry();
		const parts = [props.title];
		if (column() >= ALBUMS_COLUMN && current !== undefined) {
			parts.push(props.describe(current).name);
		}
		const currentAlbum = album();
		if (column() >= SONGS_COLUMN && currentAlbum !== undefined) {
			parts.push(currentAlbum.name);
		}
		return parts.join(TITLE_SEPARATOR);
	};

	return (
		<Panel title={title()} focused={pane.isFocused()} flexGrow={1}>
			{props.header}
			<box flexDirection="row" flexGrow={1}>
				<Column grow={COLUMN_GROW.entries}>
					<ResourceView items={entries} emptyMessage={translate("app.empty")}>
						{(items) => (
							<List
								focused={isActive(ENTRIES_COLUMN)}
								showDescription={!props.hideEntryDescriptions}
								options={items().map(props.describe)}
								selectedIndex={untrack(state.entryCursor)}
								onChange={(index) => {
									state.setEntryCursor(index);
									state.setAlbumCursor(0);
								}}
							/>
						)}
					</ResourceView>
				</Column>
				<Separator />
				<Column grow={COLUMN_GROW.albums}>
					<Show when={entry()} keyed>
						{(_entry: E) => (
							<Show
								when={props.loadEntrySongs}
								fallback={
									<ResourceView
										items={albums}
										emptyMessage={translate("app.empty")}
									>
										{(items) => (
											<List
												focused={isActive(ALBUMS_COLUMN)}
												options={items().map(albumOption)}
												selectedIndex={untrack(state.albumCursor)}
												onChange={state.setAlbumCursor}
											/>
										)}
									</ResourceView>
								}
							>
								<ResourceView
									items={entrySongs}
									emptyMessage={translate("app.empty")}
								>
									{(items) => (
										<SongList
											songs={items()}
											focused={isActive(ALBUMS_COLUMN)}
										/>
									)}
								</ResourceView>
							</Show>
						)}
					</Show>
				</Column>
				<Show when={!props.loadEntrySongs}>
					<Separator />
					<Column grow={COLUMN_GROW.songs}>
						<Show when={album()} keyed>
							{(_album: AlbumID3) => (
								<ResourceView
									items={albumSongs}
									emptyMessage={translate("app.empty")}
								>
									{(items) => (
										<SongList
											songs={items()}
											focused={isActive(SONGS_COLUMN)}
										/>
									)}
								</ResourceView>
							)}
						</Show>
					</Column>
				</Show>
			</box>
		</Panel>
	);
};
