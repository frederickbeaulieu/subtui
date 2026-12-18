import { clamp, shuffle } from "es-toolkit";
import PQueue from "p-queue";
import { batch, createSignal } from "solid-js";
import type { Child } from "subsonic-api";

import type { MessageKey, TextKey } from "@/i18n/i18n.ts";
import { type Mpv, type MpvEvent, startMpv } from "@/mpv/client.ts";
import { api } from "@/subsonic/api.ts";

const REPEAT_REGISTRY = {
	off: { label: "player.repeat.off" },
	all: { label: "player.repeat.all" },
	one: { label: "player.repeat.one" },
} satisfies Record<string, { label: MessageKey }>;

// The file as stored: mpv plays every format, and seeks in it by byte range.
const STREAM_FORMAT = "raw";
const POSITION_POLL_MS = 250;
const MESSAGE_DURATION_MS = 5000;
// Previous restarts the song once it has played this long, as on most players.
const RESTART_AFTER_SECONDS = 3;
// Navidrome counts a play at half the song or 4 minutes, whichever comes first.
const SCROBBLE_SHARE = 0.5;
const SCROBBLE_MAX_SECONDS = 240;
const MAX_VOLUME = 100;
const PAUSE_OBSERVER = 1;

type RepeatMode = keyof typeof REPEAT_REGISTRY;

// The song appended to mpv's playlist behind the one playing, and where it is in the queue.
type Preload = { entry: number; position: number; song: Child };

const REPEAT_MODES = Object.keys(REPEAT_REGISTRY) as RepeatMode[];

const [queue, setQueue] = createSignal<Child[]>([]);
// The queue in the order it was given, kept beside the shuffled one so that unshuffling
// restores it.
const [unshuffledQueue, setUnshuffledQueue] = createSignal<Child[]>([]);
const [isShuffled, setShuffled] = createSignal(false);
const [index, setIndex] = createSignal(-1);
const [isPaused, setPaused] = createSignal(false);
const [elapsed, setElapsed] = createSignal(0);
// In percent.
const [volume, setVolume] = createSignal(MAX_VOLUME);
const [repeat, setRepeat] = createSignal<RepeatMode>("off");
const [message, setMessage] = createSignal<TextKey>();

let mpv: Mpv | undefined;
// mpv's playlist entry of the song playing.
let currentEntry: number | undefined;
let preloaded: Preload | undefined;
// Loads change mpv's playlist one at a time, in the order they were asked for.
const playlistQueue = new PQueue({ concurrency: 1 });
let poll: ReturnType<typeof setInterval> | undefined;
let messageTimer: ReturnType<typeof setTimeout> | undefined;
// From a seek until mpv plays from there: the position it reports meanwhile is the old one.
let isSeeking = false;
// Each song begun bumps it: an answer about an older song is dropped.
let generation = 0;
let hasScrobbled = false;
let hasRetried = false;

const current = () => queue()[index()];

// A message on the player line, such as a skipped song or a play mode that found no songs.
const showMessage = (key: TextKey) => {
	setMessage(key);
	clearTimeout(messageTimer);
	messageTimer = setTimeout(() => setMessage(undefined), MESSAGE_DURATION_MS);
};

const scrobble = (song: Child, isSubmission: boolean) =>
	api
		.scrobble({ id: song.id, submission: isSubmission })
		.catch(() => undefined);

const streamURL = (song: Child) =>
	api.streamURL({ id: song.id, format: STREAM_FORMAT });

const entryOf = (reply: unknown) =>
	(reply as { playlist_entry_id: number }).playlist_entry_id;

// What automatic advance plays after the current song, when it is known ahead: a shuffled
// queue gets a new order at the end of each lap.
const upcomingPosition = () => {
	if (repeat() === "one") return index();
	if (index() + 1 < queue().length) return index() + 1;
	if (repeat() === "all" && !isShuffled()) return 0;
	return undefined;
};

const updateElapsed = async () => {
	const song = current();
	if (mpv === undefined || song === undefined || isSeeking) return;
	const token = generation;
	const seconds = await mpv
		.command(["get_property", "time-pos"])
		.catch(() => undefined);
	if (token !== generation || isSeeking || typeof seconds !== "number") return;
	setElapsed(seconds);
	const threshold = Math.min(
		(song.duration ?? 0) * SCROBBLE_SHARE,
		SCROBBLE_MAX_SECONDS,
	);
	if (!hasScrobbled && seconds >= threshold) {
		hasScrobbled = true;
		void scrobble(song, true);
	}
};

