import { createSignal, onCleanup } from "solid-js";

const FOCUS_TARGETS = ["sidebar", "pane", "search", "command"] as const;

type Focus = (typeof FOCUS_TARGETS)[number];

const [focus, setFocus] = createSignal<Focus>("sidebar");

const component = (key: Focus) => ({
	isFocused: () => focus() === key,
	set: () => setFocus(key),
});

const components = Object.fromEntries(
	FOCUS_TARGETS.map((key) => [key, component(key)]),
) as { [K in Focus]: ReturnType<typeof component> };

export { components, type Focus, focus };

// Each open level (an artist, an album) registers how to close itself; Back closes the innermost.
const backHandlers: (() => void)[] = [];

const registerBack = (handler: () => void) => {
	backHandlers.push(handler);
	onCleanup(() => {
		const index = backHandlers.lastIndexOf(handler);
		if (index !== -1) backHandlers.splice(index, 1);
	});
};

const goBack = () => backHandlers.at(-1)?.();

export { goBack, registerBack };
