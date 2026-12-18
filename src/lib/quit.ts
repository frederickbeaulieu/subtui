import { CliRenderEvents } from "@opentui/core";
import { useRenderer } from "@opentui/solid";

import { shutDown } from "@/state/player.ts";

// Every way out ends the renderer: q, :quit, and ctrl+c or a signal, which OpenTUI handles
// itself. The process exits then, or the connection to mpv and the position timer would
// keep it running behind a restored terminal.
export const useExitWithRenderer = () => {
	const renderer = useRenderer();
	renderer.once(CliRenderEvents.DESTROY, async () => {
		await shutDown();
		await renderer.closed;
		process.exit(0);
	});
};

export const useQuit = () => {
	const renderer = useRenderer();
	return () => renderer.destroy();
};
