import solidPlugin from "@opentui/solid/bun-plugin";

// One executable that carries Bun, the code, the themes and OpenTUI's native library, as the
// Homebrew formula installs it. The bunfig preload does not apply to a build, so the Solid
// plugin is passed here.
const OUTFILE = "dist/subtui";

const result = await Bun.build({
	entrypoints: ["./index.tsx"],
	target: "bun",
	minify: true,
	plugins: [solidPlugin],
	compile: {
		outfile: OUTFILE,
		// The binary runs wherever the user is: a .env or a bunfig.toml there is not its own.
		autoloadDotenv: false,
		autoloadBunfig: false,
	},
});

if (!result.success) {
	for (const log of result.logs) console.error(log);
	process.exit(1);
}
