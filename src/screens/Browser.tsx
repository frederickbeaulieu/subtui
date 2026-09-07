import { useKeyboard } from "@opentui/solid";
import { type Component, Show } from "solid-js";

import { AlbumPane, cycleAlbumTab } from "@/components/AlbumPane.tsx";
import { activeSection, type Section, Sidebar } from "@/components/Sidebar.tsx";
import { cycleSongTab, SongPane } from "@/components/SongPane.tsx";
import { components } from "@/state/navigation.ts";
import { theme } from "@/themes/themes.ts";

type Pane = {
	component: Component;
	cycleTab: (delta: number) => void;
};

const PANES: Partial<Record<Section, Pane>> = {
	songs: { component: SongPane, cycleTab: cycleSongTab },
	albums: { component: AlbumPane, cycleTab: cycleAlbumTab },
};

const cycleTab = (delta: number) => PANES[activeSection()]?.cycleTab(delta);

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
			<Show when={PANES[activeSection()]} keyed>
				{(pane: Pane) => <pane.component />}
			</Show>
		</box>
	);
};
