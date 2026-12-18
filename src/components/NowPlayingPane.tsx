import { type Accessor, createSignal, Show } from "solid-js";
import type { Child } from "subsonic-api";

import { Cover } from "@/components/Cover.tsx";
import { Panel } from "@/components/Panel.tsx";
import { ProgressBar, playStateIcon } from "@/components/PlayerParts.tsx";
import { QueueList } from "@/components/QueueList.tsx";
import { type TextKey, translate } from "@/i18n/i18n.ts";
import { joinDetails } from "@/lib/details.ts";
import { CELL_ASPECT, fitCoverRows, type Size } from "@/lib/layout.ts";
import { formatPlayTime } from "@/lib/time.ts";
import { components } from "@/state/navigation.ts";
import {
	current,
	elapsed,
	index,
	isPaused,
	isShuffled,
	MAX_VOLUME,
	message,
	queue,
	REPEAT_REGISTRY,
	repeat,
	volume,
} from "@/state/player.ts";
import { showArtwork } from "@/state/settings.ts";
import { theme } from "@/themes/themes.ts";

// Below this width the up-next list goes under the song instead of beside it.
const SIDE_BY_SIDE_MIN_WIDTH = 100;
const UP_NEXT_MAX_WIDTH = 60;
// Under the cover: four lines of details, the progress, the status and a message, with a
// row between each.
const DETAILS_HEIGHT = 11;
// Stacked, the cover leaves most of the height to the up-next list.
const STACKED_COVER_HEIGHT_SHARE = 0.3;
const MAX_COVER_ROWS = 40;
const COLUMN_GAP = 3;
const STACKED_GAP = 1;
const TIME_GAP = 1;
const VOLUME_BAR_WIDTH = 10;
const ROW_GAP = 1;

const formatDetails = (song: Child) =>
	joinDetails([
		song.suffix?.toUpperCase(),
		song.bitRate === undefined
			? undefined
			: translate("player.bitRate", { bitRate: song.bitRate }),
	]);

const SongDetails = (props: { song: Child }) => (
	<box flexDirection="column" alignItems="center" flexShrink={0}>
		<text fg={theme.highlight} wrapMode="none">
			<b>{props.song.title}</b>
		</text>
		<text fg={theme.fg} wrapMode="none">
			{props.song.artist ?? translate("songs.unknownArtist")}
		</text>
		<text fg={theme.muted} wrapMode="none">
			{joinDetails([props.song.album, props.song.year, props.song.genre])}
		</text>
		<text fg={theme.muted} wrapMode="none">
			{joinDetails([
				formatDetails(props.song),
				translate("player.position", {
					position: index() + 1,
					total: queue().length,
				}),
			])}
		</text>
	</box>
);

// The time played, a bar filling the rest of the width, and the song's length.
const ProgressLine = (props: { song: Child; width: number }) => {
	const duration = () => props.song.duration ?? 0;
	const played = () => formatPlayTime(Math.min(elapsed(), duration()));
	const total = () => formatPlayTime(duration());
	const barWidth = () =>
		Math.max(props.width - played().length - total().length - 2 * TIME_GAP, 0);
	return (
		<box flexDirection="row" gap={TIME_GAP} flexShrink={0}>
			<text fg={theme.muted}>{played()}</text>
			<ProgressBar share={elapsed() / (duration() || 1)} width={barWidth()} />
			<text fg={theme.muted}>{total()}</text>
		</box>
	);
};

const StatusLine = () => (
	<box flexDirection="row" gap={COLUMN_GAP} flexShrink={0}>
		<text fg={theme.accent}>
			{playStateIcon()}{" "}
			{translate(isPaused() ? "player.paused" : "player.playing")}
		</text>
		<text fg={theme.muted}>
			{joinDetails([
				isShuffled() ? translate("player.shuffle") : undefined,
				translate(REPEAT_REGISTRY[repeat()].label),
			])}
		</text>
		<box flexDirection="row" gap={TIME_GAP}>
			<text fg={theme.muted}>{translate("player.volumeLabel")}</text>
			<ProgressBar share={volume() / MAX_VOLUME} width={VOLUME_BAR_WIDTH} />
			<text fg={theme.muted}>
				{translate("player.percent", { percent: volume() })}
			</text>
		</box>
	</box>
);

// The queue after the song playing.
const UpNext = (props: { isBeside: boolean }) => (
	<box
		flexDirection="column"
		flexGrow={1}
		flexBasis={0}
		maxWidth={props.isBeside ? UP_NEXT_MAX_WIDTH : undefined}
	>
		<text fg={theme.muted} flexShrink={0}>
			{translate("player.upNext")}
		</text>
		<QueueList start={index() + 1} initialCursor={0} empty="player.lastSong" />
	</box>
);

const pane = components.pane;

// The song playing in full: its cover, its details, where it is, and what plays next.
export const NowPlayingPane = () => {
	const [size, setSize] = createSignal<Size>({ width: 0, height: 0 });
	const [songWidth, setSongWidth] = createSignal(0);

	const isSideBySide = () => size().width >= SIDE_BY_SIDE_MIN_WIDTH;
	const coverHeight = () =>
		isSideBySide()
			? size().height - DETAILS_HEIGHT
			: size().height * STACKED_COVER_HEIGHT_SHARE;
	const coverRows = () =>
		fitCoverRows(songWidth(), coverHeight(), MAX_COVER_ROWS);

	const songView = (song: Accessor<Child>) => (
		<box
			flexDirection="column"
			alignItems="center"
			justifyContent="center"
			flexGrow={isSideBySide() ? 1 : 0}
			flexShrink={0}
			flexBasis={isSideBySide() ? 0 : "auto"}
			gap={ROW_GAP}
			onSizeChange={function () {
				setSongWidth(this.width);
			}}
		>
			<Show when={showArtwork() && song().coverArt}>
				{(id: Accessor<string>) => (
					<Cover
						id={id()}
						kind="preview"
						placeholder="thumbnail"
						width={coverRows() * CELL_ASPECT}
						height={coverRows()}
					/>
				)}
			</Show>
			<SongDetails song={song()} />
			<ProgressLine song={song()} width={songWidth()} />
			<StatusLine />
			<Show when={message()}>
				{(key: Accessor<TextKey>) => (
					<text fg={theme.error}>{translate(key())}</text>
				)}
			</Show>
		</box>
	);

	return (
		<Panel
			title={translate("sections.playing.name")}
			focused={pane.isFocused()}
			flexGrow={1}
		>
			<box
				flexGrow={1}
				flexDirection={isSideBySide() ? "row" : "column"}
				gap={isSideBySide() ? COLUMN_GAP : STACKED_GAP}
				onSizeChange={function () {
					setSize({ width: this.width, height: this.height });
				}}
			>
				<Show
					when={current()}
					fallback={
						<text fg={theme.muted}>{translate("player.nothingPlaying")}</text>
					}
				>
					{(song: Accessor<Child>) => (
						<>
							{songView(song)}
							<UpNext isBeside={isSideBySide()} />
						</>
					)}
				</Show>
			</box>
		</Panel>
	);
};
