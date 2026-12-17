import { createSignal } from "solid-js";

import type { MessageKey } from "@/i18n/i18n.ts";

const SECTION_REGISTRY = {
	home: { name: "sections.home.name" },
	songs: { name: "sections.songs.name" },
	albums: { name: "sections.albums.name" },
	artists: { name: "sections.artists.name" },
	genres: { name: "sections.genres.name" },
	years: { name: "sections.years.name" },
	playing: { name: "sections.playing.name" },
	queue: { name: "sections.queue.name" },
} satisfies Record<string, { name: MessageKey }>;

type Section = keyof typeof SECTION_REGISTRY;

const SECTIONS = Object.keys(SECTION_REGISTRY) as Section[];

const [activeSection, setActiveSection] = createSignal<Section>("home");

export type { Section };
export { activeSection, SECTION_REGISTRY, SECTIONS, setActiveSection };
