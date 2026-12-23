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
    /** Non-destructive loop range, in seconds within the source audio. */
    trimStart?: number;
    trimEnd?: number;
    appliedTrim?: { start: number; end: number; peaks: number[] };
    crossfadeMs?: number;
    effects?: Record<string, { enabled: boolean; preset: string; mix: number }>;
}

interface TrackRowProps {
    track: Track;
    bars: number;
    beatsPerBar: number;
    loopSeconds: number;
    onChange: (track: Track) => void;
    onImport: (track: Track) => void;
    onRemoveAudio: (track: Track) => void;
    onOpenTrack: (track: Track) => void;
}

// Figma "Track Row" (165:94): "Track Header" (name, volume, pan) + "Waveform Lane"
// (beat grid, plus a "Loop Clip" with the waveform once audio is added).
export default function TrackRow({ track, bars, beatsPerBar, loopSeconds, onChange, onImport, onRemoveAudio, onOpenTrack }: TrackRowProps) {
    return (
        <div className={styles.trackRow}>
            <div className={styles.header}>
                <button type="button" className={styles.name} disabled={!track.audio} title={track.audio ? `Open ${track.name} track view` : "Import a WAV to open Track View"} onClick={() => onOpenTrack(track)}>
                    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                        <path d="M2 8v4 M6 5v10 M10 2v16 M14 6v8 M18 8v4" />
                    </svg>
                    {track.name}
                </button>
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
                        peaks={track.appliedTrim?.peaks ?? track.audio.peaks}
                        widthFraction={loopSeconds > 0 ? (track.appliedTrim
                            ? track.appliedTrim.end - track.appliedTrim.start
                            : track.audio.durationSeconds) / loopSeconds : 1}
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
