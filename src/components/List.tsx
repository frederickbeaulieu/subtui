import { theme } from "@/themes/themes.ts";

type Option = { name: string; description: string };

type Props = {
	options: Option[];
	focused?: boolean;
	showDescription?: boolean;
	selectedIndex?: number;
	onChange?: (index: number) => void;
	onSelect?: (index: number) => void;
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
		selectedIndex={props.selectedIndex ?? 0}
		onChange={props.onChange}
		onSelect={props.onSelect}
	/>
);
