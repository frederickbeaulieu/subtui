import { createResource } from "solid-js";

import { api } from "@/subsonic/api.ts";
import { theme } from "@/themes/themes.ts";

const COVER_ART_SIZE = 300;

const loadCover = (id: string) => api.getCoverArt({ id, size: COVER_ART_SIZE });

// createResource drops a late answer for a previous id, so a fast scroll never ends on the
// wrong album's art. A failed download leaves the box empty.
export const Cover = (props: { id: string; height: number }) => {
	const [source] = createResource(() => props.id, loadCover);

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
