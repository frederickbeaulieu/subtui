import { CliRenderEvents } from "@opentui/core";
import { useRenderer } from "@opentui/solid";

import { shutDown } from "@/state/player.ts";

// A compiled binary's own code lives under this root: its argv then holds that path too.
const EMBEDDED_ROOT = "/$bunfs/";

let isRestarting = false;

// The command line that started subtui: bun index.tsx, or the binary alone.
const relaunchArguments = () =>
	Bun.main.startsWith(EMBEDDED_ROOT)
		? [process.execPath, ...process.argv.slice(2)]
		: process.argv;

// Every way out ends the renderer: q, :quit, and ctrl+c or a signal, which OpenTUI handles
// itself. The process exits then, or the connection to mpv and the position timer would
// keep it running behind a restored terminal. A restart replaces the process with a fresh
// one, which reads the account again and takes over mpv as any new subtui does.
export const useExitWithRenderer = () => {
	const renderer = useRenderer();
	renderer.once(CliRenderEvents.DESTROY, async () => {
		await shutDown();
		await renderer.closed;
		if (isRestarting) {
			process.execve?.(process.execPath, relaunchArguments(), process.env);
		}
		process.exit(0);
	});
};

export const useQuit = () => {
	const renderer = useRenderer();
	return () => renderer.destroy();
};

// After :login and :logout: the server client, its name and the covers are read once, at
// start.
export const useRestart = () => {
	const renderer = useRenderer();
	return () => {
		isRestarting = true;
		renderer.destroy();
	};
};
