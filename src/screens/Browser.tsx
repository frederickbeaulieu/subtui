import { useKeyboard } from "@opentui/solid";
import { type Component, Show } from "solid-js";

import { AlbumPane } from "@/components/panes/Album.tsx";
import { ArtistPane } from "@/components/panes/Artist.tsx";
import { GenrePane } from "@/components/panes/Genre.tsx";
import { HomePane } from "@/components/panes/Home.tsx";
import { NowPlayingPane } from "@/components/panes/NowPlaying.tsx";
import { QueuePane } from "@/components/panes/Queue.tsx";
import { SongPane } from "@/components/panes/Song.tsx";
import { YearPane } from "@/components/panes/Year.tsx";
import { Sidebar } from "@/components/Sidebar.tsx";
import { BACK_KEY, NOW_PLAYING_CHARACTER, QUIT_KEY } from "@/lib/keys.ts";
import { GAP_WIDTH } from "@/lib/layout.ts";
import { useQuit } from "@/lib/quit.ts";
import { components, goBack } from "@/state/navigation.ts";
import {
	activeSection,
	type Section,
	setActiveSection,
} from "@/state/sections.ts";
import { theme } from "@/themes/themes.ts";

const PANES: Partial<Record<Section, Component>> = {
	home: HomePane,
	songs: SongPane,
	albums: AlbumPane,
	artists: ArtistPane,
	genres: GenrePane,
	years: YearPane,
	playing: NowPlayingPane,
	queue: QueuePane,
};

export const Browser = () => {
	const quit = useQuit();
	let sectionBefore: Section = "home";

	// The same key goes back to where it was opened from.
	const toggleNowPlaying = () => {
		if (activeSection() === "playing") {
			setActiveSection(sectionBefore);
			return;
		}
		sectionBefore = activeSection();
		setActiveSection("playing");
		components.pane.set();
	};

	useKeyboard((key) => {
		const isBrowsing =
			components.sidebar.isFocused() || components.pane.isFocused();
		if (isBrowsing && key.name === QUIT_KEY && !key.ctrl && !key.shift) {
			void quit();
		}
		if (isBrowsing && key.sequence === NOW_PLAYING_CHARACTER) {
			key.preventDefault();
			toggleNowPlaying();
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
