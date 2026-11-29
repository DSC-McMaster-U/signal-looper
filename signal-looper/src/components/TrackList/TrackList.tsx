import { useEffect, useState } from "react";
import { invoke, isTauri } from "@tauri-apps/api/core";
import styles from "./TrackList.module.css";

type ImportedAudio = {
  id: string;
  name: string;
  originalSampleRate: number;
  sampleRate: number;
  channels: number;
  durationSeconds: number;
};

function formatDuration(seconds: number) {
  const totalSeconds = Math.floor(seconds);
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;
  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export default function TrackList() {
  const desktopAvailable = isTauri();
  const [tracks, setTracks] = useState<ImportedAudio[]>([]);
  const [loading, setLoading] = useState(desktopAvailable);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!desktopAvailable) return;

    let active = true;
    invoke<ImportedAudio[]>("list_imported_audio")
      .then((items) => {
        if (active) setTracks(items);
      })
      .catch((reason: unknown) => {
        if (active) setError(`Could not load audio tracks: ${errorMessage(reason)}`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [desktopAvailable]);

  const addTrack = async () => {
    if (!desktopAvailable) return;

    setImporting(true);
    setError(null);
    try {
      // The Rust command opens the native WAV picker when path is null.
      const imported = await invoke<ImportedAudio | null>("import_audio", { path: null });
      if (imported) setTracks((current) => [...current, imported]);
    } catch (reason) {
      setError(`Could not import audio: ${errorMessage(reason)}`);
    } finally {
      setImporting(false);
    }
  };

  const removeTrack = async (id: string) => {
    if (!desktopAvailable) return;

    setError(null);
    try {
      const removed = await invoke<boolean>("remove_imported_audio", { id });
      if (removed) setTracks((current) => current.filter((track) => track.id !== id));
    } catch (reason) {
      setError(`Could not remove audio: ${errorMessage(reason)}`);
    }
  };

  return (
    <section className={styles.trackArea} aria-label="Audio tracks">
      <div className={styles.trackHeader}>
        <button
          type="button"
          className={styles.addButton}
          aria-label="Add audio track"
          title="Add audio track"
          onClick={addTrack}
          disabled={importing || !desktopAvailable}
        >
          <span aria-hidden="true">{importing ? "…" : "+"}</span>
        </button>
      </div>

      {!desktopAvailable && (
        <p className={styles.notice} role="status">
          Audio importing needs the SignalLooper desktop app. From the <code>signal-looper</code> folder, run <code>npm run tauri dev</code>.
        </p>
      )}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {loading ? (
        <p className={styles.emptyState}>Loading tracks…</p>
      ) : tracks.length === 0 ? (
        <p className={styles.emptyState}>Select + to import a WAV audio file.</p>
      ) : (
        <ul className={styles.trackItems}>
          {tracks.map((track) => (
            <li className={styles.track} key={track.id}>
              <div className={styles.trackInfo}>
                <div className={styles.trackName} title={track.name}>{track.name}</div>
                <div className={styles.metadata}>
                  {formatDuration(track.durationSeconds)} · {track.channels} {track.channels === 1 ? "channel" : "channels"} · {track.sampleRate / 1000} kHz
                </div>
              </div>
              <div className={styles.timeline} aria-label={`${track.name}, imported audio track`}>
                <span>Imported audio · {track.originalSampleRate / 1000} kHz source</span>
              </div>
              <button
                type="button"
                className={styles.removeButton}
                aria-label={`Remove ${track.name}`}
                title="Remove track"
                onClick={() => removeTrack(track.id)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
