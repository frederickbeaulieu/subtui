import { useKeyboard } from "@opentui/solid";
import { clamp, debounce } from "es-toolkit";
import {
	type Accessor,
	createEffect,
	createMemo,
	createResource,
	createSignal,
	For,
	Show,
} from "solid-js";
import type { AlbumID3, ArtistID3, Child } from "subsonic-api";

import { Cover } from "@/components/common/Cover.tsx";
import { translate } from "@/i18n/i18n.ts";
import { formatAudio, joinDetails } from "@/lib/details.ts";
import { INPUT_KEYS, isBound } from "@/lib/keys.ts";
import { CELL_ASPECT, scrollWindow } from "@/lib/layout.ts";
import { fit, fitEnd, fitStart } from "@/lib/text.ts";
import { formatMinutes, formatPlayTime } from "@/lib/time.ts";
import { consume } from "@/state/keymap.ts";
import { albumsCount, reveal, songsCount } from "@/state/library.ts";
import { mode, setFocus, setMode } from "@/state/navigation.ts";
import { play } from "@/state/player.ts";
import { goToSection } from "@/state/sections.ts";
import { api, getAlbumSongs } from "@/subsonic/api.ts";
import { theme } from "@/themes/themes.ts";

const MAX_WIDTH = 124;
const MAX_HEIGHT = 33;
const MARGIN = 2;
const RESULTS_SHARE = 0.56;
const FIND_HEIGHT = 3;
const BORDER_ROWS = 2;
const TAG_WIDTH = 7;
const CURSOR_MARK = "›";
const NO_MARK = " ";
const PROMPT = "› ";
// Each kind of result the server is asked for, at most.
const RESULT_COUNT = 20;
// The server is asked once typing pauses this long.
const SEARCH_DELAY_MS = 200;
const PREVIEW_MAX_COVER_COLUMNS = 36;
const PREVIEW_PADDING = 3;
const TRACK_NUMBER_WIDTH = 2;
const TRACK_TIME_WIDTH = 6;
// The preview's rows besides its cover and tracks: name, detail, facts, and the rows
// between them.
const PREVIEW_TEXT_ROWS = 8;
// A text's margin inside a box: one column on each side.
const TEXT_MARGIN = 2;
// Before a result's name: the space, the mark and the space after it, and a gap after the tag.
const RESULT_PREFIX = 6;
const DETAIL_GAP = 2;

// What the finder finds, each with its tag's colour.
const RESULT_KIND_REGISTRY = {
	album: { tag: "finder.album", color: () => theme.primitive },
	artist: { tag: "finder.artist", color: () => theme.constant },
	song: { tag: "finder.song", color: () => theme.info },
} as const;

type Result =
	| {
			kind: "album";
			name: string;
			detail: string;
			coverArt?: string;
			album: AlbumID3;
	  }
	| {
			kind: "artist";
			name: string;
			detail: string;
			coverArt?: string;
			artist: ArtistID3;
	  }
	| {
			kind: "song";
			name: string;
			detail: string;
			coverArt?: string;
			song: Child;
	  };

const [query, setQuery] = createSignal("");
const [settledQuery, setSettledQuery] = createSignal("");
const [cursor, setCursor] = createSignal(0);

const settle = debounce(setSettledQuery, SEARCH_DELAY_MS);

const search = async (text: string): Promise<Result[]> => {
	const found = (
		await api.search3({
			query: text,
			albumCount: RESULT_COUNT,
			artistCount: RESULT_COUNT,
			songCount: RESULT_COUNT,
		})
	).searchResult3;
	return [
		...(found.album ?? []).map((album) => ({
			kind: "album" as const,
			name: album.name,
			detail: joinDetails([album.artist, album.year]),
			coverArt: album.coverArt,
			album,
		})),
		...(found.artist ?? []).map((artist) => ({
			kind: "artist" as const,
			name: artist.name,
			detail: albumsCount(artist.albumCount ?? 0),
			coverArt: artist.coverArt,
			artist,
		})),
		...(found.song ?? []).map((song) => ({
			kind: "song" as const,
			name: song.title,
			detail: joinDetails([song.artist, song.album]),
			coverArt: song.coverArt,
			song,
		})),
	];
};

