import { useKeyboard } from "@opentui/solid";
import { type Accessor, untrack } from "solid-js";

import { translate } from "@/i18n/i18n.ts";
import { BACK_KEY } from "@/lib/keys.ts";
import { HINTS, registerHints } from "@/state/hints.ts";
import { components } from "@/state/navigation.ts";
import { theme } from "@/themes/themes.ts";

const search = components.search;

type Props = {
	query: Accessor<string>;
	setQuery: (query: string) => void;
};

// Enter keeps the filter and returns to the list; Escape clears it.
export const FilterInput = (props: Props) => {
	const leave = () => components.pane.set();

	registerHints({
		isActive: search.isFocused,
		hints: () => [HINTS.apply, HINTS.clear],
	});

	useKeyboard((key) => {
		if (!search.isFocused() || key.name !== BACK_KEY) return;
		props.setQuery("");
		leave();
	});

	// The box owns its text while it is shown; the query only follows it.
	return (
		<input
			focused={search.isFocused()}
			value={untrack(props.query)}
			placeholder={translate("search.placeholder")}
			backgroundColor={theme.bg}
			focusedBackgroundColor={theme.surface}
			textColor={theme.fg}
			focusedTextColor={theme.fg}
			placeholderColor={theme.muted}
			onInput={props.setQuery}
			onSubmit={leave}
		/>
	);
};
