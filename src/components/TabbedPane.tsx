import { useKeyboard } from "@opentui/solid";
import {
	type Accessor,
	createResource,
	type JSX,
	Match,
	Switch,
} from "solid-js";

import { Panel } from "@/components/Panel.tsx";
import { TabBar } from "@/components/TabBar.tsx";
import { translate } from "@/i18n/i18n.ts";
import { adjacentItem } from "@/lib/collections.ts";
import { theme } from "@/themes/themes.ts";

type TabbedPaneProps<K extends string, T> = {
	title: string;
	tabs: readonly K[];
	tab: () => K;
	setTab: (key: K) => void;
	getName: (key: K) => string;
	focused: () => boolean;
	load: (key: K) => Promise<T[]>;
	renderList: (items: Accessor<T[]>) => JSX.Element;
};

export const TabbedPane = <K extends string, T>(
	props: TabbedPaneProps<K, T>,
) => {
	// A newer tab's request supersedes an older one: createResource drops the late answer.
	const [items] = createResource(props.tab, (key) => props.load(key));

	// Reading items() while the resource holds an error throws, so check the error first.
	const loadedItems = () => (items.error ? [] : (items() ?? []));

	const moveTab = (delta: number) => {
		const next = adjacentItem(props.tabs, props.tab(), delta);
		if (next !== undefined) props.setTab(next);
	};

	useKeyboard((key) => {
		if (key.shift && key.name === "h") moveTab(-1);
		if (key.shift && key.name === "l") moveTab(1);
	});

	return (
		<Panel title={props.title} focused={props.focused()} flexGrow={1}>
			<TabBar
				tabs={props.tabs}
				selected={props.tab}
				getName={props.getName}
				onSelect={props.setTab}
				focused={props.focused}
			/>
			<Switch fallback={props.renderList(loadedItems)}>
				<Match when={items.loading}>
					<text fg={theme.muted}>{translate("app.loading")}</text>
				</Match>
				<Match when={items.error}>
					{(error: Accessor<Error>) => (
						<text fg={theme.error}>{error().message}</text>
					)}
				</Match>
				<Match when={loadedItems().length === 0}>
					<text fg={theme.muted}>{translate("app.empty")}</text>
				</Match>
			</Switch>
		</Panel>
	);
};
