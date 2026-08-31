import { useKeyboard } from "@opentui/solid";

import { Sidebar } from "@/components/Sidebar.tsx";
import { SongPane } from "@/components/SongPane.tsx";
import { components, setSongsTab, songsTab } from "@/state/navigation.ts";
import { SONG_TABS } from "@/subsonic/song.ts";
import { theme } from "@/themes/themes.ts";

export const Browser = () => {
	useKeyboard((key) => {
		if (key.shift && key.name === "h") {
			const index = SONG_TABS.indexOf(songsTab());
			setSongsTab(
				SONG_TABS[(index - 1 + SONG_TABS.length) % SONG_TABS.length] ??
					"random",
			);
		}
		if (key.shift && key.name === "l") {
			const index = SONG_TABS.indexOf(songsTab());
			setSongsTab(SONG_TABS[(index + 1) % SONG_TABS.length] ?? "random");
		}
		if (key.ctrl && key.name === "h") components.sidebar.set();
		if (key.ctrl && key.name === "l") components.pane.set();
	});

	return (
		<box flexDirection="row" gap={1} height="100%" backgroundColor={theme.bg}>
			<Sidebar />
			<SongPane />
		</box>
	);
};
