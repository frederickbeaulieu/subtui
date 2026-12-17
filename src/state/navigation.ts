import { createSignal } from "solid-js";

const FOCUS_TARGETS = ["sidebar", "pane", "search"] as const;

type Focus = (typeof FOCUS_TARGETS)[number];

const [focus, setFocus] = createSignal<Focus>("sidebar");

const component = (key: Focus) => ({
	isFocused: () => focus() === key,
	set: () => setFocus(key),
});

const components = Object.fromEntries(
	FOCUS_TARGETS.map((key) => [key, component(key)]),
) as { [K in Focus]: ReturnType<typeof component> };

export { components };
