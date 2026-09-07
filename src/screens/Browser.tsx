import { useKeyboard } from "@opentui/solid";

import { AlbumPane, cycleAlbumTab } from "@/components/AlbumPane.tsx";
import { activeSection, Sidebar } from "@/components/Sidebar.tsx";
import { cycleSongTab, SongPane } from "@/components/SongPane.tsx";
import { components } from "@/state/navigation.ts";
import { theme } from "@/themes/themes.ts";

const cycleTab = (delta: number) =>
	activeSection() === "albums" ? cycleAlbumTab(delta) : cycleSongTab(delta);

export const Browser = () => {
	useKeyboard((key) => {
		if (key.shift && key.name === "h") cycleTab(-1);
		if (key.shift && key.name === "l") cycleTab(1);
		if (key.ctrl && key.name === "h") components.sidebar.set();
		if (key.ctrl && key.name === "l") components.pane.set();
	});

	return (
		<box flexDirection="row" gap={1} height="100%" backgroundColor={theme.bg}>
			<Sidebar />
			{activeSection() === "albums" ? <AlbumPane /> : <SongPane />}
		</box>
	);
};
