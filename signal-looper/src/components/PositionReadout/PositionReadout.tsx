import { useRef } from "react";
import styles from "./PositionReadout.module.css";
import { useAnimationFrame, useTransport } from "../../state/TransportContext";

// Figma "Position Readout" (213:1315): current bar and beat, e.g. "3 bar 4 beat".
// Updates the text directly each frame (no React re-render) while playing.
export default function PositionReadout() {
    const { getPosition, bpm, beatsPerBar, transport } = useTransport();
    const barRef = useRef<HTMLSpanElement>(null);
    const beatRef = useRef<HTMLSpanElement>(null);

    useAnimationFrame(() => {
        const totalBeats = Math.floor((getPosition() * bpm) / 60);
        const bar = String(Math.floor(totalBeats / beatsPerBar) + 1);
        const beat = String((totalBeats % beatsPerBar) + 1);
        if (barRef.current && barRef.current.textContent !== bar) barRef.current.textContent = bar;
        if (beatRef.current && beatRef.current.textContent !== beat) beatRef.current.textContent = beat;
    }, transport === "playing", [transport, bpm, beatsPerBar]);

    return (
        <div className={styles.readout} aria-label="Playhead position">
            <span className={styles.group}>
                <span className={styles.number} ref={barRef}>1</span>
                <span className={styles.label}>bar</span>
            </span>
            <span className={styles.group}>
                <span className={styles.number} ref={beatRef}>1</span>
                <span className={styles.label}>beat</span>
            </span>
        </div>
    );
}
