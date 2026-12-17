import { useTerminalDimensions } from "@opentui/solid";
import { createEffect, createSignal } from "solid-js";

// One listener on the renderer for every cover: each listener of its own would warn past ten.
const [terminalSize, setTerminalSize] = createSignal("");

const useTrackTerminalSize = () => {
	const dimensions = useTerminalDimensions();
	createEffect(() =>
		setTerminalSize(`${dimensions().width}x${dimensions().height}`),
	);
};

export { terminalSize, useTrackTerminalSize };
