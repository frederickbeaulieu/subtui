import {
	type Accessor,
	type JSX,
	Match,
	type Resource,
	Switch,
} from "solid-js";

import { translate } from "@/i18n/i18n.ts";
import { theme } from "@/themes/themes.ts";

type Props<T> = {
	items: Resource<T[]>;
	emptyMessage: string;
	children: (items: Accessor<T[]>) => JSX.Element;
};

export const ResourceView = <T,>(props: Props<T>) => {
	// Reading items() while the resource holds an error throws, so check the error first.
	const loadedItems = () => (props.items.error ? [] : (props.items() ?? []));

	return (
		<Switch fallback={props.children(loadedItems)}>
			<Match when={props.items.loading}>
				<text fg={theme.muted}>{translate("app.loading")}</text>
			</Match>
			<Match when={props.items.error}>
				{(error: Accessor<Error>) => (
					<text fg={theme.error}>{error().message}</text>
				)}
			</Match>
			<Match when={loadedItems().length === 0}>
				<text fg={theme.muted}>{props.emptyMessage}</text>
			</Match>
		</Switch>
	);
};
