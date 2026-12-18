import { createEffect, createSignal, onCleanup, Show } from "solid-js";

import { isOverlayOpen } from "@/state/keymap.ts";
import { terminalSize } from "@/state/terminal.ts";
import {
	type CoverKind,
	cachedCover,
	requestCover,
} from "@/subsonic/covers.ts";
import { theme } from "@/themes/themes.ts";

// Covers are asked for once the cursor rests this long. Holding j then asks the server for
// nothing: a cancelled request closes the connection, but the server still resizes the image,
// and its backlog would delay the cover the cursor stops on.
const SETTLE_DELAY_MS = 150;

type Props = {
	id: string;
	kind: CoverKind;
	width: number;
	height: number;
	// Higher starts downloading first. Read when the download is asked for.
	priority?: number;
	// A smaller cover already downloaded, shown until this one arrives.
	placeholder?: CoverKind;
	// Drawn in an overlay, so shown while it is open.
	isInOverlay?: boolean;
};

// The box is shaded until an image arrives, and stays so if the download fails.
export const Cover = (props: Props) => {
	const [image, setImage] = createSignal<Uint8Array>();

	createEffect(() => {
		const { id, kind, placeholder } = props;
		const cached = cachedCover(id, kind);
		setImage(
			cached ?? (placeholder ? cachedCover(id, placeholder) : undefined),
		);
		if (cached) return;

		let request: ReturnType<typeof requestCover> | undefined;
		let current = true;
		const timer = setTimeout(() => {
			request = requestCover(id, kind, props.priority);
			request.promise.then(
				(bytes) => current && setImage(bytes),
				() => undefined,
			);
		}, SETTLE_DELAY_MS);
		// Moving to another cover, or leaving the screen, lets go of this download.
		onCleanup(() => {
			current = false;
			clearTimeout(timer);
			request?.release();
		});
	});

	return (
		<box
			width={props.width}
			height={props.height}
			flexShrink={0}
			backgroundColor={image() ? undefined : theme.element}
		>
			{/* A new image after each resize: the terminal keeps graphics placed for the old
			layout, and only removing an image deletes its placement. */}
			<Show
				when={(props.isInOverlay || !isOverlayOpen()) && terminalSize()}
				keyed
			>
				{(_size: string) => (
					<image source={image()} width="100%" height="100%" />
				)}
			</Show>
		</box>
	);
};
