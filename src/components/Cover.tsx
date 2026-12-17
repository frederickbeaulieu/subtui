import { createResource } from "solid-js";

import { loadCover } from "@/subsonic/covers.ts";
import { theme } from "@/themes/themes.ts";

type Props = {
	id: string;
	// Pixels asked of the server: a thumbnail needs far fewer than a preview.
	size: number;
	width: number;
	height: number;
};

// createResource drops a late answer for a previous id, so a fast scroll never ends on the
// wrong album's art. The box is shaded until the image arrives, and stays so if it fails.
export const Cover = (props: Props) => {
	const [source] = createResource(
		() => ({ id: props.id, size: props.size }),
		loadCover,
	);
	const image = () => (source.state === "ready" ? source() : undefined);

	return (
		<box
			width={props.width}
			height={props.height}
			flexShrink={0}
			backgroundColor={image() ? undefined : theme.element}
		>
			<image source={image()} width="100%" height="100%" />
		</box>
	);
};
