import { useRenderer } from "@opentui/solid";

import { shutDown } from "@/state/player.ts";

// The sound stops first, and the renderer restores the terminal (alternate screen, cursor,
// kitty modes) before the exit.
export const useQuit = () => {
	const renderer = useRenderer();
	return async () => {
		shutDown();
		renderer.destroy();
		await renderer.closed;
		process.exit(0);
	};
};
