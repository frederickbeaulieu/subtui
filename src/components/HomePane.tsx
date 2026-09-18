import { useKeyboard } from "@opentui/solid";
import { createResource, createSignal, For } from "solid-js";
import type { AlbumID3 } from "subsonic-api";

import { AlbumGallery } from "@/components/AlbumGallery.tsx";
import type { MessageKey } from "@/i18n/i18n.ts";
import { translate } from "@/i18n/i18n.ts";
import { components } from "@/state/navigation.ts";
import { api } from "@/subsonic/api.ts";
import { theme } from "@/themes/themes.ts";

const PAGE_SIZE = 20;

const HOME_TABS_REGISTRY = {
	newest: {
		name: "tabs.home.newest.name",
		description: "tabs.home.newest.description",
		fetch: async (offset: number): Promise<AlbumID3[]> =>
			(
				await api.getAlbumList2({
					type: "newest",
					size: PAGE_SIZE,
					offset,
				})
			).albumList2.album ?? [],
	},
	recentlyPlayed: {
		name: "tabs.home.recentlyPlayed.name",
		description: "tabs.home.recentlyPlayed.description",
		fetch: async (offset: number): Promise<AlbumID3[]> =>
			(
				await api.getAlbumList2({
					type: "recent",
					size: PAGE_SIZE,
					offset,
				})
			).albumList2.album ?? [],
	},
} satisfies Record<
	string,
	{
		name: MessageKey;
		description: MessageKey;
		fetch: (offset: number) => Promise<AlbumID3[]>;
	}
>;

type HomeTab = keyof typeof HOME_TABS_REGISTRY;

const HOME_TABS = Object.keys(HOME_TABS_REGISTRY) as HomeTab[];

const [activeSection, setActiveSection] = createSignal<HomeTab>("newest");

const pane = components.pane;

const moveSection = (delta: number) => {
	const index = HOME_TABS.indexOf(activeSection());
	const next = HOME_TABS[index + delta];
	if (next !== undefined) setActiveSection(next);
};

const HomeSection = (props: { tab: HomeTab; active: boolean }) => {
	const [exhausted, setExhausted] = createSignal(false);
	const [loadingMore, setLoadingMore] = createSignal(false);
	const [albums, { mutate }] = createResource(async () => {
		const page = await HOME_TABS_REGISTRY[props.tab].fetch(0);
		if (page.length < PAGE_SIZE) setExhausted(true);
		return page;
	});

	const loadMore = async () => {
		if (loadingMore()) return;
		setLoadingMore(true);
		try {
			const current = albums() ?? [];
			const next = await HOME_TABS_REGISTRY[props.tab].fetch(current.length);
			if (next.length < PAGE_SIZE) setExhausted(true);
			mutate([...current, ...next]);
		} finally {
			setLoadingMore(false);
		}
	};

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
					active={props.active}
					onSeeMore={exhausted() ? undefined : () => void loadMore()}
				/>
			)}
		</box>
	);
};

export const HomePane = () => {
	useKeyboard((key) => {
		if (!pane.isFocused()) return;
		if (key.name === "j" || key.name === "down") moveSection(1);
		if (key.name === "k" || key.name === "up") moveSection(-1);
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
