import { useRenderer } from "@opentui/solid";

// The renderer restores the terminal (alternate screen, cursor, kitty modes) before the exit.
export const useQuit = () => {
	const renderer = useRenderer();
	return async () => {
		renderer.destroy();
		await renderer.closed;
		process.exit(0);
	};
};
