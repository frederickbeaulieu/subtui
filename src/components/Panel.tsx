import type { JSX } from "solid-js";

import { PANEL_PADDING } from "@/lib/layout.ts";
import { theme } from "@/themes/themes.ts";

type Props = {
	title: string;
	focused: boolean;
	width?: number;
	flexGrow?: number;
	children: JSX.Element;
};

export const Panel = (props: Props) => (
	<box
		border
		borderColor={props.focused ? theme.borderFocused : theme.border}
		titleColor={props.focused ? theme.titleFocused : theme.title}
		padding={PANEL_PADDING}
		title={props.title}
		width={props.width}
		flexGrow={props.flexGrow}
	>
		{props.children}
	</box>
);