// The song at a position of the queue becomes the one playing, loaded by the player or
// reached in mpv's playlist.
const beginSong = (position: number, seconds: number) => {
	generation++;
	isSeeking = false;
	batch(() => {
		setIndex(position);
		setElapsed(seconds);
		setMessage(undefined);
	});
	const song = queue()[position];
	if (seconds === 0 && song !== undefined) {
		hasScrobbled = false;
		hasRetried = false;
		void scrobble(song, false);
	}
	clearInterval(poll);
	poll = setInterval(() => void updateElapsed(), POSITION_POLL_MS);
};

const stop = () => {
	generation++;
	currentEntry = undefined;
	preloaded = undefined;
	clearInterval(poll);
	playlistQueue.clear();
	const player = mpv;
	void playlistQueue
		.add(() => player?.command(["stop"]))
		.catch(() => undefined);
	batch(() => {
		setIndex(-1);
		setElapsed(0);
		setPaused(false);
	});
};

// mpv's playlist holds the song playing and the one automatic advance plays next, so that
// the next starts without a gap.
const preload = async () => {
	const player = mpv;
	if (player === undefined || currentEntry === undefined) return;
	const position = upcomingPosition();
	const song = position === undefined ? undefined : queue()[position];
	if (preloaded?.position === position && preloaded?.song === song) return;
	const token = generation;
	preloaded = undefined;
	await player.command(["playlist-clear"]);
	if (position === undefined || song === undefined) return;
	const reply = await player.command([
		"loadfile",
		await streamURL(song),
		"append",
	]);
	if (token === generation)
		preloaded = { entry: entryOf(reply), position, song };
};

const syncPreload = () =>
	void playlistQueue.add(preload).catch(() => undefined);

// Loads the song at a position of the queue from a whole second, keeping the pause state.
const startSong = (position: number, seconds = 0) => {
	const song = queue()[position];
	if (song === undefined) {
		stop();
		return;
	}
	currentEntry = undefined;
	preloaded = undefined;
	beginSong(position, seconds);
	const token = generation;
	playlistQueue.clear();
	playlistQueue
		.add(async () => {
			const reply = await engine().command({
				name: "loadfile",
				url: await streamURL(song),
				flags: "replace",
				...(seconds > 0 ? { options: `start=${seconds}` } : {}),
			});
			if (token !== generation) return;
			currentEntry = entryOf(reply);
			await preload();
		})
		.catch(() => token === generation && recover());
};

// A song can fail to load or break mid-way: it restarts once where it was, then is skipped.
const recover = () => {
	if (!hasRetried) {
		startSong(index(), Math.floor(elapsed()));
		// After startSong: a song started from 0 s clears it.
		hasRetried = true;
		return;
	}
	advance(true);
	// After advance: starting the next song clears the previous message.
	showMessage("player.failed");
};

const advance = (isAutomatic: boolean) => {
	if (isAutomatic && repeat() === "one") {
		startSong(index());
		return;
	}
	const next = index() + 1;
	if (next < queue().length) {
		startSong(next);
		return;
	}
	if (repeat() !== "all" || queue().length === 0) {
		stop();
		return;
	}
	// Each lap of a shuffled queue gets a new order.
	if (isShuffled()) setQueue(shuffle(queue()));
	startSong(0);
};

const handleEvent = (event: MpvEvent) => {
	switch (event.event) {
		case "start-file": {
			const next = preloaded;
			if (next === undefined || event.playlist_entry_id !== next.entry) return;
			preloaded = undefined;
			currentEntry = next.entry;
			beginSong(next.position, 0);
			syncPreload();
			return;
		}
		case "end-file":
			if (event.playlist_entry_id !== currentEntry) return;
			if (event.reason === "error") {
				// mpv goes on to the preloaded song, which the reload replaces.
				preloaded = undefined;
				recover();
				return;
			}
			if (event.reason === "eof" && preloaded === undefined) advance(true);
			return;
		case "playback-restart":
			isSeeking = false;
			return;
		case "property-change":
			// Paused from outside too, such as the media keys.
			if (event.name === "pause" && typeof event.data === "boolean") {
				setPaused(event.data);
			}
			return;
	}
};

// Playback stops rather than retrying: every song would fail the same way.
const stopWithoutMpv = () => {
	mpv = undefined;
	stop();
	showMessage("player.noMpv");
};

const engine = () => {
	if (mpv !== undefined) return mpv;
	let started: Mpv;
	try {
		started = startMpv({
			volume: volume(),
			onEvent: handleEvent,
			onExit: () => mpv === started && stopWithoutMpv(),
		});
	} catch (error) {
		stopWithoutMpv();
		throw error;
	}
	mpv = started;
	void started
		.command(["observe_property", PAUSE_OBSERVER, "pause"])
		.catch(() => undefined);
	return started;
};

