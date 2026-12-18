import { Match, Show, Switch } from "solid-js";

import { Browse } from "@/components/browse/Browse.tsx";
import { Divider } from "@/components/common/Divider.tsx";
import { QueueView } from "@/components/playing/QueueView.tsx";
import { Stage } from "@/components/playing/Stage.tsx";
import { Rail } from "@/components/shell/Rail.tsx";
import { activeSection, SECTION, type Section } from "@/state/sections.ts";

const EDGE_PADDING = 2;

// The rail, then the section it has selected: Now playing and the queue have views of their
// own, every other section browses the library.
export const Main = () => (
	<box flexDirection="row" flexGrow={1}>
		<Rail />
		<Divider />
		<box flexGrow={1} paddingRight={EDGE_PADDING} paddingBottom={1}>
			<Switch
				fallback={
					<Show when={activeSection()} keyed>
						{(section: Section) => <Browse section={section} />}
					</Show>
				}
			>
				<Match when={activeSection() === SECTION.playing}>
					<Stage />
				</Match>
				<Match when={activeSection() === SECTION.queue}>
					<QueueView />
				</Match>
			</Switch>
		</box>
	</box>
);
