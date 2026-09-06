import type { AlbumID3 } from "subsonic-api";

import { theme } from "@/themes/themes.ts";

type Props = {
	albums: AlbumID3[];
	focused?: boolean;
};

export const AlbumList = (props: Props) => (
	<select
		focused={props.focused}
		width="100%"
		flexGrow={1}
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
		options={props.albums.map((album) => ({
			name: album.name,
			description: album.artist ?? album.year?.toString() ?? "",
		}))}
		keyBindings={[
			{ name: "j", action: "move-down" },
			{ name: "k", action: "move-up" },
			{ name: "down", action: "move-down" },
			{ name: "up", action: "move-up" },
		]}
	/>
);
