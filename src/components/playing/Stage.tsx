import { clamp } from "es-toolkit";
import { type Accessor, createSignal, Show } from "solid-js";
import type { Child } from "subsonic-api";

import { Cover } from "@/components/common/Cover.tsx";
import {
	ProgressBar,
	REPEAT_ICON,
	SHUFFLE_ICON,
} from "@/components/common/Progress.tsx";
import { SongTable, TABLE_COLUMN } from "@/components/common/SongTable.tsx";
import { translate } from "@/i18n/i18n.ts";
import { formatAudio, joinDetails } from "@/lib/details.ts";
import { keysLabel, NORMAL_KEYS, spacedKeysLabel } from "@/lib/keys.ts";
import { CELL_ASPECT, fitCoverRows, letterSpaced } from "@/lib/layout.ts";
import { clampIndex } from "@/lib/lists.ts";
import { createMeasure } from "@/lib/measure.ts";
import { formatMinutes, formatPlayTime } from "@/lib/time.ts";
import { registerKeys, SEEK_STEP_SECONDS } from "@/state/keymap.ts";
import { songsCount } from "@/state/library.ts";
import { isPaneFocused } from "@/state/navigation.ts";
import {
	current,
	elapsed,
	enqueue,
	index,
	isPaused,
	isShuffled,
	jumpTo,
	MAX_VOLUME,
	queue,
	REPEAT_MODE,
	REPEAT_REGISTRY,
	repeat,
	volume,
} from "@/state/player.ts";
import { toggleNowPlaying } from "@/state/sections.ts";
import { showArtwork } from "@/state/settings.ts";
import { COVER_KIND } from "@/subsonic/covers.ts";
import { theme } from "@/themes/themes.ts";

// The cover takes the stage's height, but leaves the details this many columns.
const DETAILS_MIN_WIDTH = 56;
const MAX_COVER_ROWS = 36;
// Below this height the details drop the rows between them, so Up next keeps some room.
const ROOMY_HEIGHT = 34;
const COVER_GAP = 4;
// The row above the cover.
const COVER_TOP = 1;
const METER_WIDTH = 20;
const MIN_METER_WIDTH = 5;
// The spaces around the meter, and the one before the volume keys.
const METER_SPACES = 3;
const METER_ON = "▮";
const METER_OFF = "▯";
const PREVIOUS_ICON = "⏮";
const PAUSE_ICON = "⏸";
const PLAY_ICON = "▶";
const NEXT_ICON = "⏭";
const PILL_GAP = 3;
const PART_GAP = 4;
const UP_NEXT_ARTIST_WIDTH = 16;

// The cursor in Up next, kept while the stage is away.
const [upNextCursor, setUpNextCursor] = createSignal(0);

const upNext = () => queue().slice(index() + 1);
// The row the cursor shows: Up next shrinks as songs play, and the cursor can be left past
// its end.
const upNextRow = () => clampIndex(upNextCursor(), upNext().length);

// A control as a pill, then the key that does the same.
const Pill = (props: { label: string; keys: string; isLit?: boolean }) => (
	<box flexDirection="row" gap={1} flexShrink={0}>
		<text
			fg={props.isLit ? theme.bg : theme.fg}
			bg={props.isLit ? theme.accent : theme.element}
		>
			<b> {props.label} </b>
		</text>
		<text fg={theme.muted}>{props.keys}</text>
	</box>
);

const Controls = () => (
	<box flexDirection="row" gap={PILL_GAP}>
		<Pill label={PREVIOUS_ICON} keys={keysLabel(NORMAL_KEYS.previous)} />
		<Pill
			label={isPaused() ? PLAY_ICON : PAUSE_ICON}
			keys={keysLabel(NORMAL_KEYS.togglePause)}
			isLit
		/>
		<Pill label={NEXT_ICON} keys={keysLabel(NORMAL_KEYS.next)} />
		<Pill
			label={translate("stage.seekBack", { seconds: SEEK_STEP_SECONDS })}
			keys={keysLabel(NORMAL_KEYS.seekBack)}
		/>
		<Pill
			label={translate("stage.seekForward", { seconds: SEEK_STEP_SECONDS })}
			keys={keysLabel(NORMAL_KEYS.seekForward)}
		/>
	</box>
);

const Mode = (props: { label: string; keys: string; isOn: boolean }) => (
	<text flexShrink={0}>
		<span style={{ fg: props.isOn ? theme.accent : theme.muted }}>
			{props.isOn ? <b>{props.label}</b> : props.label}
		</span>
		<span style={{ fg: theme.border }}> {props.keys}</span>
	</text>
);

