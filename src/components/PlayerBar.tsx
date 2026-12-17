import { useKeyboard, useTerminalDimensions } from "@opentui/solid";
import { type Accessor, Show } from "solid-js";
import type { Child } from "subsonic-api";

import { type TextKey, translate } from "@/i18n/i18n.ts";
import { PLAYER_KEYS } from "@/lib/keys.ts";
import { formatPlayTime } from "@/lib/time.ts";
import { components } from "@/state/navigation.ts";
import {
	changeVolume,
	current,
	cycleRepeat,
	elapsed,
	isPaused,
	isShuffled,
	message,
	next,
	previous,
	REPEAT_REGISTRY,
	repeat,
	seek,
	togglePause,
	toggleShuffle,
	volume,
} from "@/state/player.ts";
import { theme } from "@/themes/themes.ts";

const PLAYER_BAR_HEIGHT = 1;
const PROGRESS_WIDTH = 20;
// Narrower terminals give the bar's columns to the title; the time still shows the position.
const PROGRESS_MIN_TERMINAL_WIDTH = 120;
const PROGRESS_DONE = "━";
const PROGRESS_LEFT = "─";
const PLAYING_ICON = "▶";
const PAUSED_ICON = "⏸";
const DETAIL_SEPARATOR = " · ";
const SEEK_STEP_SECONDS = 10;
const VOLUME_STEP = 0.05;
const PERCENT = 100;

type PlayerAction = keyof typeof PLAYER_KEYS;

const ACTIONS: Record<PlayerAction, () => void> = {
	togglePause,
	next,
	previous,
	seekBack: () => seek(-SEEK_STEP_SECONDS),
	seekForward: () => seek(SEEK_STEP_SECONDS),
	volumeDown: () => changeVolume(-VOLUME_STEP),
	volumeUp: () => changeVolume(VOLUME_STEP),
	shuffle: toggleShuffle,
	repeat: cycleRepeat,
};

const actionFor = (sequence: string) =>
	(Object.keys(PLAYER_KEYS) as PlayerAction[]).find((action) =>
		(PLAYER_KEYS[action] as readonly string[]).includes(sequence),
	);

const progress = (song: Child) => {
	const share = song.duration ? Math.min(elapsed() / song.duration, 1) : 0;
	const done = Math.round(share * PROGRESS_WIDTH);
	return {
		done: PROGRESS_DONE.repeat(done),
		left: PROGRESS_LEFT.repeat(PROGRESS_WIDTH - done),
	};
};

const status = () =>
	[
		isShuffled() ? translate("player.shuffle") : undefined,
		repeat() === "off" ? undefined : translate(REPEAT_REGISTRY[repeat()].label),
		translate("player.volume", { percent: Math.round(volume() * PERCENT) }),
	]
		.filter((part) => part !== undefined)
		.join(DETAIL_SEPARATOR);

// The song playing, on one line above the hints; the playback keys work while browsing.
export const PlayerBar = () => {
	const dimensions = useTerminalDimensions();
	const hasProgress = () => dimensions().width >= PROGRESS_MIN_TERMINAL_WIDTH;

	useKeyboard((key) => {
		const isBrowsing =
			components.sidebar.isFocused() || components.pane.isFocused();
		if (!isBrowsing || key.ctrl || key.meta || key.option) return;
		const action = actionFor(key.sequence);
		if (action === undefined) return;
		key.preventDefault();
		ACTIONS[action]();
	});

	const messageText = (key: Accessor<TextKey>) => (
		<text fg={theme.error} flexShrink={0} wrapMode="none">
			{translate(key())}
		</text>
	);

	return (
		<Show
			when={current()}
			fallback={
				<Show when={message()}>
					{(key: Accessor<TextKey>) => (
						<box height={PLAYER_BAR_HEIGHT} flexShrink={0} paddingX={1}>
							{messageText(key)}
						</box>
					)}
				</Show>
			}
		>
			{(song: Accessor<Child>) => (
				<box
					height={PLAYER_BAR_HEIGHT}
					flexShrink={0}
					flexDirection="row"
					gap={2}
					paddingX={1}
					backgroundColor={theme.bg}
				>
					<text fg={theme.accent} flexShrink={0}>
						{isPaused() ? PAUSED_ICON : PLAYING_ICON}
					</text>
					<text wrapMode="none" flexGrow={1} flexShrink={1}>
						<b style={{ fg: theme.fg }}>{song().title}</b>
						<span style={{ fg: theme.muted }}>
							{DETAIL_SEPARATOR}
							{song().artist ?? translate("songs.unknownArtist")}
						</span>
					</text>
					<text fg={theme.muted} flexShrink={0}>
						{formatPlayTime(Math.min(elapsed(), song().duration ?? 0))} /{" "}
						{formatPlayTime(song().duration ?? 0)}
					</text>
					<Show when={hasProgress()}>
						<text flexShrink={0}>
							<span style={{ fg: theme.accent }}>{progress(song()).done}</span>
							<span style={{ fg: theme.border }}>{progress(song()).left}</span>
						</text>
					</Show>
					<Show
						when={message()}
						fallback={
							<text fg={theme.muted} flexShrink={0}>
								{status()}
							</text>
						}
					>
						{messageText}
					</Show>
				</box>
			)}
		</Show>
	);
};
