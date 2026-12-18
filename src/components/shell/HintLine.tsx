import { For } from "solid-js";

import { translate } from "@/i18n/i18n.ts";
import { createMeasure } from "@/lib/measure.ts";
import { activeHints } from "@/state/hints.ts";
import { theme } from "@/themes/themes.ts";

const HINT_GAP = "   ";
const PADDING = 2;

// The keys that work where the keys go now: key, then what it does. A hint that does not
// fit is left out whole rather than cut.
export const HintLine = () => {
	const [size, onSizeChange] = createMeasure();

	const shown = () => {
		let used = 0;
		return activeHints()
			.map((hint) => ({ ...hint, text: translate(hint.label) }))
			.filter((hint) => {
				used += hint.keys.length + hint.text.length + 1 + HINT_GAP.length;
				return used - HINT_GAP.length <= size().width - 2 * PADDING;
			});
	};

	return (
		<box
			height={1}
			flexShrink={0}
			paddingX={PADDING}
			onSizeChange={onSizeChange}
		>
			<text wrapMode="none">
				<For each={shown()}>
					{(hint, index) => (
						<>
							{index() === 0 ? "" : HINT_GAP}
							<b style={{ fg: theme.highlight }}>{hint.keys}</b>
							<span style={{ fg: theme.muted }}> {hint.text}</span>
						</>
					)}
				</For>
			</text>
		</box>
	);
};
