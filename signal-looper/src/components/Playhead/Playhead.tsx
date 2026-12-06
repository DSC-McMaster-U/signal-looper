import { useRef } from "react";
import styles from "./Playhead.module.css";
import { useAnimationFrame, useTransport } from "../../state/TransportContext";

// Figma "Playhead" (287:1787): a line over the ruler and tracks with a small
// triangle handle on top. Sits inside an overlay that lines up with the ruler,
// and moves by setting `left` as a percentage of the loop each frame.
export default function Playhead() {
    const { getPosition, loopSeconds, transport } = useTransport();
    const ref = useRef<HTMLDivElement>(null);

    useAnimationFrame(() => {
        if (!ref.current || loopSeconds <= 0) return;
        ref.current.style.left = `${(getPosition() / loopSeconds) * 100}%`;
    }, transport === "playing", [transport, loopSeconds]);

    return (
        <div className={styles.playhead} ref={ref} aria-hidden="true">
            <svg className={styles.handle} width="11" height="6" viewBox="0 0 11 6">
                <path d="M5.5 6L0.736861 0L10.2631 0L5.5 6Z" fill="currentColor" />
            </svg>
            <span className={styles.line} />
        </div>
    );
}
