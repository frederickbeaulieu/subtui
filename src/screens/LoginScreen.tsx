import { useTerminalDimensions } from "@opentui/solid";

import { Login } from "@/components/overlays/Login.tsx";
import { HintLine } from "@/components/shell/HintLine.tsx";
import { useExitWithRenderer, useQuit } from "@/lib/quit.ts";
import { MODE, setMode } from "@/state/navigation.ts";
import { theme } from "@/themes/themes.ts";

// What subtui shows until :login saved an account: the form alone, and esc quits.
export const LoginScreen = () => {
	const dimensions = useTerminalDimensions();
	const quit = useQuit();

	useExitWithRenderer();
	setMode(MODE.login);

	return (
		<box flexDirection="column" height="100%" backgroundColor={theme.bg}>
			<box flexGrow={1} />
			<Login
				width={dimensions().width}
				height={dimensions().height}
				onClose={quit}
			/>
			<HintLine />
		</box>
	);
};
