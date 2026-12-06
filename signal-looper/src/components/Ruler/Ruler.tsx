import styles from "./Ruler.module.css";

interface RulerProps {
    /** Loop length in bars. */
    bars: number;
    beatsPerBar: number;
}

// Figma "Ruler" (147:12): one "Bar Ruler" per bar, each split into equal beat slots.
// The first slot of each bar is a "Bar" (tall tick + bar number), the rest are "Beat" (short tick).
export default function Ruler({ bars, beatsPerBar }: RulerProps) {
    return (
        <div className={styles.ruler} aria-label={`Timeline, ${bars} bars of ${beatsPerBar}`} role="img">
            {Array.from({ length: bars }, (_, bar) => (
                <div key={bar} className={styles.barRuler}>
                    {Array.from({ length: beatsPerBar }, (_, beat) =>
                        beat === 0 ? (
                            <div key={beat} className={styles.slot}>
                                <span className={styles.barTick} />
                                <span className={styles.barNumber}>{bar + 1}</span>
                            </div>
                        ) : (
                            <div key={beat} className={styles.slot}>
                                <span className={styles.beatTick} />
                            </div>
                        ),
                    )}
                </div>
            ))}
        </div>
    );
}
