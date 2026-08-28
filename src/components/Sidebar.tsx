import { focus, SECTIONS, section } from "@/state/navigation.ts";

export const Sidebar = () => (
	<box border padding={1} title="Library" width={24}>
		<select
			focused={focus() === "sidebar"}
			width="100%"
			flexGrow={1}
			showDescription={false}
			options={SECTIONS.map((key) => ({
				name: section(key).getName(),
				description: section(key).getDescription(),
			}))}
			keyBindings={[
				{ name: "j", action: "move-down" },
				{ name: "k", action: "move-up" },
				{ name: "down", action: "move-down" },
				{ name: "up", action: "move-up" },
			]}
		/>
	</box>
);
