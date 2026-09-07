import { createSignal } from "solid-js";

const COMPONENTS = {
	sidebar: { name: "Sidebar" },
	pane: { name: "Pane" },
} as const;

type Focus = keyof typeof COMPONENTS;

const [focus, setFocus] = createSignal<Focus>("sidebar");

const component = (key: Focus) => ({
	getName: () => COMPONENTS[key].name,
	isFocused: () => focus() === key,
	set: () => setFocus(key),
});

const components = Object.fromEntries(
	Object.keys(COMPONENTS).map((key) => [key, component(key as Focus)]),
) as { [K in Focus]: ReturnType<typeof component> };

export { components };