const setMpvPause = (isPausing: boolean) =>
	void mpv
		?.command(["set_property", "pause", isPausing])
		.catch(() => undefined);

const resume = () => {
	setMpvPause(false);
	setPaused(false);
};

const play = (songs: Child[], start = 0) => {
	const first = songs[start];
	if (first === undefined) return;
	batch(() => {
		setUnshuffledQueue(songs);
		setQueue(
			isShuffled()
				? [first, ...shuffle(songs.filter((_, at) => at !== start))]
				: songs,
		);
	});
	resume();
	startSong(isShuffled() ? 0 : start);
};

const enqueue = (songs: Child[]) => {
	if (current() === undefined) {
		play(songs);
		return;
	}
	batch(() => {
		setQueue((queued) => [...queued, ...songs]);
		setUnshuffledQueue((queued) => [...queued, ...songs]);
	});
	syncPreload();
};

// The playing song goes on, followed by these instead of the rest of the queue.
const continueWith = (songs: Child[]) => {
	const song = current();
	if (song === undefined) {
		play(songs);
		return;
	}
	batch(() => {
		setUnshuffledQueue([song, ...songs]);
		setQueue([song, ...(isShuffled() ? shuffle(songs) : songs)]);
		setIndex(0);
	});
	syncPreload();
};

const jumpTo = (position: number) => {
	resume();
	startSong(position);
};

const removeAt = (position: number) => {
	const song = queue()[position];
	if (song === undefined) return;
	const wasPlaying = position === index();
	batch(() => {
		setQueue((queued) => queued.filter((_, at) => at !== position));
		setUnshuffledQueue((queued) => queued.filter((other) => other !== song));
		if (position < index()) setIndex((at) => at - 1);
	});
	// The song after it now holds its place; stop() when there is none.
	if (wasPlaying) startSong(position);
	else syncPreload();
};

const clearQueue = () => {
	stop();
	batch(() => {
		setQueue([]);
		setUnshuffledQueue([]);
	});
};

const togglePause = () => {
	if (current() === undefined) return;
	if (isPaused()) {
		resume();
		return;
	}
	setMpvPause(true);
	setPaused(true);
};

const next = () => {
	if (current() !== undefined) advance(false);
};

const previous = () => {
	if (current() === undefined) return;
	const position =
		elapsed() > RESTART_AFTER_SECONDS ? index() : Math.max(index() - 1, 0);
	startSong(position);
};

const seek = (deltaSeconds: number) => {
	const song = current();
	const player = mpv;
	if (song === undefined || player === undefined) return;
	const target = clamp(
		elapsed() + deltaSeconds,
		0,
		Math.max((song.duration ?? 0) - 1, 0),
	);
	isSeeking = true;
	setElapsed(target);
	void player.command(["seek", target, "absolute"]).catch(() => {
		isSeeking = false;
	});
};

const changeVolume = (delta: number) => {
	const level = clamp(volume() + delta, 0, MAX_VOLUME);
	setVolume(level);
	void mpv?.command(["set_property", "volume", level]).catch(() => undefined);
};

// The playing song stays first; the rest of the queue is shuffled after it.
const toggleShuffle = () => {
	const song = current();
	batch(() => {
		if (isShuffled()) {
			setShuffled(false);
			setQueue(unshuffledQueue());
			if (song !== undefined) setIndex(unshuffledQueue().indexOf(song));
			return;
		}
		setShuffled(true);
		setUnshuffledQueue(queue());
		if (song === undefined) {
			setQueue(shuffle(queue()));
			return;
		}
		setQueue([song, ...shuffle(queue().filter((other) => other !== song))]);
		setIndex(0);
	});
	syncPreload();
};

const cycleRepeat = () => {
	setRepeat(
		(mode) =>
			REPEAT_MODES[(REPEAT_MODES.indexOf(mode) + 1) % REPEAT_MODES.length] ??
			"off",
	);
	syncPreload();
};

const shutDown = () => {
	clearInterval(poll);
	const player = mpv;
	mpv = undefined;
	player?.quit();
};

export {
	changeVolume,
	clearQueue,
	continueWith,
	current,
	cycleRepeat,
	elapsed,
	enqueue,
	index,
	isPaused,
	isShuffled,
	jumpTo,
	MAX_VOLUME,
	message,
	next,
	play,
	previous,
	queue,
	REPEAT_REGISTRY,
	removeAt,
	repeat,
	seek,
	showMessage,
	shutDown,
	togglePause,
	toggleShuffle,
	volume,
};
