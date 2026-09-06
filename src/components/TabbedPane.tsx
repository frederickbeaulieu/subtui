import { useTerminalDimensions } from "@opentui/solid";
import { type Accessor, createEffect, createSignal, type JSX } from "solid-js";

import { translate } from "@/i18n/i18n.ts";
import { theme } from "@/themes/themes.ts";

const SIDEBAR_WIDTH = 24;
const GAP_WIDTH = 1;
const PANE_CHROME = 4; // border + padding, both sides
const TAB_WIDTH_MAX = 20;
const TAB_WIDTH_MIN = 6;

type TabbedPaneProps<K extends string, T> = {
	title: string;
	tabs: readonly K[];
	tab: () => K;
	setTab: (key: K) => void;
	getName: (key: K) => string;
	getDescription: (key: K) => string;
	focused: () => boolean;
	load: (key: K) => Promise<T[]>;
	renderList: (items: Accessor<T[]>) => JSX.Element;
};

export const TabbedPane = <K extends string, T>(
	props: TabbedPaneProps<K, T>,
) => {
	const dimensions = useTerminalDimensions();
	const [items, setItems] = createSignal<T[]>([]);
	const [error, setError] = createSignal<string | null>(null);

	let tabsRef: { setSelectedIndex: (index: number) => void } | undefined;

	const tabWidth = () => {
		const available =
			dimensions().width - SIDEBAR_WIDTH - GAP_WIDTH - PANE_CHROME;
		return Math.max(
			TAB_WIDTH_MIN,
			Math.min(TAB_WIDTH_MAX, Math.floor(available / props.tabs.length)),
		);
	};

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

	createEffect(() => {
		tabsRef?.setSelectedIndex(props.tabs.indexOf(props.tab()));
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
			<tab_select
				ref={(el) => {
					tabsRef = el;
				}}
				width="100%"
				tabWidth={tabWidth()}
				showDescription={false}
				showUnderline={false}
				backgroundColor={theme.bg}
				textColor={theme.muted}
				selectedBackgroundColor={
					props.focused() ? theme.tabActiveBg : theme.tabActiveBgInactive
				}
				selectedTextColor={
					props.focused() ? theme.tabActiveFg : theme.tabActiveFgInactive
				}
				selectedDescriptionColor={theme.muted}
				options={props.tabs.map((key) => ({
					tab: key,
					name: props.getName(key),
					description: props.getDescription(key),
				}))}
				onChange={(index) => {
					const next = props.tabs[index];
					if (next !== undefined) props.setTab(next);
				}}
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
