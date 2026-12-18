import { createSignal } from "solid-js";

import type { TextKey } from "@/i18n/i18n.ts";

// jump is the letter after g: gA goes to the albums, ga to the artists.
const SECTION_REGISTRY = {
	home: { name: "sections.home.name", jump: "h" },
	songs: { name: "sections.songs.name", jump: "s" },
	albums: { name: "sections.albums.name", jump: "A" },
	artists: { name: "sections.artists.name", jump: "a" },
	genres: { name: "sections.genres.name", jump: "n" },
	years: { name: "sections.years.name", jump: "y" },
	playing: { name: "sections.playing.name", jump: "p" },
	queue: { name: "sections.queue.name", jump: "q" },
} satisfies Record<string, { name: TextKey; jump: string }>;

type Section = keyof typeof SECTION_REGISTRY;

const SECTIONS = Object.keys(SECTION_REGISTRY) as Section[];

const [activeSection, setActiveSection] = createSignal<Section>("albums");
// Where Now playing goes back to.
let sectionBefore: Section = "albums";

const goToSection = (section: Section) => {
	if (section === "playing" && activeSection() !== "playing") {
		sectionBefore = activeSection();
	}
	setActiveSection(section);
};

// The same key goes back to where it was opened from.
const toggleNowPlaying = () =>
	goToSection(activeSection() === "playing" ? sectionBefore : "playing");

const sectionForJump = (letter: string) =>
	SECTIONS.find((section) => SECTION_REGISTRY[section].jump === letter);

export type { Section };
export {
	activeSection,
	goToSection,
	SECTION_REGISTRY,
	SECTIONS,
	sectionForJump,
	toggleNowPlaying,
};
