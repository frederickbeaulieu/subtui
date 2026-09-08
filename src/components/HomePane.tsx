import { useKeyboard } from "@opentui/solid";
import { createResource, createSignal, For } from "solid-js";
import type { AlbumID3 } from "subsonic-api";

import { AlbumGallery } from "@/components/AlbumGallery.tsx";
import type { MessageKey } from "@/i18n/i18n.ts";
import { translate } from "@/i18n/i18n.ts";
import { components } from "@/state/navigation.ts";
import { api } from "@/subsonic/api.ts";
import { theme } from "@/themes/themes.ts";

const HOME_TABS_REGISTRY = {
	newest: {
		name: "tabs.home.newest.name",
		description: "tabs.home.newest.description",
		fetch: async (): Promise<AlbumID3[]> =>
			(await api.getAlbumList2({ type: "newest", size: 20 })).albumList2
				.album ?? [],
	},
	recentlyPlayed: {
		name: "tabs.home.recentlyPlayed.name",
		description: "tabs.home.recentlyPlayed.description",
		fetch: async (): Promise<AlbumID3[]> =>
			(await api.getAlbumList2({ type: "recent", size: 20 })).albumList2
				.album ?? [],
	},
} satisfies Record<
	string,
	{
		name: MessageKey;
		description: MessageKey;
		fetch: () => Promise<AlbumID3[]>;
	}
>;

type HomeTab = keyof typeof HOME_TABS_REGISTRY;

const HOME_TABS = Object.keys(HOME_TABS_REGISTRY) as HomeTab[];

const [activeSection, setActiveSection] = createSignal<HomeTab>("newest");

const pane = components.pane;

const cycleSection = (delta: number) => {
	const index = HOME_TABS.indexOf(activeSection());
	setActiveSection(
		HOME_TABS[(index + delta + HOME_TABS.length) % HOME_TABS.length] ??
			"newest",
	);
};

const HomeSection = (props: { tab: HomeTab; active: boolean }) => {
	const [albums] = createResource(() => HOME_TABS_REGISTRY[props.tab].fetch());
	const active = () => props.active && pane.isFocused();

	return (
		<box flexDirection="column" width="100%">
			<box
				width="100%"
				height={1}
				paddingX={1}
				backgroundColor={
					props.active
						? active()
							? theme.tabActiveBg
							: theme.tabActiveBgInactive
						: theme.bg
				}
			>
				<text
					fg={
						props.active
							? active()
								? theme.tabActiveFg
								: theme.tabActiveFgInactive
							: theme.muted
					}
				>
					{translate(HOME_TABS_REGISTRY[props.tab].name)}
				</text>
			</box>
			{albums.loading ? (
				<text fg={theme.muted}>{translate("app.loading")}</text>
			) : (
				<AlbumGallery
					albums={albums() ?? []}
					focused={props.active && pane.isFocused()}
				/>
			)}
		</box>
	);
};

export const HomePane = () => {
	useKeyboard((key) => {
		if (!pane.isFocused()) return;
		if (key.name === "j" || key.name === "down") cycleSection(1);
		if (key.name === "k" || key.name === "up") cycleSection(-1);
	});

	return (
		<box
			border
			borderColor={pane.isFocused() ? theme.borderFocused : theme.border}
			titleColor={pane.isFocused() ? theme.titleFocused : theme.title}
			padding={1}
			title={translate("sections.home.name")}
			flexGrow={1}
		>
			<For each={HOME_TABS}>
				{(tab) => <HomeSection tab={tab} active={activeSection() === tab} />}
			</For>
		</box>
	);
};
