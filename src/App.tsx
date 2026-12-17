import { CommandBar } from "@/components/CommandBar.tsx";
import { HintBar } from "@/components/HintBar.tsx";
import { PlayerBar } from "@/components/PlayerBar.tsx";
import { Browser } from "@/screens/Browser.tsx";
import { theme } from "@/themes/themes.ts";

export const App = () => (
	<box flexDirection="column" height="100%" backgroundColor={theme.bg}>
		<Browser />
		<CommandBar />
		<PlayerBar />
		<HintBar />
	</box>
);
