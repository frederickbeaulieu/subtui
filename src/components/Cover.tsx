import { createResource } from "solid-js";

import { loadCover } from "@/subsonic/covers.ts";
import { theme } from "@/themes/themes.ts";

const COVER_ART_SIZE = 300;

// createResource drops a late answer for a previous id, so a fast scroll never ends on the
// wrong album's art. A failed download leaves the box empty.
export const Cover = (props: { id: string; height: number }) => {
	const [source] = createResource(
		() => props.id,
		(id) => loadCover({ id, size: COVER_ART_SIZE }),
	);

	return (
		<box height={props.height} flexShrink={0} backgroundColor={theme.element}>
			<image
				source={source.state === "ready" ? source() : undefined}
				width="100%"
				height="100%"
			/>
		</box>
	);
};
