import { useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import styles from "./TracksContainer.module.css";
import RulerRow from "../RulerRow/RulerRow";
import TrackRow, { type Track } from "../TrackRow/TrackRow";
import Playhead from "../Playhead/Playhead";
import TrackDetailDrawer from "../TrackDetailDrawer/TrackDetailDrawer";
import { useTransport } from "../../state/TransportContext";

/** Matches ImportedAudio in src-tauri/src/audio_library.rs */
interface ImportedAudio {
    id: string;
    name: string;
    durationSeconds: number;
}

// How many loudness values to ask the backend for per clip. Enough for one line
// per pixel on a wide screen; the canvas combines them if the clip is narrower.
const WAVEFORM_BUCKETS = 2000;

const newTrack = (n: number): Track => ({ id: `track-${n}`, name: `Track ${n}`, volume: 60, pan: 0 });

// Figma "Tracks Container" (117:68), the main track view (#15):
// ruler row, track rows with waveforms, and the playhead over both.
// Bars, time signature, tempo and play state come from the shared TransportContext,
// so everything here follows the transport bar.
// Track volume/pan only live in the UI for now; they get sent to the audio engine
// once the backend has per-track commands.
export default function TracksContainer() {
    const { bars, beatsPerBar, loopSeconds } = useTransport();
    const [tracks, setTracks] = useState<Track[]>([newTrack(1)]);
    const nextNumber = useRef(2);
    const [openTrackId, setOpenTrackId] = useState<string | null>(null);
    const openTrack = tracks.find((track) => track.id === openTrackId && track.audio);

    const patchTrack = (id: string, patch: Partial<Track>) =>
        setTracks((ts) => ts.map((t) => (t.id === id ? { ...t, ...patch } : t)));

    const addTrack = () => setTracks((ts) => [...ts, newTrack(nextNumber.current++)]);
    const updateTrack = (updated: Track) => patchTrack(updated.id, updated);

    // Opens the native file picker (backend), then fetches a waveform overview.
    const importAudio = async (track: Track) => {
        patchTrack(track.id, { loading: true, error: undefined });
        try {
            const imported = await invoke<ImportedAudio | null>("import_audio");
            if (!imported) {
                patchTrack(track.id, { loading: false }); // picker was cancelled
                return;
            }
            const peaks = await invoke<number[]>("get_waveform_peaks", { id: imported.id, buckets: WAVEFORM_BUCKETS });
            patchTrack(track.id, {
                loading: false,
                name: imported.name.replace(/\.wav$/i, ""),
                audio: { id: imported.id, name: imported.name, durationSeconds: imported.durationSeconds, peaks },
            });
        } catch (e) {
            console.error("import failed:", e);
            patchTrack(track.id, { loading: false, error: "Couldn't import that file. Click to try another .wav" });
        }
    };

    const removeAudio = async (track: Track) => {
        if (!track.audio) return;
        patchTrack(track.id, { audio: undefined, trimStart: undefined, trimEnd: undefined, appliedTrim: undefined });
        setOpenTrackId((id) => id === track.id ? null : id);
        try {
            await invoke("remove_imported_audio", { id: track.audio.id });
        } catch (e) {
            console.error("remove failed:", e);
        }
    };

    return (
        <section className={styles.tracksContainer} aria-label="Tracks">
            <RulerRow bars={bars} beatsPerBar={beatsPerBar} onAddTrack={addTrack} />
            {/* "Track List" */}
            <div className={`${styles.trackList} ${openTrack ? styles.trackListWithDrawer : ""}`}>
                {tracks.map((track) => (
                    <TrackRow
                        key={track.id}
                        track={track}
                        bars={bars}
                        beatsPerBar={beatsPerBar}
                        loopSeconds={loopSeconds}
                        onChange={updateTrack}
                        onImport={importAudio}
                        onRemoveAudio={removeAudio}
                        onOpenTrack={(track) => setOpenTrackId(track.id)}
                    />
                ))}
            </div>
            {/* Lines up with the ruler (right of the 300px header + 5px gap) */}
            <div className={styles.playheadArea}>
                <Playhead />
            </div>
            {openTrack && <TrackDetailDrawer key={openTrack.audio?.id} track={openTrack} onChange={updateTrack} onClose={() => setOpenTrackId(null)} />}
        </section>
    );
}
