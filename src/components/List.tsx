import { NEXT_KEYS, PREVIOUS_KEYS } from "@/lib/keys.ts";
import { theme } from "@/themes/themes.ts";

const KEY_BINDINGS = [
	...NEXT_KEYS.map((name) => ({ name, action: "move-down" as const })),
	...PREVIOUS_KEYS.map((name) => ({ name, action: "move-up" as const })),
];

type Option = { name: string; description: string };

type Props = {
	options: Option[];
	focused?: boolean;
	showDescription?: boolean;
	onChange?: (index: number) => void;
};

export const List = (props: Props) => (
	<select
		focused={props.focused}
		width="100%"
		flexGrow={1}
		showDescription={props.showDescription ?? true}
		backgroundColor={theme.bg}
		focusedBackgroundColor={theme.bg}
		textColor={theme.fg}
		focusedTextColor={theme.fg}
		selectedBackgroundColor={
			props.focused ? theme.selectionBg : theme.selectionBgInactive
		}
		selectedTextColor={theme.selectionFg}
		descriptionColor={theme.muted}
		selectedDescriptionColor={theme.muted}
		options={props.options}
		onChange={props.onChange}
		keyBindings={KEY_BINDINGS}
	/>
);