// The meter takes what the modes leave of the width, up to its own.
const Modes = (props: { width: number }) => {
	const shuffleLabel = () => `${SHUFFLE_ICON} ${translate("player.shuffle")}`;
	const repeatLabel = () =>
		`${REPEAT_ICON} ${translate(REPEAT_REGISTRY[repeat()].label)}`;
	const volumeKeys = () =>
		keysLabel(NORMAL_KEYS.volumeDown, NORMAL_KEYS.volumeUp);
	const percent = () => translate("player.percent", { percent: volume() });
	const meterWidth = () =>
		clamp(
			props.width -
				[
					shuffleLabel(),
					keysLabel(NORMAL_KEYS.shuffle),
					repeatLabel(),
					keysLabel(NORMAL_KEYS.repeat),
					translate("player.volumeLabel"),
					percent(),
					volumeKeys(),
				].join(" ").length -
				2 * PART_GAP -
				METER_SPACES,
			MIN_METER_WIDTH,
			METER_WIDTH,
		);
	const lit = () => Math.round((volume() / MAX_VOLUME) * meterWidth());
	return (
		<box flexDirection="row" gap={PART_GAP}>
			<Mode
				label={shuffleLabel()}
				keys={keysLabel(NORMAL_KEYS.shuffle)}
				isOn={isShuffled()}
			/>
			<Mode
				label={repeatLabel()}
				keys={keysLabel(NORMAL_KEYS.repeat)}
				isOn={repeat() !== REPEAT_MODE.off}
			/>
			<text flexShrink={0}>
				<span style={{ fg: theme.muted }}>
					{translate("player.volumeLabel")}{" "}
				</span>
				<span style={{ fg: theme.accent }}>{METER_ON.repeat(lit())}</span>
				<span style={{ fg: theme.surface }}>
					{METER_OFF.repeat(meterWidth() - lit())}
				</span>
				<span style={{ fg: theme.fg }}> {percent()}</span>
				<span style={{ fg: theme.border }}> {volumeKeys()}</span>
			</text>
		</box>
	);
};

// Rows between the details, left out when the stage is short.
const Gap = (props: { rows: number; isShown: boolean }) => (
	<box height={props.isShown ? props.rows : 0} flexShrink={0} />
);

// NOW PLAYING, or PAUSED, and where the song is in the queue.
const StageHeading = () => (
	<box flexDirection="row" justifyContent="space-between">
		<text fg={isPaused() ? theme.warning : theme.muted}>
			<b>
				{letterSpaced(
					translate(isPaused() ? "player.paused" : "sections.playing.name"),
				)}
			</b>
		</text>
		<text fg={theme.muted}>
			{translate("player.position", {
				position: index() + 1,
				total: queue().length,
			})}
		</text>
	</box>
);

// The song's title, artist, album and year, genre and format.
const SongFacts = (props: { song: Child }) => (
	<>
		<text wrapMode="none" fg={theme.fg} flexShrink={0}>
			<b>{props.song.title}</b>
		</text>
		<text wrapMode="none" fg={theme.highlight} flexShrink={0}>
			{props.song.artist ?? translate("songs.unknownArtist")}
		</text>
		<text wrapMode="none" fg={theme.muted} flexShrink={0}>
			{joinDetails([props.song.album, props.song.year])}
		</text>
		<text wrapMode="none" fg={theme.border} flexShrink={0}>
			{joinDetails([props.song.genre, formatAudio(props.song)])}
		</text>
	</>
);

const StageProgress = (props: { song: Child; width: number }) => {
	const duration = () => props.song.duration ?? 0;
	const played = () => Math.min(elapsed(), duration());
	return (
		<>
			<ProgressBar
				share={played() / (duration() || 1)}
				width={props.width}
				hasHead
			/>
			<box flexDirection="row" justifyContent="space-between">
				<text fg={theme.fg}>{formatPlayTime(played())}</text>
				<text fg={theme.muted}>
					{translate("stage.remaining", {
						time: formatPlayTime(duration() - played()),
					})}
					{"  "}
					{formatPlayTime(duration())}
				</text>
			</box>
		</>
	);
};

