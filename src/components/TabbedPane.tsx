import { useKeyboard } from "@opentui/solid";
import {
	type Accessor,
	createResource,
	type JSX,
	Match,
	Show,
	Switch,
} from "solid-js";

import { Panel } from "@/components/Panel.tsx";
import { SearchInput } from "@/components/SearchInput.tsx";
import { TabBar } from "@/components/TabBar.tsx";
import { translate } from "@/i18n/i18n.ts";
import { adjacentItem } from "@/lib/collections.ts";
import { SEARCH_CHARACTER } from "@/lib/keys.ts";
import { components } from "@/state/navigation.ts";
import { theme } from "@/themes/themes.ts";

// Navidrome (0.65) answers a one-character search with nothing, whatever the library holds.
const SHORT_QUERY_LENGTH = 1;

type TabbedPaneProps<K extends string, T> = {
	title: string;
	tabs: readonly K[];
	tab: () => K;
	setTab: (key: K) => void;
	getName: (key: K) => string;
	focused: () => boolean;
	search?: {
		tab: K;
		query: Accessor<string>;
		setQuery: (query: string) => void;
	};
	load: (key: K) => Promise<T[]>;
	renderList: (items: Accessor<T[]>) => JSX.Element;
};

export const TabbedPane = <K extends string, T>(
	props: TabbedPaneProps<K, T>,
) => {
	const isSearchTab = () => props.tab() === props.search?.tab;
	const searchQuery = () => props.search?.query() ?? "";
	const isAwaitingQuery = () => isSearchTab() && searchQuery() === "";
	const isShortQuery = () =>
		isSearchTab() && searchQuery().length <= SHORT_QUERY_LENGTH;

	// The search tab asks nothing until a query is typed, then asks again for each new query.
	const request = () =>
		isAwaitingQuery()
			? undefined
			: { tab: props.tab(), query: isSearchTab() ? searchQuery() : "" };

	// A newer request supersedes an older one: createResource drops the late answer.
	const [items] = createResource(request, ({ tab }) => props.load(tab));

	// Reading items() while the resource holds an error throws, so check the error first.
	const loadedItems = () => (items.error ? [] : (items() ?? []));

	const moveTab = (delta: number) => {
		const next = adjacentItem(props.tabs, props.tab(), delta);
		if (next !== undefined) props.setTab(next);
	};

	useKeyboard((key) => {
		if (components.search.isFocused()) return;
		if (props.focused() && isSearchTab() && key.sequence === SEARCH_CHARACTER) {
			key.preventDefault();
			components.search.set();
			return;
		}
		if (key.shift && key.name === "h") moveTab(-1);
		if (key.shift && key.name === "l") moveTab(1);
	});

	return (
		<Panel
			title={props.title}
			focused={props.focused() || components.search.isFocused()}
			flexGrow={1}
		>
			<TabBar
				tabs={props.tabs}
				selected={props.tab}
				getName={props.getName}
				onSelect={props.setTab}
				focused={props.focused}
			/>
			<Show when={isSearchTab()}>
				<SearchInput
					query={searchQuery}
					setQuery={(query) => props.search?.setQuery(query)}
				/>
			</Show>
			<Switch fallback={props.renderList(loadedItems)}>
				<Match when={isAwaitingQuery()}>
					<text fg={theme.muted}>{translate("search.hint")}</text>
				</Match>
				<Match when={items.loading}>
					<text fg={theme.muted}>{translate("app.loading")}</text>
				</Match>
				<Match when={items.error}>
					{(error: Accessor<Error>) => (
						<text fg={theme.error}>{error().message}</text>
					)}
				</Match>
				<Match when={loadedItems().length === 0}>
					<text fg={theme.muted}>
						{translate(isShortQuery() ? "search.tooShort" : "app.empty")}
					</text>
				</Match>
			</Switch>
		</Panel>
	);
};
