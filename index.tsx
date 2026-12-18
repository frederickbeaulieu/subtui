const { render } = await import("@opentui/solid");
const { ACCOUNT } = await import("@/subsonic/api.ts");

if (ACCOUNT === undefined) {
	const { LoginScreen } = await import("@/screens/LoginScreen.tsx");
	await render(LoginScreen);
} else {
	const { App } = await import("@/App.tsx");
	await render(App);
}
