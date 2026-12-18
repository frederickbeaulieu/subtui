import { useKeyboard } from "@opentui/solid";
import {
	type Accessor,
	createEffect,
	createResource,
	createSignal,
	Match,
	on,
	onCleanup,
	type Resource,
	Show,
	Switch,
	untrack,
} from "solid-js";
import type { AlbumID3, Child } from "subsonic-api";

import { AlbumPanel } from "@/components/browse/AlbumPanel.tsx";
import { CoverGrid } from "@/components/browse/CoverGrid.tsx";
import { EntryList } from "@/components/browse/EntryList.tsx";
import { SongPanel } from "@/components/browse/SongPanel.tsx";
import { TabLine } from "@/components/browse/TabLine.tsx";
import { Divider } from "@/components/common/Divider.tsx";
import { ResourceView } from "@/components/common/ResourceView.tsx";
import { SongTable } from "@/components/common/SongTable.tsx";
import { translate } from "@/i18n/i18n.ts";
import { INPUT_KEYS, isBound } from "@/lib/keys.ts";
import {
	ENTRY_LIST_MIN_MAIN_WIDTH,
	ENTRY_LIST_SPAN,
	ENTRY_LIST_WIDTH,
	PANEL_MIN_MAIN_WIDTH,
	PANEL_SPAN,
	PANEL_WIDTH,
} from "@/lib/layout.ts";
import { createMeasure } from "@/lib/measure.ts";
import {
	clearFilter,
	createFilteredView,
	filterText,
	setFilterText,
} from "@/state/filter.ts";
import { consume, moveBy, registerKeys } from "@/state/keymap.ts";
import {
	browseStateOf,
	COLUMN_REGISTRY,
	type Entry,
	GENRE_CONTENT_REGISTRY,
	GENRE_CONTENTS,
	genreContent,
	LIBRARY,
	setGenreContent,
	showsSongs,
} from "@/state/library.ts";
import { isPaneFocused, mode, setMode } from "@/state/navigation.ts";
import { enqueue, play } from "@/state/player.ts";
import { SECTION_REGISTRY, type Section } from "@/state/sections.ts";
import { getAlbumSongs } from "@/subsonic/api.ts";
import { theme } from "@/themes/themes.ts";

const FILTER_PROMPT = "/";
// The panel, with its divider.

const readyItems = <T,>(resource: Resource<T[]>) =>
	resource.state === "ready" ? resource() : [];

// Every song of an entry: its own, or those of each of its albums.
const songsOfEntry = async (entry: Entry) => {
	if (showsSongs(entry)) return (await entry.loadSongs?.()) ?? [];
	const albums = (await entry.loadAlbums?.()) ?? [];
	return (
		await Promise.all(albums.map((album) => getAlbumSongs(album.id)))
	).flat();
};

// / then what was typed, above the list it narrows: enter keeps it, esc clears it.
const FilterLine = () => {
	const isTyping = () => mode() === "filter";

	useKeyboard((key) => {
		if (!isTyping()) return;
		if (isBound(INPUT_KEYS.close, key)) {
			clearFilter();
			setMode("normal");
		} else if (isBound(INPUT_KEYS.next, key)) moveBy(1);
		else if (isBound(INPUT_KEYS.previous, key)) moveBy(-1);
		else return;
		consume(key);
	});

	return (
		<box flexDirection="row" height={1} gap={1} flexGrow={1}>
			<text fg={theme.info} flexShrink={0}>
				<b>{FILTER_PROMPT}</b>
			</text>
			<input
				focused={isTyping()}
				value={untrack(filterText)}
				flexGrow={1}
				backgroundColor={theme.bg}
				focusedBackgroundColor={theme.bg}
				textColor={theme.fg}
				focusedTextColor={theme.fg}
				onInput={setFilterText}
				onSubmit={() => setMode("normal")}
			/>
		</box>
	);
};