const openResult = (result: Result) => {
	switch (result.kind) {
		case "song": {
			const { song } = result;
			if (song.albumId === undefined) {
				play([song]);
				return;
			}
			void getAlbumSongs(song.albumId).then((songs) =>
				play(
					songs,
					Math.max(
						songs.findIndex((other) => other.id === song.id),
						0,
					),
				),
			);
			return;
		}
		case "album":
			reveal("albums", { albumId: result.album.id });
			goToSection("albums");
			break;
		case "artist":
			reveal("artists", { entryName: result.artist.name });
			goToSection("artists");
			break;
	}
	setFocus("pane");
};

const Preview = (props: { result: Result; width: number; height: number }) => {
	const [tracks] = createResource(
		() => (props.result.kind === "album" ? props.result.album.id : undefined),
		(id) => getAlbumSongs(id),
	);
	const coverColumns = () =>
		Math.min(props.width - 2 * PREVIEW_PADDING, PREVIEW_MAX_COVER_COLUMNS);
	const titleWidth = () =>
		props.width -
		2 * PREVIEW_PADDING -
		TRACK_NUMBER_WIDTH -
		TRACK_TIME_WIDTH -
		3;
	const facts = () => {
		const result = props.result;
		switch (result.kind) {
			case "album":
				return joinDetails([
					result.album.genre,
					songsCount(result.album.songCount),
					formatMinutes(result.album.duration),
				]);
			case "song":
				return joinDetails([
					result.song.year,
					result.song.genre,
					formatAudio(result.song),
					formatPlayTime(result.song.duration ?? 0),
				]);
			case "artist":
				return "";
		}
	};
	const trackRows = () =>
		Math.max(
			props.height - coverColumns() / CELL_ASPECT - PREVIEW_TEXT_ROWS,
			0,
		);

	return (
		<box flexDirection="column" alignItems="center" paddingTop={1}>
			<Show when={props.result.coverArt}>
				{(id: Accessor<string>) => (
					<Cover
						id={id()}
						kind="preview"
						placeholder="tile"
						width={coverColumns()}
						height={Math.floor(coverColumns() / CELL_ASPECT)}
						isInOverlay
					/>
				)}
			</Show>
			<text> </text>
			<text fg={theme.fg} wrapMode="none">
				<b>{fit(props.result.name, props.width - TEXT_MARGIN)}</b>
			</text>
			<text fg={theme.muted} wrapMode="none">
				{fit(props.result.detail, props.width - TEXT_MARGIN)}
			</text>
			<text> </text>
			<text fg={theme.muted} wrapMode="none">
				{fit(facts(), props.width - TEXT_MARGIN)}
			</text>
			<box
				flexDirection="column"
				alignSelf="flex-start"
				paddingLeft={PREVIEW_PADDING}
			>
				<For
					each={(tracks.state === "ready" ? tracks() : []).slice(
						0,
						trackRows(),
					)}
				>
					{(track) => (
						<text fg={theme.fg} wrapMode="none">
							{fitEnd(String(track.track ?? ""), TRACK_NUMBER_WIDTH)}
							{"  "}
							{fitStart(track.title, titleWidth())}{" "}
							{fitEnd(formatPlayTime(track.duration ?? 0), TRACK_TIME_WIDTH)}
						</text>
					)}
				</For>
			</box>
		</box>
	);
};

