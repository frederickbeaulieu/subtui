import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import type { Duplex } from "node:stream";

const MPV_PROGRAM = "mpv";
const IPC_DESCRIPTOR = 3;
const PERCENT = 100;
const SUCCESS = "success";
const MPV_ARGUMENTS = [
	"--idle=yes",
	"--no-terminal",
	"--vid=no",
	"--audio-display=no",
	"--gapless-audio=yes",
	// The next song, appended to the playlist, downloads before the current one ends.
	"--prefetch-playlist=yes",
	// mpv talks JSON over this descriptor, and quits when it closes: a crashed app cannot
	// leave music playing.
	`--input-ipc-client=fd://${IPC_DESCRIPTOR}`,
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
	// Between 0 and 1.
	volume: number;
	onEvent: (event: MpvEvent) => void;
	// mpv could not start, or stopped without being asked.
	onExit: () => void;
};

const isReply = (message: object): message is Reply => "request_id" in message;

// One mpv process, idle until a file is loaded, driven through its JSON IPC.
export const startMpv = (options: Options) => {
	const child = spawn(
		MPV_PROGRAM,
		[...MPV_ARGUMENTS, `--volume=${Math.round(options.volume * PERCENT)}`],
		{ stdio: ["ignore", "ignore", "ignore", "pipe"] },
	);
	// No process id: mpv did not start, likely not installed. The error event follows.
	if (child.pid === undefined) {
		child.once("error", () => undefined);
		throw new Error(MPV_PROGRAM);
	}
	const channel = child.stdio[IPC_DESCRIPTOR] as Duplex;
	const pending = new Map<number, Pending>();
	let lastRequest = 0;
	let isQuitting = false;

	const fail = () => {
		for (const request of pending.values()) {
			request.reject(new Error(MPV_PROGRAM));
		}
		pending.clear();
		if (!isQuitting) options.onExit();
		isQuitting = true;
	};

	child.once("error", fail);
	child.once("exit", fail);
	// A write after mpv is gone fails here; the exit above reports it.
	channel.on("error", () => undefined);
	createInterface({ input: channel }).on("line", (line) => {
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
			if (isQuitting) {
				reject(new Error(MPV_PROGRAM));
				return;
			}
			lastRequest++;
			pending.set(lastRequest, { resolve, reject });
			channel.write(
				`${JSON.stringify({ command: args, request_id: lastRequest })}\n`,
			);
		});

	const quit = () => {
		isQuitting = true;
		child.kill();
	};

	return { command, quit };
};

export type Mpv = ReturnType<typeof startMpv>;
export type { MpvEvent };
