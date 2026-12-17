import { createSignal } from "solid-js";
import { List } from "@/components/List.tsx";
import { Panel } from "@/components/Panel.tsx";
import type { MessageKey } from "@/i18n/i18n.ts";
import { translate } from "@/i18n/i18n.ts";
import { SIDEBAR_WIDTH } from "@/lib/layout.ts";
import { components } from "@/state/navigation.ts";

const SECTION_REGISTRY = {
	home: { name: "sections.home.name" },
	songs: { name: "sections.songs.name" },
	albums: { name: "sections.albums.name" },
	artists: { name: "sections.artists.name" },
	genres: { name: "sections.genres.name" },
	years: { name: "sections.years.name" },
} satisfies Record<string, { name: MessageKey }>;

type Section = keyof typeof SECTION_REGISTRY;

const SECTIONS = Object.keys(SECTION_REGISTRY) as Section[];

const [activeSection, setActiveSection] = createSignal<Section>("home");

const sidebar = components.sidebar;

export const Sidebar = () => (
	<Panel
		title={translate("app.sidebarTitle")}
		focused={sidebar.isFocused()}
		width={SIDEBAR_WIDTH}
	>
		<List
			focused={sidebar.isFocused()}
			showDescription={false}
			options={SECTIONS.map((key) => ({
				name: translate(SECTION_REGISTRY[key].name),
				description: "",
			}))}
			onChange={(index) => setActiveSection(SECTIONS[index] ?? "home")}
		/>
	</Panel>
);

export type { Section };
export { activeSection };
