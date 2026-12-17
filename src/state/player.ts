import { Audio, type AudioStream } from "@opentui/core";
import { clamp, shuffle } from "es-toolkit";
import { batch, createSignal } from "solid-js";
import type { Child } from "subsonic-api";

import type { MessageKey, TextKey } from "@/i18n/i18n.ts";
import { api } from "@/subsonic/api.ts";
import { openSongStream } from "@/subsonic/stream.ts";

const REPEAT_REGISTRY = {
	off: { label: "player.repeat.off" },
	all: { label: "player.repeat.all" },
	one: { label: "player.repeat.one" },
} satisfies Record<string, { label: MessageKey }>;

const POSITION_POLL_MS = 250;
// Seeks are applied once the key rests this long: holding . opens one stream, not one per
// repeat, each a transcode on the server.
const SEEK_SETTLE_MS = 150;
const MESSAGE_DURATION_MS = 5000;
// Previous restarts the song once it has played this long, as on most players.
const RESTART_AFTER_SECONDS = 3;
// Navidrome counts a play at half the song or 4 minutes, whichever comes first.
const SCROBBLE_SHARE = 0.5;
const SCROBBLE_MAX_SECONDS = 240;

type RepeatMode = keyof typeof REPEAT_REGISTRY;

const REPEAT_MODES = Object.keys(REPEAT_REGISTRY) as RepeatMode[];

const [queue, setQueue] = createSignal<Child[]>([]);
// The queue in the order it was given, kept beside the shuffled one so that unshuffling
// restores it.
const [unshuffledQueue, setUnshuffledQueue] = createSignal<Child[]>([]);
const [isShuffled, setShuffled] = createSignal(false);
const [index, setIndex] = createSignal(-1);
const [isPaused, setPaused] = createSignal(false);
const [elapsed, setElapsed] = createSignal(0);
const [volume, setVolume] = createSignal(1);
const [repeat, setRepeat] = createSignal<RepeatMode>("off");
const [message, setMessage] = createSignal<TextKey>();

let audio: Audio | undefined;
let stream: AudioStream | undefined;
let streamStart = 0;
let poll: ReturnType<typeof setInterval> | undefined;
let seekTimer: ReturnType<typeof setTimeout> | undefined;
let messageTimer: ReturnType<typeof setTimeout> | undefined;
// Each opened stream bumps it: an answer or event from an older stream is dropped.
let generation = 0;
let hasScrobbled = false;
let hasRetried = false;

const current = () => queue()[index()];

const engine = () => {
	if (audio === undefined) {
		audio = Audio.create({ autoStart: true });
		audio.setMasterVolume(volume());
	}
	return audio;
};

// A message on the player line, such as a skipped song or a play mode that found no songs.
const showMessage = (key: TextKey) => {
	setMessage(key);
	clearTimeout(messageTimer);
	messageTimer = setTimeout(() => setMessage(undefined), MESSAGE_DURATION_MS);
};

const closeStream = () => {
	generation++;
	stream?.dispose();
	stream = undefined;
	clearInterval(poll);
	clearTimeout(seekTimer);
	seekTimer = undefined;
};

const scrobble = (song: Child, isSubmission: boolean) =>
	api
		.scrobble({ id: song.id, submission: isSubmission })
		.catch(() => undefined);

const updateElapsed = () => {
	const song = current();
	const isSeeking = seekTimer !== undefined;
	if (stream === undefined || song === undefined || isPaused() || isSeeking) {
		return;
	}
	const stats = stream.getStats();
	const seconds = streamStart + Number(stats.framesPlayed) / stats.sampleRate;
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

const stop = () => {
	closeStream();
	batch(() => {
		setIndex(-1);
		setElapsed(0);
		setPaused(false);
	});
};

// Opens the song at a position of the queue from a whole second, keeping the pause state:
// a stream opened while the engine is stopped waits, buffered, for resume.
const startSong = async (position: number, seconds = 0) => {
	closeStream();
	const song = queue()[position];
	if (song === undefined) {
		stop();
		return;
	}
	batch(() => {
		setIndex(position);
		setElapsed(seconds);
		setMessage(undefined);
	});
	if (seconds === 0) {
		hasScrobbled = false;
		hasRetried = false;
		void scrobble(song, false);
	}
	const token = generation;
	try {
		const opened = await openSongStream(engine(), song, seconds);
		if (token !== generation) {
			opened.dispose();
			return;
		}
		stream = opened;
		streamStart = seconds;
		opened.once("ended", () => token === generation && advance(true));
		opened.once("error", () => token === generation && recover());
		poll = setInterval(updateElapsed, POSITION_POLL_MS);
	} catch {
		if (token === generation) recover();
	}
};

// A stream can break mid-song, for one after a long pause: it restarts once where it was,
// then the song is skipped.
const recover = () => {
	if (!hasRetried) {
		hasRetried = true;
		void startSong(index(), Math.floor(elapsed()));
		return;
	}
	advance(true);
	// After advance: starting the next song clears the previous message.
	showMessage("player.failed");
};

const advance = (isAutomatic: boolean) => {
	if (isAutomatic && repeat() === "one") {
		void startSong(index());
		return;
	}
	const next = index() + 1;
	if (next < queue().length) {
		void startSong(next);
		return;
	}
	if (repeat() !== "all" || queue().length === 0) {
		stop();
		return;
	}
	// Each lap of a shuffled queue gets a new order.
	if (isShuffled()) setQueue(shuffle(queue()));
	void startSong(0);
};

const resume = () => {
	engine().start();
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
	void startSong(isShuffled() ? 0 : start);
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
};

const jumpTo = (position: number) => {
	resume();
	void startSong(position);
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
	if (wasPlaying) void startSong(position);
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
	engine().stop();
	setPaused(true);
};

const next = () => {
	if (current() !== undefined) advance(false);
};

const previous = () => {
	if (current() === undefined) return;
	const position =
		elapsed() > RESTART_AFTER_SECONDS ? index() : Math.max(index() - 1, 0);
	void startSong(position);
};

const seek = (deltaSeconds: number) => {
	const song = current();
	if (song === undefined) return;
	const target = clamp(
		Math.floor(elapsed() + deltaSeconds),
		0,
		Math.max((song.duration ?? 0) - 1, 0),
	);
	setElapsed(target);
	clearTimeout(seekTimer);
	seekTimer = setTimeout(() => {
		seekTimer = undefined;
		void startSong(index(), target);
	}, SEEK_SETTLE_MS);
};

const changeVolume = (delta: number) => {
	const level = clamp(volume() + delta, 0, 1);
	setVolume(level);
	audio?.setMasterVolume(level);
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
};

const cycleRepeat = () =>
	setRepeat(
		(mode) =>
			REPEAT_MODES[(REPEAT_MODES.indexOf(mode) + 1) % REPEAT_MODES.length] ??
			"off",
	);

const shutDown = () => {
	closeStream();
	audio?.dispose();
	audio = undefined;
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
