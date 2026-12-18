import { useTerminalDimensions } from "@opentui/solid";
import { onMount, Show } from "solid-js";

import { Finder } from "@/components/overlays/Finder.tsx";
import { Help } from "@/components/overlays/Help.tsx";
import { Login } from "@/components/overlays/Login.tsx";
import { ThemePicker } from "@/components/overlays/ThemePicker.tsx";
import { WhichKey } from "@/components/overlays/WhichKey.tsx";
import { CommandBar } from "@/components/shell/CommandBar.tsx";
import { HintLine } from "@/components/shell/HintLine.tsx";
import { PlayerStrip } from "@/components/shell/PlayerStrip.tsx";
import { useExitWithRenderer } from "@/lib/quit.ts";
import { Main } from "@/screens/Main.tsx";
import { isJumpPending, useKeymap } from "@/state/keymap.ts";
import { MODE, mode, setMode } from "@/state/navigation.ts";
import { reattach } from "@/state/player.ts";
import { activeSection, SECTION } from "@/state/sections.ts";
import { useTrackTerminalSize } from "@/state/terminal.ts";
import { theme } from "@/themes/themes.ts";

const RULE = "─";

export const App = () => {
	const dimensions = useTerminalDimensions();

	useExitWithRenderer();
	useTrackTerminalSize();
	useKeymap();
	onMount(reattach);

	return (
		<box flexDirection="column" height="100%" backgroundColor={theme.bg}>
			<Main />
			{/* Now playing shows the song itself: a rule takes the strip's place. */}
			<Show
				when={activeSection() !== SECTION.playing}
				fallback={
					<text fg={theme.surface} flexShrink={0} wrapMode="none">
						{RULE.repeat(dimensions().width)}
					</text>
				}
			>
				<PlayerStrip />
			</Show>
			<HintLine />
			<CommandBar />
			<Show when={isJumpPending()}>
				<WhichKey />
			</Show>
			<Show when={mode() === MODE.help}>
				<Help width={dimensions().width} height={dimensions().height} />
			</Show>
			<Show when={mode() === MODE.finder}>
				<Finder width={dimensions().width} height={dimensions().height} />
			</Show>
			<Show when={mode() === MODE.themes}>
				<ThemePicker width={dimensions().width} height={dimensions().height} />
			</Show>
			<Show when={mode() === MODE.login}>
				<Login
					width={dimensions().width}
					height={dimensions().height}
					onClose={() => setMode(MODE.normal)}
				/>
			</Show>
		</box>
	);
};
