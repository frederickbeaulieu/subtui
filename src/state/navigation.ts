import { createSignal } from "solid-js";

import { translate } from "@/i18n/i18n.ts";

const SECTION_REGISTRY = {
	songs: { name: "sections.songs.name" },
	albums: { name: "sections.albums.name" },
	artists: { name: "sections.artists.name" },
	genres: { name: "sections.genres.name" },
	years: { name: "sections.years.name" },
} as const;

const COMPONENTS = {
	sidebar: { name: "Sidebar" },
	pane: { name: "Pane" },
} as const;

type Section = keyof typeof SECTION_REGISTRY;
type Focus = keyof typeof COMPONENTS;

const [activeSection, setActiveSection] = createSignal<Section>("songs");
const [focus, setFocus] = createSignal<Focus>("pane");

const section = (key: Section) => ({
	getName: () => translate(SECTION_REGISTRY[key].name),
	getDescription: () => "",
});

const component = (key: Focus) => ({
	getName: () => COMPONENTS[key].name,
	isFocused: () => focus() === key,
	set: () => setFocus(key),
});

const SECTIONS = Object.keys(SECTION_REGISTRY) as Section[];

const components = Object.fromEntries(
	Object.keys(COMPONENTS).map((key) => [key, component(key as Focus)]),
) as { [K in Focus]: ReturnType<typeof component> };

export { activeSection, components, SECTIONS, section, setActiveSection };
