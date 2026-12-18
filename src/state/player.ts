import { randomUUID } from "node:crypto";
import { clamp, shuffle } from "es-toolkit";
import PQueue from "p-queue";
import { batch, createSignal } from "solid-js";
import type { Child } from "subsonic-api";

import { MPV_SOCKET } from "@/config/config.ts";
import { type MessageKey, translate, translateCount } from "@/i18n/i18n.ts";
import { wrapIndex } from "@/lib/lists.ts";
import { tagsOf } from "@/lib/tags.ts";
import { connectMpv, type Mpv, type MpvEvent } from "@/mpv/client.ts";
import { showError, showMessage } from "@/state/messages.ts";
import { api } from "@/subsonic/api.ts";

// Each mode is mpv's own loop settings, so that it holds while no app is attached.
const REPEAT_REGISTRY = {
	off: { label: "player.repeat.off", loopFile: "no", loopPlaylist: "no" },
	all: { label: "player.repeat.all", loopFile: "no", loopPlaylist: "inf" },
	one: { label: "player.repeat.one", loopFile: "inf", loopPlaylist: "no" },
} satisfies Record<
	string,
	{ label: MessageKey; loopFile: string; loopPlaylist: string }
>;

// The file as stored: mpv plays every format, and seeks in it by byte range.
const STREAM_FORMAT = "raw";
const POSITION_POLL_MS = 250;
// Previous restarts the song once it has played this long, as on most players.
const RESTART_AFTER_SECONDS = 3;
// Navidrome counts a play at half the song or 4 minutes, whichever comes first.
const SCROBBLE_SHARE = 0.5;
const SCROBBLE_MAX_SECONDS = 240;
// Repeat one loops inside mpv, which reports no new song: the position falling back by
// more than this between two polls is the next play.
const LAP_DROP_SECONDS = 2;
const MAX_VOLUME = 100;
const PAUSE_OBSERVER = 1;
const OWNER_OBSERVER = 2;
// mpv keeps these for the app that attaches next: which app drives it, and the queue
// behind its playlist.
const OWNER_PROPERTY = "user-data/subtui/owner";
const QUEUE_PROPERTY = "user-data/subtui/queue";
const INSTANCE_ID = randomUUID();

const REPEAT_MODE = tagsOf(REPEAT_REGISTRY);

type RepeatMode = keyof typeof REPEAT_REGISTRY;

// The queue as mpv keeps it: order lists, in the order the songs were given, where each
// one stands in the queue.
type SavedQueue = { songs: Child[]; order: number[]; isShuffled: boolean };

type PlaylistEntry = { id: number };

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
const [repeat, setRepeat] = createSignal<RepeatMode>(REPEAT_MODE.off);

let mpv: Mpv | undefined;
// mpv's playlist holds the whole queue: the entry of each song, in queue order.
let entries: number[] = [];
// The entry mpv last started, and the one counted as a play: they differ until the
// entry is known, as the start can come before the reply that names it.
let startedEntry: number | undefined;
let countedEntry: number | undefined;
// The entry loaded again after a song failed: failing twice, it is skipped.
let retriedEntry: number | undefined;
// Commands that change mpv's playlist run one at a time, in the order they were asked for.
const commands = new PQueue({ concurrency: 1 });
let poll: ReturnType<typeof setInterval> | undefined;
// From a seek until mpv plays from there: the position it reports meanwhile is the old one.
let isSeeking = false;
// Each song shown bumps it: an answer about an older song is dropped.
let generation = 0;
let hasScrobbled = false;

const current = () => queue()[index()];

const scrobble = (song: Child, isSubmission: boolean) =>
	api
		.scrobble({ id: song.id, submission: isSubmission })
		.catch(() => undefined);

const scrobbleAt = (song: Child) =>
	Math.min((song.duration ?? 0) * SCROBBLE_SHARE, SCROBBLE_MAX_SECONDS);

const streamURL = (song: Child) =>
	api.streamURL({ id: song.id, format: STREAM_FORMAT });

const entryOf = (reply: unknown) =>
	(reply as { playlist_entry_id: number }).playlist_entry_id;

// Where each song stands in the queue; a song queued twice takes each place once.
const positionsIn = (songs: Child[], unshuffled: Child[]) => {
	const taken = new Set<number>();
	return unshuffled.map((song) => {
		const position = songs.findIndex(
			(other, at) => other === song && !taken.has(at),
		);
		taken.add(position);
		return position;
	});
};

const countPlay = (song: Child) => {
	hasScrobbled = false;
	void scrobble(song, false);
};

