import { version } from "./package.json";

const VERSION_FLAG = "--version";

// Answered before anything loads: Homebrew's test runs it with no terminal and no keychain.
if (process.argv.includes(VERSION_FLAG)) {
	console.log(version);
	process.exit(0);
}

const { render } = await import("@opentui/solid");
const { ACCOUNT } = await import("@/subsonic/api.ts");

if (ACCOUNT === undefined) {
	const { LoginScreen } = await import("@/screens/LoginScreen.tsx");
	await render(LoginScreen);
} else {
	const { App } = await import("@/App.tsx");
	await render(App);
}
