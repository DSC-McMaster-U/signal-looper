import styles from "./RulerRow.module.css";
import addTrackIcon from "../../assets/add-track.svg";
import Ruler from "../Ruler/Ruler";

interface RulerRowProps {
    bars: number;
    beatsPerBar: number;
    /** Adds a new empty track row. */
    onAddTrack?: () => void;
}

// Figma "Ruler Row" (118:76): "Ruler Spacer" with the Add Track button on the left
// (same 300px width as the track headers below it), then the bar/beat "Ruler".
export default function RulerRow({ bars, beatsPerBar, onAddTrack }: RulerRowProps) {
    return (
        <div className={styles.rulerRow}>
            <div className={styles.spacer}>
                <button
                    type="button"
                    className={styles.addTrack}
                    aria-label="Add track"
                    disabled={!onAddTrack}
                    onClick={onAddTrack}
                >
                    <img src={addTrackIcon} alt="" />
                </button>
            </div>
            <Ruler bars={bars} beatsPerBar={beatsPerBar} />
        </div>
    );
}