// ctrl+p: the server searched as you type, albums, artists and songs together, the
// highlighted one previewed; enter opens it.
export const Finder = (props: { width: number; height: number }) => {
	const [results] = createResource(
		() => (settledQuery().trim() === "" ? undefined : settledQuery()),
		search,
	);

	const width = () => Math.min(MAX_WIDTH, props.width - 2 * MARGIN);
	const height = () => Math.min(MAX_HEIGHT, props.height - 2 * MARGIN);
	const resultsWidth = () => Math.floor(width() * RESULTS_SHARE);
	const previewWidth = () => width() - resultsWidth();
	const found = (): Result[] =>
		settledQuery().trim() !== "" && results.state === "ready" ? results() : [];
	const selected = () => clamp(cursor(), 0, Math.max(found().length - 1, 0));
	const rows = () => height() - FIND_HEIGHT - BORDER_ROWS;
	const start = createMemo(
		(previous: number) =>
			scrollWindow(previous, selected(), rows(), found().length),
		0,
	);
	const shown = () => found().slice(start(), start() + rows());
	const nameWidth = () => resultsWidth() - TAG_WIDTH - RESULT_PREFIX;

	const close = () => setMode("normal");

	createEffect(() => {
		if (mode() !== "finder") return;
		setQuery("");
		setSettledQuery("");
		setCursor(0);
	});

	useKeyboard((key) => {
		if (mode() !== "finder") return;
		if (isBound(INPUT_KEYS.close, key)) close();
		else if (isBound(INPUT_KEYS.next, key)) {
			setCursor(clamp(selected() + 1, 0, Math.max(found().length - 1, 0)));
		} else if (isBound(INPUT_KEYS.previous, key)) {
			setCursor(Math.max(selected() - 1, 0));
		} else if (isBound(INPUT_KEYS.confirm, key)) {
			const result = found()[selected()];
			close();
			if (result !== undefined) openResult(result);
		} else return;
		consume(key);
	});

	return (
		<box
			position="absolute"
			left={Math.floor((props.width - width()) / 2)}
			top={Math.floor((props.height - height()) / 2)}
			zIndex={2}
			width={width()}
			height={height()}
			flexDirection="row"
			backgroundColor={theme.bg}
		>
			<box flexDirection="column" width={resultsWidth()}>
				<box
					flexGrow={1}
					border
					borderStyle="rounded"
					borderColor={theme.border}
					backgroundColor={theme.bg}
					title={translate("finder.results")}
					titleColor={theme.muted}
					bottomTitle={`${found().length === 0 ? 0 : selected() + 1}/${found().length}`}
					bottomTitleAlignment="right"
					flexDirection="column"
				>
					<Show
						when={found().length > 0}
						fallback={
							<text fg={theme.muted} paddingLeft={TAG_WIDTH - 3}>
								{query().trim() === "" ? "" : translate("search.noMatch")}
							</text>
						}
					>
						<For each={shown()}>
							{(result, index) => {
								const isCursor = () => start() + index() === selected();
								const background = () =>
									isCursor() ? theme.selectionBg : theme.bg;
								return (
									<text wrapMode="none" bg={background()}>
										<span style={{ fg: theme.selectionFg, bg: background() }}>
											{" "}
											{isCursor() ? CURSOR_MARK : NO_MARK}{" "}
										</span>
										<span
											style={{
												fg: RESULT_KIND_REGISTRY[result.kind].color(),
												bg: background(),
											}}
										>
											{fitStart(
												translate(RESULT_KIND_REGISTRY[result.kind].tag),
												TAG_WIDTH,
											)}
										</span>
										<span
											style={{
												fg: isCursor() ? theme.selectionFg : theme.fg,
												bg: background(),
											}}
										>
											{isCursor() ? (
												<b>{fit(result.name, nameWidth())}</b>
											) : (
												fit(result.name, nameWidth())
											)}
										</span>
										<span style={{ fg: theme.muted, bg: background() }}>
											{" ".repeat(DETAIL_GAP)}
											{fit(
												result.detail,
												nameWidth() -
													Math.min(result.name.length, nameWidth()) -
													DETAIL_GAP,
											)}
										</span>
									</text>
								);
							}}
						</For>
					</Show>
				</box>
				<box
					height={FIND_HEIGHT}
					border
					borderStyle="rounded"
					borderColor={theme.focus}
					backgroundColor={theme.bg}
					title={translate("finder.find")}
					titleColor={theme.focus}
					flexDirection="row"
					paddingX={1}
				>
					<text fg={theme.focus} flexShrink={0}>
						<b>{PROMPT}</b>
					</text>
					<input
						focused={mode() === "finder"}
						value={query()}
						flexGrow={1}
						backgroundColor={theme.bg}
						focusedBackgroundColor={theme.bg}
						textColor={theme.fg}
						focusedTextColor={theme.fg}
						onInput={(value) => {
							setQuery(value);
							setCursor(0);
							settle(value);
						}}
					/>
				</box>
			</box>
			<box
				width={previewWidth()}
				border
				borderStyle="rounded"
				borderColor={theme.border}
				backgroundColor={theme.bg}
				title={translate("finder.preview")}
				titleColor={theme.muted}
			>
				<Show when={found()[selected()]}>
					{(result: Accessor<Result>) => (
						<Preview
							result={result()}
							width={previewWidth() - BORDER_ROWS}
							height={height() - BORDER_ROWS}
						/>
					)}
				</Show>
			</box>
		</box>
	);
};
