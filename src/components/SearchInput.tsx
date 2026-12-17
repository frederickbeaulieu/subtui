import { useKeyboard } from "@opentui/solid";
import type { Accessor } from "solid-js";

import { translate } from "@/i18n/i18n.ts";
import { components } from "@/state/navigation.ts";
import { theme } from "@/themes/themes.ts";

const search = components.search;

type Props = {
	query: Accessor<string>;
	setQuery: (query: string) => void;
};

export const SearchInput = (props: Props) => {
	let input: { value: string } | undefined;

	const submit = (query: string) => {
		props.setQuery(query.trim());
		components.pane.set();
	};

	useKeyboard((key) => {
		if (!search.isFocused() || key.name !== "escape") return;
		if (input) input.value = props.query();
		components.pane.set();
	});

	return (
		<input
			ref={(node) => {
				input = node;
			}}
			focused={search.isFocused()}
			value={props.query()}
			placeholder={translate("search.placeholder")}
			backgroundColor={theme.bg}
			focusedBackgroundColor={theme.surface}
			textColor={theme.fg}
			focusedTextColor={theme.fg}
			placeholderColor={theme.muted}
			onSubmit={submit}
		/>
	);
};
