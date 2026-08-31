import type { Child } from "subsonic-api";

import { theme } from "@/themes/themes.ts";

type Props = {
	songs: Child[];
	focused?: boolean;
};

export const SongList = (props: Props) => (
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
		options={props.songs.map((song) => ({
			name: song.title,
			description: song.artist ?? "Unknown",
		}))}
		keyBindings={[
			{ name: "j", action: "move-down" },
			{ name: "k", action: "move-up" },
			{ name: "down", action: "move-down" },
			{ name: "up", action: "move-up" },
		]}
	/>
);
