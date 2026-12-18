import { untrack } from "solid-js";

import { Panel } from "@/components/Panel.tsx";
import { QueueList } from "@/components/QueueList.tsx";
import { translate } from "@/i18n/i18n.ts";
import { components } from "@/state/navigation.ts";
import { index } from "@/state/player.ts";

// The whole queue (shuffled when shuffle is on), the cursor on the song playing.
export const QueuePane = () => (
	<Panel
		title={translate("sections.queue.name")}
		focused={components.pane.isFocused()}
		flexGrow={1}
	>
		<QueueList
			start={0}
			initialCursor={untrack(() => Math.max(index(), 0))}
			empty="queue.empty"
		/>
	</Panel>
);