// The songs after this one, with their count and length.
const UpNext = (props: { isRoomy: boolean }) => {
	const upNextMinutes = () =>
		upNext().reduce((sum, song) => sum + (song.duration ?? 0), 0);
	return (
		<>
			<box flexDirection="row" justifyContent="space-between">
				<text fg={theme.focus}>
					<b>{letterSpaced(translate("player.upNext"))}</b>
				</text>
				<Show when={upNext().length > 0}>
					<text fg={theme.muted}>
						{joinDetails([
							songsCount(upNext().length),
							formatMinutes(upNextMinutes()),
						])}
					</text>
				</Show>
			</box>
			<Gap rows={1} isShown={props.isRoomy} />
			<SongTable
				songs={upNext()}
				cursor={upNextRow()}
				isFocused={isPaneFocused()}
				columns={[TABLE_COLUMN.artist, TABLE_COLUMN.time]}
				artistWidth={UP_NEXT_ARTIST_WIDTH}
				empty={translate("player.lastSong")}
			/>
		</>
	);
};

const Details = (props: { song: Child; width: number; height: number }) => {
	const isRoomy = () => props.height >= ROOMY_HEIGHT;

	return (
		<box flexDirection="column" flexGrow={1}>
			<Gap rows={2} isShown={isRoomy()} />
			<StageHeading />
			<Gap rows={1} isShown={isRoomy()} />
			<SongFacts song={props.song} />
			<Gap rows={2} isShown={isRoomy()} />
			<StageProgress song={props.song} width={props.width} />
			<Gap rows={1} isShown={isRoomy()} />
			<Controls />
			<Gap rows={1} isShown={isRoomy()} />
			<Modes width={props.width} />
			<Gap rows={3} isShown={isRoomy()} />
			<UpNext isRoomy={isRoomy()} />
		</box>
	);
};

const Empty = () => (
	<box
		flexDirection="column"
		flexGrow={1}
		alignItems="center"
		justifyContent="center"
	>
		<text fg={theme.muted}>
			<b>{letterSpaced(translate("player.nothing"))}</b>
		</text>
		<text> </text>
		<text fg={theme.muted}>
			{translate("player.nothingPlaying", {
				key: keysLabel(NORMAL_KEYS.activate),
			})}
		</text>
		<text> </text>
		<text fg={theme.border}>{translate("player.randomHint")}</text>
	</box>
);

// j and k move through Up next: enter plays from there, a adds a song, o or esc goes back.
const registerStageKeys = () =>
	registerKeys({
		isActive: isPaneFocused,
		list: {
			length: () => upNext().length,
			cursor: upNextRow,
			setCursor: setUpNextCursor,
			isSongList: () => true,
			songsBetween: (from, to) => upNext().slice(from, to + 1),
		},
		activate: () => {
			if (upNext().length === 0) return;
			jumpTo(index() + 1 + upNextRow());
			setUpNextCursor(0);
		},
		enqueue: () => {
			const song = upNext()[upNextRow()];
			if (song !== undefined) enqueue([song]);
		},
		back: toggleNowPlaying,
	});

// What plays, on the whole stage: a large cover, the song's details, its progress, the
// controls, and what comes next.
export const Stage = () => {
	const [size, onSizeChange] = createMeasure();

	const coverRows = () =>
		fitCoverRows(
			size().width - DETAILS_MIN_WIDTH - COVER_GAP,
			size().height - COVER_TOP,
			MAX_COVER_ROWS,
		);
	const hasCover = () =>
		showArtwork() &&
		size().width - coverRows() * CELL_ASPECT - COVER_GAP >= DETAILS_MIN_WIDTH;
	const detailsWidth = () =>
		size().width - (hasCover() ? coverRows() * CELL_ASPECT + COVER_GAP : 0);

	registerStageKeys();

	return (
		<box flexDirection="column" flexGrow={1}>
			<box flexDirection="row" justifyContent="space-between" height={1}>
				<text fg={theme.fg}>
					<b>{translate("sections.playing.name")}</b>
				</text>
				<text fg={theme.muted}>
					{translate("stage.back", {
						keys: spacedKeysLabel(NORMAL_KEYS.nowPlaying, NORMAL_KEYS.back),
					})}
				</text>
			</box>
			<box
				flexDirection="row"
				flexGrow={1}
				gap={COVER_GAP}
				onSizeChange={onSizeChange}
			>
				<Show when={current()} fallback={<Empty />}>
					{(song: Accessor<Child>) => (
						<>
							<Show when={hasCover() && song().coverArt}>
								{(id: Accessor<string>) => (
									<box paddingTop={COVER_TOP} flexShrink={0}>
										<Cover
											id={id()}
											kind={COVER_KIND.preview}
											placeholder={COVER_KIND.tile}
											width={coverRows() * CELL_ASPECT}
											height={coverRows()}
										/>
									</box>
								)}
							</Show>
							<Details
								song={song()}
								width={detailsWidth()}
								height={size().height}
							/>
						</>
					)}
				</Show>
			</box>
		</box>
	);
};