// A section of the library: its tabs or its list of entries, the albums as covers or the
// songs as a table, and a panel on what is highlighted.
export const Browse = (props: { section: Section }) => {
	const library = untrack(() => LIBRARY[props.section]);
	if (library === undefined) return null;
	const state = browseStateOf(
		untrack(() => props.section),
		library.layout,
	);
	const [size, onSizeChange] = createMeasure();
	const [rowLength, setRowLength] = createSignal(1);

	const isTabbed = library.layout === "tabs";
	const isGenres = () => props.section === "genres";
	const column = () => state.column();
	const isColumn = (target: number) => isPaneFocused() && column() === target;

	const [entries] = createResource(library.loadEntries);
	const entryView = createFilteredView({
		all: () => readyItems(entries),
		name: (entry) => entry.name,
		isFiltered: () => column() === COLUMN_REGISTRY.entries,
		cursor: state.entryCursor,
		setCursor: (index) => {
			state.setEntryCursor(index);
			state.setItemCursor(0);
			state.setTrackCursor(0);
		},
	});
	const entry = () =>
		isTabbed ? readyItems(entries)[state.entryCursor()] : entryView.selected();

	const [albums] = createResource(
		() => {
			const current = entry();
			return current === undefined || showsSongs(current) ? undefined : current;
		},
		async (current) => (await current.loadAlbums?.()) ?? [],
	);
	const [songs] = createResource(
		() => {
			const current = entry();
			return current !== undefined && showsSongs(current) ? current : undefined;
		},
		async (current) => (await current.loadSongs?.()) ?? [],
	);
	const isSongList = () => {
		const current = entry();
		return current !== undefined && showsSongs(current);
	};
	const setItemCursor = (index: number) => {
		state.setItemCursor(index);
		state.setTrackCursor(0);
	};
	const albumView = createFilteredView<AlbumID3>({
		all: () => readyItems(albums),
		name: (album) => album.name,
		isFiltered: () => column() === COLUMN_REGISTRY.items,
		cursor: state.itemCursor,
		setCursor: setItemCursor,
	});
	const songView = createFilteredView<Child>({
		all: () => readyItems(songs),
		name: (song) => song.title,
		isFiltered: () => column() === COLUMN_REGISTRY.items,
		cursor: state.itemCursor,
		setCursor: setItemCursor,
	});
	const album = () => (isSongList() ? undefined : albumView.selected());

	const [tracks] = createResource(
		() => album()?.id,
		(id) => getAlbumSongs(id),
	);
	const trackView = createFilteredView<Child>({
		all: () => readyItems(tracks),
		name: (song) => song.title,
		isFiltered: () => column() === COLUMN_REGISTRY.tracks,
		cursor: state.trackCursor,
		setCursor: state.setTrackCursor,
	});

	const hasPanel = () => size().width - PANEL_SPAN >= PANEL_MIN_MAIN_WIDTH;
	const mainWidth = () => size().width - (hasPanel() ? PANEL_SPAN : 0);
	const hasEntryList = () =>
		!isTabbed &&
		(mainWidth() >= ENTRY_LIST_MIN_MAIN_WIDTH ||
			column() === COLUMN_REGISTRY.entries);
	// Narrow, the entry list takes the whole width while it has the keys, the album's
	// songs while they have them.
	const hasItems = () =>
		mainWidth() >= ENTRY_LIST_MIN_MAIN_WIDTH ||
		column() !== COLUMN_REGISTRY.entries;
	const isPanelInPlace = () =>
		!hasPanel() && column() === COLUMN_REGISTRY.tracks && album() !== undefined;
	const lastColumn = () =>
		isSongList() ? COLUMN_REGISTRY.items : COLUMN_REGISTRY.tracks;

	const setColumn = (target: number) =>
		state.setColumn(
			Math.max(Math.min(target, lastColumn()), state.firstColumn),
		);

	const activeView = () => {
		switch (column()) {
			case COLUMN_REGISTRY.entries:
				return entryView;
			case COLUMN_REGISTRY.items:
				return isSongList() ? songView : albumView;
			default:
				return trackView;
		}
	};
	const songsOfColumn = (): Child[] | undefined => {
		if (column() === COLUMN_REGISTRY.tracks) return trackView.visible();
		if (column() === COLUMN_REGISTRY.items && isSongList()) {
			return songView.visible();
		}
		return undefined;
	};

	const activate = () => {
		switch (column()) {
			case COLUMN_REGISTRY.entries:
				setColumn(COLUMN_REGISTRY.items);
				return;
			case COLUMN_REGISTRY.items:
				if (isSongList()) play(songView.visible(), songView.position());
				else if (album() !== undefined) setColumn(COLUMN_REGISTRY.tracks);
				return;
			default:
				play(trackView.visible(), trackView.position());
		}
	};
	const addToQueue = () => {
		switch (column()) {
			case COLUMN_REGISTRY.entries: {
				const current = entryView.selected();
				if (current !== undefined) void songsOfEntry(current).then(enqueue);
				return;
			}
			case COLUMN_REGISTRY.items: {
				if (isSongList()) {
					const song = songView.selected();
					if (song !== undefined) enqueue([song]);
					return;
				}
				const current = album();
				if (current !== undefined) {
					void getAlbumSongs(current.id).then(enqueue);
				}
				return;
			}
			default: {
				const song = trackView.selected();
				if (song !== undefined) enqueue([song]);
			}
		}
	};
	const isInGrid = () => column() === COLUMN_REGISTRY.items && !isSongList();
	const left = () => {
		const position = albumView.position();
		if (!isInGrid() || (position % rowLength() === 0 && !isTabbed)) {
			setColumn(column() - 1);
			return;
		}
		albumView.select(Math.max(position - 1, 0));
	};
	const right = () => {
		if (!isInGrid()) {
			if (column() === COLUMN_REGISTRY.entries)
				setColumn(COLUMN_REGISTRY.items);
			return;
		}
		albumView.select(
			Math.min(albumView.position() + 1, albumView.visible().length - 1),
		);
	};
	const switchTab = (delta: number) => {
		if (isTabbed) {
			const count = readyItems(entries).length;
			if (count === 0) return;
			state.setEntryCursor((state.entryCursor() + delta + count) % count);
			setItemCursor(0);
			state.setColumn(COLUMN_REGISTRY.items);
			return;
		}
		if (!isGenres()) return;
		const at = GENRE_CONTENTS.indexOf(genreContent());
		const next =
			GENRE_CONTENTS[
				(at + delta + GENRE_CONTENTS.length) % GENRE_CONTENTS.length
			];
		if (next === undefined) return;
		setGenreContent(next);
		setItemCursor(0);
		setColumn(column());
	};

	registerKeys({
		isActive: isPaneFocused,
		list: {
			length: () => activeView().visible().length,
			cursor: () => activeView().position(),
			setCursor: (index) => activeView().select(index),
			rowLength: () => (isInGrid() ? rowLength() : 1),
			isSongList: () => songsOfColumn() !== undefined,
			songsBetween: (from, to) => songsOfColumn()?.slice(from, to + 1) ?? [],
		},
		activate,
		enqueue: addToQueue,
		left,
		right,
		back: () => setColumn(column() - 1),
		switchTab,
		isFilterable: () => true,
	});

	createEffect(on(column, clearFilter, { defer: true }));
	onCleanup(clearFilter);
	// The finder asked for an entry or an album: shown once its list has loaded.
	createEffect(() => {
		const wanted = state.wantedEntry();
		const loaded = readyItems(entries);
		if (wanted === undefined || loaded.length === 0) return;
		const index = loaded.findIndex((candidate) => candidate.name === wanted);
		state.setWantedEntry(undefined);
		if (index < 0) return;
		entryView.select(index);
		setColumn(COLUMN_REGISTRY.items);
	});
	createEffect(() => {
		const wanted = state.wantedAlbum();
		const loaded = readyItems(albums);
		if (wanted === undefined || loaded.length === 0) return;
		const index = loaded.findIndex((candidate) => candidate.id === wanted);
		state.setWantedAlbum(undefined);
		if (index < 0) return;
		setItemCursor(index);
		setColumn(COLUMN_REGISTRY.tracks);
	});

	const albumDescription = (shown: AlbumID3) =>
		props.section === "artists"
			? String(shown.year ?? "")
			: (shown.artist ?? translate("songs.unknownArtist"));

	const itemsView = () => (
		<Show
			when={isSongList()}
			fallback={
				<ResourceView items={albums} emptyMessage={translate("app.empty")}>
					{() => (
						<CoverGrid
							albums={albumView.visible()}
							cursor={albumView.position()}
							isFocused={isColumn(COLUMN_REGISTRY.items)}
							describe={albumDescription}
							onRowLength={setRowLength}
						/>
					)}
				</ResourceView>
			}
		>
			<ResourceView items={songs} emptyMessage={translate("app.empty")}>
				{() => (
					<SongTable
						songs={songView.visible()}
						cursor={songView.position()}
						isFocused={isColumn(COLUMN_REGISTRY.items)}
						columns={["artist", "album", "time"]}
						hasHeader
						empty={translate("search.noMatch")}
					/>
				)}
			</ResourceView>
		</Show>
	);

	const albumPanel = (shown: Accessor<AlbumID3>) => (
		<AlbumPanel
			album={shown()}
			tracks={trackView.visible()}
			cursor={trackView.position()}
			isFocused={isColumn(COLUMN_REGISTRY.tracks)}
		/>
	);

	const panel = () => (
		<Switch>
			<Match when={isSongList() && songView.selected()}>
				{(song: Accessor<Child>) => <SongPanel song={song()} />}
			</Match>
			<Match when={album()}>{albumPanel}</Match>
		</Switch>
	);

	return (
		<box flexDirection="row" flexGrow={1} onSizeChange={onSizeChange}>
			{/* No wider than its share: a long tab line is cut, not pushed into the panel. */}
			<box flexDirection="column" flexGrow={1} minWidth={0} overflow="hidden">
				<box flexDirection="row" justifyContent="space-between" height={1}>
					<text fg={theme.fg}>
						<b>{translate(SECTION_REGISTRY[props.section].name)}</b>
					</text>
					<Show when={!isTabbed && entryView.selected()}>
						{(selected: Accessor<Entry>) => (
							<text fg={theme.muted} wrapMode="none">
								{selected().name}
							</text>
						)}
					</Show>
				</box>
				<box flexDirection="row" height={1}>
					<Show when={isTabbed}>
						<TabLine
							names={readyItems(entries).map((tab) => tab.name)}
							active={state.entryCursor()}
						/>
					</Show>
					<Show when={isGenres() && hasItems()}>
						<Show when={hasEntryList()}>
							<box width={ENTRY_LIST_SPAN} />
						</Show>
						<TabLine
							names={GENRE_CONTENTS.map((content) =>
								translate(GENRE_CONTENT_REGISTRY[content].name),
							)}
							active={GENRE_CONTENTS.indexOf(genreContent())}
						/>
					</Show>
				</box>
				<box flexDirection="row" height={1}>
					<Show when={mode() === "filter" || filterText() !== ""}>
						<Show when={hasEntryList() && column() !== COLUMN_REGISTRY.entries}>
							<box width={ENTRY_LIST_SPAN} />
						</Show>
						<FilterLine />
					</Show>
				</box>
				<box flexDirection="row" flexGrow={1}>
					<Show when={hasEntryList()}>
						<ResourceView items={entries} emptyMessage={translate("app.empty")}>
							{() => (
								<EntryList
									entries={entryView.visible()}
									cursor={entryView.position()}
									isFocused={isColumn(COLUMN_REGISTRY.entries)}
									width={hasItems() ? ENTRY_LIST_WIDTH : mainWidth()}
								/>
							)}
						</ResourceView>
						<Show when={hasItems()}>
							<Divider />
						</Show>
					</Show>
					<Show when={hasItems()}>
						<Show when={isPanelInPlace() && album()} fallback={itemsView()}>
							{albumPanel}
						</Show>
					</Show>
				</box>
			</box>
			<Show when={hasPanel()}>
				<Divider />
				<box width={PANEL_WIDTH} flexShrink={0} paddingTop={1}>
					{panel()}
				</box>
			</Show>
		</box>
	);
};
