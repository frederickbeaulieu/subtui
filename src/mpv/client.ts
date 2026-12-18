import { spawn } from "node:child_process";
import { mkdir, rm } from "node:fs/promises";
import { createConnection, type Socket } from "node:net";
import { dirname } from "node:path";
import { createInterface } from "node:readline";
import { delay } from "es-toolkit";

const MPV_PROGRAM = "mpv";
const SUCCESS = "success";
const CONNECT_ATTEMPTS = 100;
const CONNECT_INTERVAL_MS = 50;
const MPV_ARGUMENTS = [
	// mpv waits for its first song, then quits once its playlist ends or is stopped: it
	// never lingers with nothing to play.
	"--idle=once",
	"--no-terminal",
	"--vid=no",
	"--audio-display=no",
	"--gapless-audio=yes",
	// The next song downloads before the current one ends.
	"--prefetch-playlist=yes",
];

// The fields of mpv's events that the player reads; see "JSON IPC" in mpv's manual.
type MpvEvent = {
	event: string;
	reason?: string;
	playlist_entry_id?: number;
	name?: string;
	data?: unknown;
};

type Reply = { request_id: number; error: string; data?: unknown };

type Pending = {
	resolve: (data: unknown) => void;
	reject: (error: Error) => void;
};

type Options = {
	socket: string;
	// In percent, as mpv takes it; for an mpv this call starts.
	volume: number;
	onEvent: (event: MpvEvent) => void;
	// mpv quit or crashed; not after disconnect or quit.
	onClose: () => void;
};

const isReply = (message: object): message is Reply => "request_id" in message;

const tryConnect = (path: string) =>
	new Promise<Socket | undefined>((resolve) => {
		const socket = createConnection(path);
		socket.once("connect", () => resolve(socket));
		socket.once("error", () => resolve(undefined));
	});

// Detached: mpv plays on after the app quits, and a closed terminal does not stop it.
const spawnMpv = async (options: Options) => {
	await mkdir(dirname(options.socket), { recursive: true });
	// The socket file of an mpv that crashed refuses connections and blocks a new one.
	await rm(options.socket, { force: true });
	const child = spawn(
		MPV_PROGRAM,
		[
			...MPV_ARGUMENTS,
			`--volume=${options.volume}`,
			`--input-ipc-server=${options.socket}`,
		],
		{ detached: true, stdio: "ignore" },
	);
	// Without a process id mpv did not start, likely not installed; its error event follows.
	child.once("error", () => undefined);
	if (child.pid === undefined) throw new Error(MPV_PROGRAM);
	child.unref();
	for (let attempt = 0; attempt < CONNECT_ATTEMPTS; attempt++) {
		if (child.exitCode !== null) break;
		const socket = await tryConnect(options.socket);
		if (socket !== undefined) return socket;
		await delay(CONNECT_INTERVAL_MS);
	}
	throw new Error(MPV_PROGRAM);
};

// mpv's JSON IPC over its socket.
const drive = (socket: Socket, options: Options) => {
	const pending = new Map<number, Pending>();
	let lastRequest = 0;
	let isLeaving = false;

	socket.on("error", () => undefined);
	socket.once("close", () => {
		for (const request of pending.values()) {
			request.reject(new Error(MPV_PROGRAM));
		}
		pending.clear();
		if (!isLeaving) options.onClose();
		isLeaving = true;
	});
	createInterface({ input: socket }).on("line", (line) => {
		const message = JSON.parse(line) as MpvEvent | Reply;
		if (!isReply(message)) {
			options.onEvent(message);
			return;
		}
		const request = pending.get(message.request_id);
		pending.delete(message.request_id);
		if (message.error === SUCCESS) request?.resolve(message.data);
		else request?.reject(new Error(message.error));
	});

	// A command as a list (["seek", 10, "absolute"]) or with named arguments
	// ({ name: "loadfile", url }); resolves to its data, rejects with mpv's error.
	const command = (args: unknown[] | Record<string, unknown>) =>
		new Promise<unknown>((resolve, reject) => {
			if (isLeaving) {
				reject(new Error(MPV_PROGRAM));
				return;
			}
			lastRequest++;
			pending.set(lastRequest, { resolve, reject });
			socket.write(
				`${JSON.stringify({ command: args, request_id: lastRequest })}\n`,
			);
		});

	// mpv plays on without the app.
	const disconnect = () => {
		isLeaving = true;
		socket.end();
	};

	const quit = async () => {
		await command(["quit"]).catch(() => undefined);
		disconnect();
	};

	return { command, disconnect, quit };
};

// The mpv listening at the socket, else, when canStart, a new one: isNew tells which.
export const connectMpv = async (options: Options, canStart: boolean) => {
	const running = await tryConnect(options.socket);
	if (running !== undefined) {
		return { mpv: drive(running, options), isNew: false };
	}
	if (!canStart) return undefined;
	return { mpv: drive(await spawnMpv(options), options), isNew: true };
};

export type Mpv = ReturnType<typeof drive>;
export type { MpvEvent };
