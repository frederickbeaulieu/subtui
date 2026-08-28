import type { Child } from "subsonic-api";

type Props = {
	songs: Child[];
	focused?: boolean;
};

export const SongList = (props: Props) => (
	<select
		focused={props.focused}
		width="100%"
		flexGrow={1}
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
