import { translate } from "@/i18n/i18n.ts";
import {
	components,
	SECTIONS,
	section,
	setActiveSection,
} from "@/state/navigation.ts";
import { theme } from "@/themes/themes.ts";

const sidebar = components.sidebar;

export const Sidebar = () => (
	<box
		border
		borderColor={sidebar.isFocused() ? theme.borderFocused : theme.border}
		titleColor={sidebar.isFocused() ? theme.titleFocused : theme.title}
		padding={1}
		title={translate("app.sidebarTitle")}
		width={24}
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
				name: section(key).getName(),
				description: section(key).getDescription(),
			}))}
			onChange={(index) => setActiveSection(SECTIONS[index] ?? "songs")}
			keyBindings={[
				{ name: "j", action: "move-down" },
				{ name: "k", action: "move-up" },
				{ name: "down", action: "move-down" },
				{ name: "up", action: "move-up" },
			]}
		/>
	</box>
);
