import { createSignal } from "solid-js";
import type { MessageKey } from "@/i18n/i18n.ts";
import { translate } from "@/i18n/i18n.ts";
import { SIDEBAR_WIDTH } from "@/lib/layout.ts";
import { components } from "@/state/navigation.ts";
import { theme } from "@/themes/themes.ts";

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
	<box
		border
		borderColor={sidebar.isFocused() ? theme.borderFocused : theme.border}
		titleColor={sidebar.isFocused() ? theme.titleFocused : theme.title}
		padding={1}
		title={translate("app.sidebarTitle")}
		width={SIDEBAR_WIDTH}
	>
		<select
			focused={sidebar.isFocused()}
			width="100%"
			flexGrow={1}
			showDescription={false}
			backgroundColor={theme.bg}
			focusedBackgroundColor={theme.bg}
			textColor={theme.fg}
			focusedTextColor={theme.fg}
			selectedBackgroundColor={
				sidebar.isFocused() ? theme.selectionBg : theme.selectionBgInactive
			}
			selectedTextColor={theme.selectionFg}
			options={SECTIONS.map((key) => ({
				name: translate(SECTION_REGISTRY[key].name),
				description: "",
			}))}
			onChange={(index) => setActiveSection(SECTIONS[index] ?? "home")}
			keyBindings={[
				{ name: "j", action: "move-down" },
				{ name: "k", action: "move-up" },
				{ name: "down", action: "move-down" },
				{ name: "up", action: "move-up" },
			]}
		/>
	</box>
);

export type { Section };
export { activeSection };
