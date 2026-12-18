import { type Accessor, createResource, For, Show } from "solid-js";
import type { Child } from "subsonic-api";

import { Cover } from "@/components/common/Cover.tsx";
import {
	RESULT_KIND,
	type Result,
	resultFacts,
} from "@/components/overlays/search.ts";
import { CELL_ASPECT } from "@/lib/layout.ts";
import { readyItems } from "@/lib/lists.ts";
import { fit, fitEnd, fitStart } from "@/lib/text.ts";
import { formatPlayTime } from "@/lib/time.ts";
import { getAlbumSongs } from "@/subsonic/api.ts";
import { COVER_KIND } from "@/subsonic/covers.ts";
import { theme } from "@/themes/themes.ts";

const PREVIEW_MAX_COVER_COLUMNS = 36;
const PREVIEW_PADDING = 3;
const TRACK_NUMBER_WIDTH = 2;
const TRACK_TIME_WIDTH = 6;
// The spaces after a track's number and after its title.
const TRACK_GAPS = 3;
// The preview's rows besides its cover and tracks: name, detail, facts, and the rows
// between them.
const PREVIEW_TEXT_ROWS = 8;
// A text's margin inside a box: one column on each side.
const TEXT_MARGIN = 2;

// An album's songs under its details: number, title and length.
const PreviewTracks = (props: { tracks: Child[]; width: number }) => {
	const titleWidth = () =>
		props.width -
		2 * PREVIEW_PADDING -
		TRACK_NUMBER_WIDTH -
		TRACK_TIME_WIDTH -
		TRACK_GAPS;
	return (
		<box
			flexDirection="column"
			alignSelf="flex-start"
			paddingLeft={PREVIEW_PADDING}
		>
			<For each={props.tracks}>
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
	);
};

// The highlighted result: its cover, name and details, and an album's songs.
export const Preview = (props: {
	result: Result;
	width: number;
	height: number;
}) => {
	const [tracks] = createResource(
		() =>
			props.result.kind === RESULT_KIND.album
				? props.result.album.id
				: undefined,
		(id) => getAlbumSongs(id),
	);
	const coverColumns = () =>
		Math.min(props.width - 2 * PREVIEW_PADDING, PREVIEW_MAX_COVER_COLUMNS);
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
						kind={COVER_KIND.preview}
						placeholder={COVER_KIND.tile}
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
				{fit(resultFacts(props.result), props.width - TEXT_MARGIN)}
			</text>
			<PreviewTracks
				tracks={readyItems(tracks).slice(0, trackRows())}
				width={props.width}
			/>
		</box>
	);
};