const updateElapsed = async () => {
	const song = current();
	if (mpv === undefined || song === undefined || isSeeking) return;
	const token = generation;
	const seconds = await mpv
		.command(["get_property", "time-pos"])
		.catch(() => undefined);
	if (token !== generation || isSeeking || typeof seconds !== "number") return;
	if (repeat() === REPEAT_MODE.one && seconds < elapsed() - LAP_DROP_SECONDS) {
		countPlay(song);
	}
	setElapsed(seconds);
	if (!hasScrobbled && seconds >= scrobbleAt(song)) {
		hasScrobbled = true;
		void scrobble(song, true);
	}
};

const showSong = (position: number, seconds: number) => {
	generation++;
	isSeeking = false;
	batch(() => {
		setIndex(position);
		setElapsed(seconds);
	});
	clearInterval(poll);
	poll = setInterval(() => void updateElapsed(), POSITION_POLL_MS);
};

// The song mpv started becomes the one playing once its place in the queue is known;
// a song that moved keeps playing at its new place.
const settle = () => {
	if (startedEntry === undefined) return;
	const position = entries.indexOf(startedEntry);
	const song = queue()[position];
	if (song === undefined) return;
	if (startedEntry === countedEntry) {
		setIndex(position);
		return;
	}
	countedEntry = startedEntry;
	showSong(position, 0);
	countPlay(song);
};

// Nothing plays: mpv quit, or another app took it.
const resetPlayback = () => {
	generation++;
	mpv = undefined;
	entries = [];
	startedEntry = undefined;
	countedEntry = undefined;
	clearInterval(poll);
	batch(() => {
		setIndex(-1);
		setElapsed(0);
		setPaused(false);
	});
};

const saveQueue = (player: Mpv) => {
	const saved: SavedQueue = {
		songs: queue(),
		order: positionsIn(queue(), unshuffledQueue()),
		isShuffled: isShuffled(),
	};
	return player.command([
		"set_property",
		QUEUE_PROPERTY,
		JSON.stringify(saved),
	]);
};

// mpv's playlist follows the queue as it is when this runs, so that changes queued behind
// one another end on the latest. Clearing it keeps the song mpv plays, which is the one
// at position; the rest of the queue is loaded again around it.
const rebuild = async (player: Mpv, position = index()) => {
	const songs = queue();
	await player.command(["playlist-clear"]);
	const kept = (await player.command(["get_property", "playlist"])) as
		| PlaylistEntry[]
		| undefined;
	const playing = kept?.[0]?.id;
	if (playing === undefined || songs[position] === undefined) return;
	const urls = await Promise.all(songs.map(streamURL));
	entries = await Promise.all(
		urls.map((url, at) =>
			at === position
				? playing
				: player.command(["loadfile", url, "append"]).then(entryOf),
		),
	);
	if (position > 0) await player.command(["playlist-move", 0, position + 1]);
	await saveQueue(player);
	settle();
};

const applyRepeat = async (player: Mpv) => {
	const mode = REPEAT_REGISTRY[repeat()];
	await player.command(["set_property", "loop-file", mode.loopFile]);
	await player.command(["set_property", "loop-playlist", mode.loopPlaylist]);
};

// mpv's playlist becomes the queue, playing from a position.
const loadQueue = async (player: Mpv, position: number) => {
	const song = queue()[position];
	if (song === undefined) return;
	await player.command(["loadfile", await streamURL(song), "replace"]);
	await applyRepeat(player);
	await rebuild(player, position);
};

const restore = async (player: Mpv) => {
	const read = (name: string) =>
		player.command(["get_property", name]).catch(() => undefined);
	const [saved, playlist, position, seconds, level, paused, loopFile, loop] =
		await Promise.all(
			[
				QUEUE_PROPERTY,
				"playlist",
				"playlist-pos",
				"time-pos",
				"volume",
				"pause",
				"loop-file",
				"loop-playlist",
			].map(read),
		);
	const ids = (playlist as PlaylistEntry[] | undefined)?.map(
		(entry) => entry.id,
	);
	const state =
		typeof saved === "string" ? (JSON.parse(saved) as SavedQueue) : undefined;
	if (typeof level === "number") setVolume(Math.round(level));
	if (state === undefined || ids?.length !== state.songs.length) return;
	entries = ids;
	batch(() => {
		setQueue(state.songs);
		setUnshuffledQueue(state.order.flatMap((at) => state.songs[at] ?? []));
		setShuffled(state.isShuffled);
		setRepeat(loopFile === "inf" ? "one" : loop === "inf" ? "all" : "off");
		setPaused(paused === true);
	});
	const song = typeof position === "number" ? state.songs[position] : undefined;
	if (song === undefined || typeof position !== "number") return;
	const elapsedSeconds = typeof seconds === "number" ? seconds : 0;
	startedEntry = ids[position];
	countedEntry = startedEntry;
	showSong(position, elapsedSeconds);
	// The app attached before took the play once it passed this point.
	hasScrobbled = elapsedSeconds >= scrobbleAt(song);
};

