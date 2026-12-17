import { List } from "@/components/List.tsx";
import { Panel } from "@/components/Panel.tsx";
import { translate } from "@/i18n/i18n.ts";
import { SIDEBAR_WIDTH } from "@/lib/layout.ts";
import { HINTS, registerHints } from "@/state/hints.ts";
import { components } from "@/state/navigation.ts";
import {
	activeSection,
	SECTION_REGISTRY,
	SECTIONS,
	setActiveSection,
} from "@/state/sections.ts";

const sidebar = components.sidebar;

export const Sidebar = () => {
	registerHints({
		isActive: sidebar.isFocused,
		hints: () => [HINTS.navigate, HINTS.pane],
	});

	return (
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
				selectedIndex={SECTIONS.indexOf(activeSection())}
				onChange={(index) => setActiveSection(SECTIONS[index] ?? "home")}
			/>
		</Panel>
	);
};
