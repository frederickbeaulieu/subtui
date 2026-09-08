import { translate } from "@/i18n/i18n.ts";
import { components } from "@/state/navigation.ts";
import { theme } from "@/themes/themes.ts";

const pane = components.pane;

export const HomePane = () => (
	<box
		border
		borderColor={pane.isFocused() ? theme.borderFocused : theme.border}
		titleColor={pane.isFocused() ? theme.titleFocused : theme.title}
		padding={1}
		title={translate("sections.home.name")}
		flexGrow={1}
	/>
);
