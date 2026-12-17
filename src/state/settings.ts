import { createSignal } from "solid-js";

const [showArtwork, setShowArtwork] = createSignal(true);

const toggleArtwork = () => setShowArtwork((shown) => !shown);

export { showArtwork, toggleArtwork };
