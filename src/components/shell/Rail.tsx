import { For, Show } from "solid-js";

import { translate } from "@/i18n/i18n.ts";
import { JUMP_TOP_KEY } from "@/lib/keys.ts";
import { RAIL_WIDTH } from "@/lib/layout.ts";
import { fit, fitStart } from "@/lib/text.ts";
import { registerKeys } from "@/state/keymap.ts";
import { isSidebarFocused, setFocus } from "@/state/navigation.ts";
import {
	activeSection,
	goToSection,
	SECTION,
	SECTION_REGISTRY,
	SECTIONS,
	type Section,
} from "@/state/sections.ts";
import { SERVER_NAME } from "@/subsonic/api.ts";
import { theme } from "@/themes/themes.ts";

// The line drawn above this section: what plays, apart from the library.
const SEPARATED_SECTION: Section = SECTION.playing;
const SEPARATOR = "─";
const INDENT = 2;
// The jump key's column, and the room the name leaves it.
const JUMP_WIDTH = 2;
const NAME_WIDTH = RAIL_WIDTH - INDENT - JUMP_WIDTH - 2;

// A section's name, lit while it shows, and the key that jumps to it.
const RailRow = (props: { section: Section }) => {
	const isActive = () => props.section === activeSection();
	const background = () => {
		if (!isActive()) return undefined;
		return isSidebarFocused() ? theme.highlight : theme.surface;
	};
	const nameColor = () => {
		if (!isActive()) return theme.fg;
		return isSidebarFocused() ? theme.bg : theme.highlight;
	};
	return (
		<text wrapMode="none" bg={background()}>
			<span style={{ bg: background() }}>{" ".repeat(INDENT)}</span>
			<span style={{ fg: nameColor(), bg: background() }}>
				{isActive() ? (
					<b>
						{fitStart(
							translate(SECTION_REGISTRY[props.section].name),
							NAME_WIDTH,
						)}
					</b>
				) : (
					fitStart(translate(SECTION_REGISTRY[props.section].name), NAME_WIDTH)
				)}
			</span>
			<span
				style={{
					fg: isActive() && isSidebarFocused() ? theme.bg : theme.border,
					bg: background(),
				}}
			>
				{" "}
				{JUMP_TOP_KEY}
				{SECTION_REGISTRY[props.section].jump}{" "}
			</span>
		</text>
	);
};

// The sections, each with the key that jumps to it, and the server below.
export const Rail = () => {
	const cursor = () => SECTIONS.indexOf(activeSection());

	registerKeys({
		isActive: isSidebarFocused,
		list: {
			length: () => SECTIONS.length,
			cursor,
			setCursor: (index) => {
				const section = SECTIONS[index];
				if (section !== undefined) goToSection(section);
			},
		},
		activate: () => setFocus("pane"),
		right: () => setFocus("pane"),
	});

	return (
		<box flexDirection="column" width={RAIL_WIDTH} flexShrink={0}>
			<text paddingLeft={INDENT} fg={theme.focus}>
				<b>{translate("app.name")}</b>
			</text>
			<text> </text>
			<For each={SECTIONS}>
				{(section) => (
					<>
						<Show when={section === SEPARATED_SECTION}>
							<text paddingLeft={INDENT} fg={theme.surface}>
								{SEPARATOR.repeat(RAIL_WIDTH - INDENT - 1)}
							</text>
						</Show>
						<RailRow section={section} />
					</>
				)}
			</For>
			<box flexGrow={1} />
			<text paddingLeft={INDENT} fg={theme.border} wrapMode="none">
				{fit(SERVER_NAME, RAIL_WIDTH - INDENT)}
			</text>
		</box>
	);
};
