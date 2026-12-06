import styles from "./TrackRow.module.css";
import TrackVolumeSlider from "../TrackVolumeSlider/TrackVolumeSlider";
import PanKnob from "../PanKnob/PanKnob";
import LoopClip from "../LoopClip/LoopClip";

export interface TrackAudio {
    /** ID in the backend audio library. */
    id: string;
    name: string;
    durationSeconds: number;
    peaks: number[];
}

export interface Track {
    id: string;
    name: string;
    /** 0..100 */
    volume: number;
    /** -1 (left) .. 1 (right) */
    pan: number;
    audio?: TrackAudio;
    /** True while a file is being imported into this track. */
    loading?: boolean;
    error?: string;
}

interface TrackRowProps {
    track: Track;
    bars: number;
    beatsPerBar: number;
    loopSeconds: number;
    onChange: (track: Track) => void;
    onImport: (track: Track) => void;
    onRemoveAudio: (track: Track) => void;
}

// Figma "Track Row" (165:94): "Track Header" (name, volume, pan) + "Waveform Lane"
// (beat grid, plus a "Loop Clip" with the waveform once audio is added).
export default function TrackRow({ track, bars, beatsPerBar, loopSeconds, onChange, onImport, onRemoveAudio }: TrackRowProps) {
    return (
        <div className={styles.trackRow}>
            <div className={styles.header}>
                <span className={styles.name} title={track.name}>
                    {track.name}
                </span>
                <div className={styles.controls}>
                    <TrackVolumeSlider
                        value={track.volume}
                        onChange={(volume) => onChange({ ...track, volume })}
                        label={`${track.name} volume`}
                    />
                    <PanKnob value={track.pan} onChange={(pan) => onChange({ ...track, pan })} label={`${track.name} pan`} />
                </div>
            </div>
            {/* "Waveform Lane" */}
            <div className={styles.lane}>
                {/* "Grid": a line at every beat, brighter on the first beat of each bar */}
                <div className={styles.grid} aria-hidden="true">
                    {Array.from({ length: bars }, (_, bar) => (
                        <div key={bar} className={styles.gridBar}>
                            {Array.from({ length: beatsPerBar }, (_, beat) => (
                                <div key={beat} className={beat === 0 ? styles.gridBarBeat : styles.gridBeat} />
                            ))}
                        </div>
                    ))}
                </div>

                {track.audio ? (
                    <LoopClip
                        name={track.audio.name}
                        peaks={track.audio.peaks}
                        widthFraction={loopSeconds > 0 ? track.audio.durationSeconds / loopSeconds : 1}
                        onRemove={() => onRemoveAudio(track)}
                    />
                ) : (
                    <button
                        type="button"
                        className={styles.emptyLane}
                        disabled={track.loading}
                        onClick={() => onImport(track)}
                    >
                        {track.loading ? "Importing…" : track.error ?? "Click to add audio (.wav)"}
                    </button>
                )}
            </div>
        </div>
    );
}
