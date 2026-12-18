import { type Accessor, For, Show } from "solid-js";
import type { Child } from "subsonic-api";

import { Cover } from "@/components/common/Cover.tsx";
import {
	ProgressBar,
	playStateIcon,
	REPEAT_ICON,
	SHUFFLE_ICON,
} from "@/components/common/Progress.tsx";
import { translate } from "@/i18n/i18n.ts";
import { joinDetails } from "@/lib/details.ts";
import { keysLabel, NORMAL_KEYS } from "@/lib/keys.ts";
import { CELL_ASPECT } from "@/lib/layout.ts";
import { createMeasure } from "@/lib/measure.ts";
import { formatPlayTime } from "@/lib/time.ts";
import {
	current,
	elapsed,
	index,
	isShuffled,
	queue,
	REPEAT_MODE,
	REPEAT_REGISTRY,
	repeat,
	volume,
} from "@/state/player.ts";
import { showArtwork } from "@/state/settings.ts";
import { COVER_KIND } from "@/subsonic/covers.ts";
import { theme } from "@/themes/themes.ts";

export const STRIP_HEIGHT = 4;
const PART_GAP = 2;
const STATUS_GAP = 3;
// The time on each side of the bar.
const TIME_WIDTH = 5;

// Shuffle, repeat and the volume, lit while on.
const statusParts = () => [
	{ text: SHUFFLE_ICON, isOn: isShuffled() },
	{
		text: `${REPEAT_ICON} ${translate(REPEAT_REGISTRY[repeat()].label)}`,
		isOn: repeat() !== REPEAT_MODE.off,
	},
	{ text: translate("player.volume", { percent: volume() }), isOn: false },
];

// The song's title, artist and album, then where it is in the queue.
const SongLine = (props: { song: Child }) => (
	<box flexDirection="row" justifyContent="space-between">
		<text wrapMode="none" flexShrink={1}>
			<b style={{ fg: theme.accent }}>{playStateIcon()} </b>
			<b style={{ fg: theme.fg }}>{props.song.title}</b>
			<span style={{ fg: theme.muted }}>
				{"  "}
				{joinDetails([
					props.song.artist ?? translate("songs.unknownArtist"),
					props.song.album,
				])}
			</span>
		</text>
		<text fg={theme.muted} flexShrink={0}>
			{translate("player.position", {
				position: index() + 1,
				total: queue().length,
			})}
		</text>
	</box>
);

// The song playing in a band under the sections: its cover, title, progress and play modes.
const Playing = (props: { song: Child }) => {
	const [size, onSizeChange] = createMeasure();
	const duration = () => props.song.duration ?? 0;
	const statusWidth = () =>
		statusParts().reduce((sum, part) => sum + part.text.length + STATUS_GAP, 0);
	const barWidth = () =>
		Math.max(size().width - 2 * (TIME_WIDTH + 1) - statusWidth(), 0);

	return (
		<box
			flexDirection="row"
			gap={PART_GAP}
			flexGrow={1}
			backgroundColor={theme.surface}
		>
			<Show when={showArtwork() && props.song.coverArt}>
				{(id: Accessor<string>) => (
					<Cover
						id={id()}
						kind={COVER_KIND.thumbnail}
						width={STRIP_HEIGHT * CELL_ASPECT}
						height={STRIP_HEIGHT}
					/>
				)}
			</Show>
			<box
				flexDirection="column"
				flexGrow={1}
				justifyContent="center"
				onSizeChange={onSizeChange}
			>
				<SongLine song={props.song} />
				<box flexDirection="row" justifyContent="space-between">
					<box flexDirection="row" gap={1}>
						<text fg={theme.fg}>
							{formatPlayTime(Math.min(elapsed(), duration()))}
						</text>
						<ProgressBar
							share={elapsed() / (duration() || 1)}
							width={barWidth()}
							track={theme.element}
						/>
						<text fg={theme.muted}>{formatPlayTime(duration())}</text>
					</box>
					<box flexDirection="row" gap={STATUS_GAP} flexShrink={0}>
						<For each={statusParts()}>
							{(part) => (
								<text fg={part.isOn ? theme.accent : theme.muted}>
									{part.text}
								</text>
							)}
						</For>
					</box>
				</box>
			</box>
		</box>
	);
};

export const PlayerStrip = () => (
	<box
		height={STRIP_HEIGHT}
		flexShrink={0}
		flexDirection="row"
		paddingX={2}
		backgroundColor={theme.surface}
	>
		<Show
			when={current()}
			fallback={
				<text fg={theme.muted} alignSelf="center">
					{translate("player.nothingPlaying", {
						key: keysLabel(NORMAL_KEYS.activate),
					})}
				</text>
			}
		>
			{(song: Accessor<Child>) => <Playing song={song()} />}
		</Show>
	</box>
);
