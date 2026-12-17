import { useKeyboard } from "@opentui/solid";
import { type Component, Show } from "solid-js";

import { AlbumPane } from "@/components/AlbumPane.tsx";
import { ArtistPane } from "@/components/ArtistPane.tsx";
import { GenrePane } from "@/components/GenrePane.tsx";
import { HomePane } from "@/components/HomePane.tsx";
import { QueuePane } from "@/components/QueuePane.tsx";
import { Sidebar } from "@/components/Sidebar.tsx";
import { SongPane } from "@/components/SongPane.tsx";
import { YearPane } from "@/components/YearPane.tsx";
import { BACK_KEY, QUIT_KEY } from "@/lib/keys.ts";
import { GAP_WIDTH } from "@/lib/layout.ts";
import { useQuit } from "@/lib/quit.ts";
import { components, goBack } from "@/state/navigation.ts";
import { activeSection, type Section } from "@/state/sections.ts";
import { theme } from "@/themes/themes.ts";

const PANES: Partial<Record<Section, Component>> = {
	home: HomePane,
	songs: SongPane,
	albums: AlbumPane,
	artists: ArtistPane,
	genres: GenrePane,
	years: YearPane,
	queue: QueuePane,
};

export const Browser = () => {
	const quit = useQuit();

	useKeyboard((key) => {
		const isBrowsing =
			components.sidebar.isFocused() || components.pane.isFocused();
		if (isBrowsing && key.name === QUIT_KEY && !key.ctrl && !key.shift) {
			void quit();
		}
		if (key.ctrl && key.name === "h") components.sidebar.set();
		if (key.ctrl && key.name === "l") components.pane.set();
		if (components.pane.isFocused() && key.name === BACK_KEY) goBack();
	});

	return (
		<box
			flexDirection="row"
			gap={GAP_WIDTH}
			flexGrow={1}
			backgroundColor={theme.bg}
		>
			<Sidebar />
			<Show when={PANES[activeSection()]} keyed>
				{(Pane: Component) => <Pane />}
			</Show>
		</box>
	);
};
