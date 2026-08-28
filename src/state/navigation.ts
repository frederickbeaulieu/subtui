import { createSignal } from "solid-js";

import type { SongTab } from "@/subsonic/song.ts";

const SECTION_REGISTRY = {
	songs: { name: "Songs" },
	albums: { name: "Albums" },
	artists: { name: "Artists" },
	genres: { name: "Genres" },
} as const;

type Section = keyof typeof SECTION_REGISTRY;

export const SECTIONS = Object.keys(SECTION_REGISTRY) as Section[];

export const section = (key: Section) => ({
	getName: () => SECTION_REGISTRY[key].name,
	getDescription: () => "",
});

const FOCUS = ["sidebar", "pane"] as const;

type Focus = (typeof FOCUS)[number];

const [songsTab, setSongsTab] = createSignal<SongTab>("random");
const [focus, setFocus] = createSignal<Focus>("pane");

export { focus, setFocus, setSongsTab, songsTab };