// A song that failed, to load or mid-way, plays again once from where it was, in place of
// its entry; mpv has gone on to the next song meanwhile.
const retry = async (player: Mpv, failed: number, seconds: number) => {
	const position = entries.indexOf(failed);
	const song = queue()[position];
	if (song === undefined) return;
	const reply = await player.command({
		name: "loadfile",
		url: await streamURL(song),
		flags: "insert-at",
		index: position,
		...(seconds > 0 ? { options: `start=${seconds}` } : {}),
	});
	retriedEntry = entryOf(reply);
	entries[position] = retriedEntry;
	await player.command(["playlist-remove", position + 1]);
	await player.command(["playlist-play-index", position]);
	settle();
};

// Another app took mpv: this one lets go and shows nothing playing.
const release = () => {
	// A queued start would take mpv back.
	commands.clear();
	mpv?.disconnect();
	resetPlayback();
	batch(() => {
		setQueue([]);
		setUnshuffledQueue([]);
	});
	showError(translate("player.elsewhere"));
};

const handleEvent = (event: MpvEvent) => {
	switch (event.event) {
		case "start-file":
			startedEntry = event.playlist_entry_id;
			settle();
			return;
		case "end-file": {
			const ended = event.playlist_entry_id;
			const seconds = ended === countedEntry ? Math.floor(elapsed()) : 0;
			// A restart of the same entry is a new play.
			if (ended === countedEntry) countedEntry = undefined;
			if (event.reason !== "error" || ended === undefined) return;
			if (ended === retriedEntry) {
				showError(translate("player.failed"));
				return;
			}
			run((player) => retry(player, ended, seconds));
			return;
		}
		case "playback-restart":
			isSeeking = false;
			return;
		case "property-change":
			// Paused from outside too, such as the media keys.
			if (event.name === "pause" && typeof event.data === "boolean") {
				setPaused(event.data);
			}
			if (event.name === OWNER_PROPERTY && event.data !== INSTANCE_ID) {
				release();
			}
			return;
	}
};

// Claims mpv before observing who owns it, so that the first owner seen is this app.
const connect = async (canStart: boolean) => {
	let player: Mpv | undefined;
	const connected = await connectMpv(
		{
			socket: MPV_SOCKET,
			volume: volume(),
			onEvent: handleEvent,
			onClose: () => {
				if (player !== undefined && player === mpv) resetPlayback();
			},
		},
		canStart,
	);
	if (connected === undefined) return undefined;
	player = connected.mpv;
	mpv = player;
	await player.command(["set_property", OWNER_PROPERTY, INSTANCE_ID]);
	await player.command(["observe_property", PAUSE_OBSERVER, "pause"]);
	await player.command(["observe_property", OWNER_OBSERVER, OWNER_PROPERTY]);
	return connected;
};

// mpv, started on first use. Playback stops rather than retrying when it cannot start:
// every song would fail the same way.
const ensureMpv = async () => {
	if (mpv !== undefined) return mpv;
	try {
		const connected = await connect(true);
		if (connected !== undefined && !connected.isNew) {
			const level = await connected.mpv.command(["get_property", "volume"]);
			if (typeof level === "number") setVolume(Math.round(level));
		}
		return connected?.mpv;
	} catch {
		resetPlayback();
		showError(translate("player.noMpv"));
		return undefined;
	}
};

const run = (task: (player: Mpv) => Promise<unknown>, canStart = false) =>
	void commands
		.add(async () => {
			const player = canStart ? await ensureMpv() : mpv;
			if (player !== undefined) await task(player);
		})
		.catch(() => undefined);

// The song at a position of the queue, from its start.
const startSong = (position: number) =>
	run(async (player) => {
		if (entries.length === queue().length) {
			await player.command(["playlist-play-index", position]);
			return;
		}
		await loadQueue(player, position);
	}, true);

const resume = () => {
	setPaused(false);
	run((player) => player.command(["set_property", "pause", false]));
};

