import { useKeyboard } from "@opentui/solid";
import { type Accessor, createEffect, createSignal, type JSX } from "solid-js";

import { TabBar } from "@/components/TabBar.tsx";
import { translate } from "@/i18n/i18n.ts";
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

	const cycleTab = (delta: number) => {
		const index = props.tabs.indexOf(props.tab());
		const next =
			props.tabs[(index + delta + props.tabs.length) % props.tabs.length];
		if (next !== undefined) props.setTab(next);
	};

	useKeyboard((key) => {
		if (key.shift && key.name === "h") cycleTab(-1);
		if (key.shift && key.name === "l") cycleTab(1);
	});

	return (
		<box
			border
			borderColor={props.focused() ? theme.borderFocused : theme.border}
			titleColor={props.focused() ? theme.titleFocused : theme.title}
			padding={1}
			title={props.title}
			flexGrow={1}
		>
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
		</box>
	);
};
