import { useKeyboard } from "@opentui/solid";
import { type Accessor, createEffect, createSignal, type JSX } from "solid-js";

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
	const [items, setItems] = createSignal<T[]>([]);
	const [error, setError] = createSignal<string | null>(null);

	const load = async () => {
		setError(null);
		try {
			setItems(await props.load(props.tab()));
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		}
	};

	createEffect(() => {
		props.tab();
		void load();
	});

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
			{error() ? (
				<text fg={theme.error}>{error()}</text>
			) : items().length === 0 ? (
				<text fg={theme.muted}>{translate("app.loading")}</text>
			) : (
				props.renderList(items)
			)}
		</Panel>
	);
};
