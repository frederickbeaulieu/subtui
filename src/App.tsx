import { CommandBar } from "@/components/CommandBar.tsx";
import { HintBar } from "@/components/HintBar.tsx";
import { PlayerBar } from "@/components/PlayerBar.tsx";
import { useExitWithRenderer } from "@/lib/quit.ts";
import { Browser } from "@/screens/Browser.tsx";
import { useTrackTerminalSize } from "@/state/terminal.ts";
import { theme } from "@/themes/themes.ts";

export const App = () => {
	useExitWithRenderer();
	useTrackTerminalSize();

	return (
		<box flexDirection="column" height="100%" backgroundColor={theme.bg}>
			<Browser />
			<CommandBar />
			<PlayerBar />
			<HintBar />
		</box>
	);
};
