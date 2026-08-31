import { createSignal } from "solid-js";

import { translate } from "@/i18n/i18n.ts";
import type { SongTab } from "@/subsonic/song.ts";

const SECTION_REGISTRY = {
	songs: { name: "sections.songs.name" },
	albums: { name: "sections.albums.name" },
	artists: { name: "sections.artists.name" },
	genres: { name: "sections.genres.name" },
} as const;

const COMPONENTS = {
	sidebar: { name: "Sidebar" },
	pane: { name: "Pane" },
} as const;

type Section = keyof typeof SECTION_REGISTRY;
type Focus = keyof typeof COMPONENTS;

const [songsTab, setSongsTab] = createSignal<SongTab>("random");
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

export { components, SECTIONS, section, setSongsTab, songsTab };