// What mpv is already playing, from an app that quit or another one.
const reattach = () =>
	void commands
		.add(async () => {
			const connected = await connect(false);
			if (connected !== undefined && !connected.isNew) {
				await restore(connected.mpv);
			}
		})
		.catch(() => undefined);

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
	entries = [];
	resume();
	startSong(isShuffled() ? 0 : start);
};

const enqueue = (songs: Child[]) => {
	if (songs.length === 0) return;
	showMessage(
		translateCount(
			{ one: "player.added.one", other: "player.added.other" },
			songs.length,
		),
	);
	if (current() === undefined) {
		play(songs);
		return;
	}
	batch(() => {
		setQueue((queued) => [...queued, ...songs]);
		setUnshuffledQueue((queued) => [...queued, ...songs]);
	});
	run(rebuild);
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
	run(rebuild);
};

const jumpTo = (position: number) => {
	resume();
	startSong(position);
};

// The song after the removed ones takes the place of one that was playing; mpv stops after
// the last.
const removeBetween = (from: number, to: number) => {
	const removed = new Set(queue().slice(from, to + 1));
	if (removed.size === 0) return;
	const wasPlaying = index() >= from && index() <= to;
	batch(() => {
		setQueue((queued) => queued.filter((_, at) => at < from || at > to));
		setUnshuffledQueue((queued) => queued.filter((song) => !removed.has(song)));
		if (index() > to) setIndex((at) => at - (to - from + 1));
		else if (wasPlaying) setIndex(from);
	});
	const position = from;
	run(async (player) => {
		if (!wasPlaying) {
			await rebuild(player);
			return;
		}
		// Not playlist-remove: until mpv starts the next song it has no current one, and
		// the rebuild's clear would empty its playlist and end it.
		if (queue()[position] === undefined) await player.command(["stop"]);
		else await loadQueue(player, position);
	});
};

const clearQueue = () => {
	commands.clear();
	run(async (player) => {
		resetPlayback();
		await player.quit();
	});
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
	setPaused(true);
	run((player) => player.command(["set_property", "pause", true]));
};

// Past the last song without repeat, mpv ends and quits.
const next = () => {
	if (current() !== undefined) {
		run((player) => player.command(["playlist-next", "force"]));
	}
};

const previous = () => {
	if (current() === undefined) return;
	startSong(
		elapsed() > RESTART_AFTER_SECONDS ? index() : Math.max(index() - 1, 0),
	);
};

// To a time in the song, kept short of its end.
const seekTo = (seconds: number) => {
	const song = current();
	const player = mpv;
	if (song === undefined || player === undefined) return;
	const target = clamp(seconds, 0, Math.max((song.duration ?? 0) - 1, 0));
	isSeeking = true;
	setElapsed(target);
	void player.command(["seek", target, "absolute"]).catch(() => {
		isSeeking = false;
	});
};

const seek = (deltaSeconds: number) => seekTo(elapsed() + deltaSeconds);

// In percent, kept between silence and full.
const setVolumeLevel = (percent: number) => {
	const level = clamp(Math.round(percent), 0, MAX_VOLUME);
	setVolume(level);
	void mpv?.command(["set_property", "volume", level]).catch(() => undefined);
};

const changeVolume = (delta: number) => setVolumeLevel(volume() + delta);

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
	showMessage(
		translate(isShuffled() ? "player.shuffleOn" : "player.shuffleOff"),
	);
	run(rebuild);
};

const cycleRepeat = () => {
	setRepeat(
		(mode) =>
			REPEAT_MODES[
				wrapIndex(REPEAT_MODES.indexOf(mode) + 1, REPEAT_MODES.length)
			] ?? REPEAT_MODE.off,
	);
	showMessage(translate(REPEAT_REGISTRY[repeat()].label));
	run(applyRepeat);
};

// mpv plays on while it holds a song, even one this app did not start; one still waiting
// for its first song quits.
const shutDown = async () => {
	clearInterval(poll);
	await commands.onIdle();
	const player = mpv;
	mpv = undefined;
	if (player === undefined) return;
	const isIdle = await player
		.command(["get_property", "idle-active"])
		.catch(() => true);
	if (isIdle === true) await player.quit();
	else player.disconnect();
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
	next,
	play,
	previous,
	queue,
	REPEAT_MODE,
	REPEAT_REGISTRY,
	reattach,
	removeBetween,
	repeat,
	seek,
	seekTo,
	setVolumeLevel,
	shutDown,
	togglePause,
	toggleShuffle,
	volume,
};
