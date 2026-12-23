import EffectsPanel from "./EffectsPanel";
import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { Track } from "../TrackRow/TrackRow";
import styles from "./TrackDetailDrawer.module.css";

const WAVE_COLOR = "#cba6f7";

interface TrackDetailDrawerProps {
    track: Track;
    onClose: () => void;
    onChange: (track: Track) => void;
}

function DetailedWaveform({ track, start, end, zoom, onRangeChange }: {
    track: Track;
    start: number;
    end: number;
    zoom: number;
    onRangeChange: (start: number, end: number) => void;
}) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const drag = useRef<{ id: number; x: number; secondsPerPixel: number; start: number; end: number; mode: "move" | "start" | "end" } | null>(null);
    const duration = track.audio!.durationSeconds;
    const viewDuration = duration / zoom;
    const [offset, setOffset] = useState(0);
    const viewStart = Math.max(0, Math.min(duration - viewDuration, offset));
    const viewEnd = viewStart + viewDuration;

    useEffect(() => {
        setOffset((start + end - viewDuration) / 2);
    }, [zoom]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const draw = () => {
            const { width, height } = canvas.getBoundingClientRect();
            const dpr = window.devicePixelRatio || 1;
            canvas.width = Math.max(1, Math.round(width * dpr));
            canvas.height = Math.max(1, Math.round(height * dpr));
            const context = canvas.getContext("2d");
            if (!context) return;
            context.setTransform(dpr, 0, 0, dpr, 0, 0);
            context.fillStyle = "#10101b";
            context.fillRect(0, 0, width, height);
            const peaks = track.audio!.peaks;
            const center = height / 2;
            const columns = Math.max(1, Math.floor(width));
            const maxHalf = height * .44;
            context.fillStyle = WAVE_COLOR;
            for (let x = 0; x < columns; x += 1) {
                const timeA = viewStart + (x / columns) * (viewEnd - viewStart);
                const timeB = viewStart + ((x + 1) / columns) * (viewEnd - viewStart);
                const from = Math.floor((timeA / duration) * peaks.length);
                const to = Math.max(from + 1, Math.ceil((timeB / duration) * peaks.length));
                let peak = 0;
                for (let i = from; i < to && i < peaks.length; i += 1) peak = Math.max(peak, peaks[i]);
                const half = Math.max(1, peak * maxHalf);
                context.fillRect(x, center - half, 1, half * 2);
            }
            const xForTime = (time: number) => ((time - viewStart) / (viewEnd - viewStart)) * width;
            const x1 = xForTime(start);
            const x2 = xForTime(end);
            context.fillStyle = "rgb(0 0 0 / 22%)";
            context.fillRect(0, 0, Math.max(0, x1), height);
            context.fillRect(Math.min(width, x2), 0, Math.max(0, width - x2), height);
            context.strokeStyle = WAVE_COLOR;
            context.lineWidth = 2;
            context.strokeRect(x1, 1, x2 - x1, height - 2);
            context.fillStyle = WAVE_COLOR;
            for (const x of [x1, x2]) {
                if (x >= 0 && x <= width) context.fillRect(Math.min(width - 6, Math.max(0, x - 3)), center - 12, 6, 24);
            }
        };
        draw();
        const observer = new ResizeObserver(draw);
        observer.observe(canvas);
        return () => observer.disconnect();
    }, [track, start, end, viewStart, viewEnd, duration]);

    function hit(event: React.PointerEvent<HTMLElement>, overview: boolean) {
        const rect = event.currentTarget.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const origin = overview ? 0 : viewStart;
        const scale = rect.width / (overview ? duration : viewDuration);
        const left = (start - origin) * scale;
        const right = (end - origin) * scale;
        const grip = Math.min(9, (right - left) / 4);
        if (x >= left - 9 && x <= left + grip) return "start";
        if (x >= right - grip && x <= right + 9) return "end";
        if (x > left && x < right) return "move";
        return null;
    }

    function focusEdge(time: number) {
        setOffset(time - viewDuration / 2);
    }

    // Freeze the scale on pointer-down, even when the overview pans the detail.
    function gestures(overview: boolean) {
        return {
            onPointerDown(event: React.PointerEvent<HTMLElement>) {
                const mode = hit(event, overview);
                if (!mode || event.button !== 0 || drag.current) return;
                const secondsPerPixel = (overview ? duration : viewDuration) / event.currentTarget.getBoundingClientRect().width;
                drag.current = { mode, id: event.pointerId, x: event.clientX, secondsPerPixel, start, end };
                if (overview && mode !== "move") focusEdge(mode === "start" ? start : end);
                event.currentTarget.setPointerCapture(event.pointerId);
            },
            onPointerMove(event: React.PointerEvent<HTMLElement>) {
                const d = drag.current;
                const canvas = event.currentTarget;
                const mode = d?.mode ?? hit(event, overview);
                canvas.style.cursor = mode === "move" ? (d ? "grabbing" : "grab") : mode ? "ew-resize" : "default";
                if (!d || d.id !== event.pointerId) return;
                const delta = (event.clientX - d.x) * d.secondsPerPixel;
                const min = Math.min(.001, duration);
                if (d.mode === "move") {
                    const shift = Math.max(-d.start, Math.min(duration - d.end, delta));
                    if (overview) focusEdge((d.start + d.end) / 2 + shift);
                    onRangeChange(d.start + shift, Math.min(duration, d.end + shift));
                } else if (d.mode === "start") {
                    const next = Math.max(0, Math.min(d.start + delta, d.end - min));
                    if (overview) focusEdge(next);
                    onRangeChange(next, d.end);
                } else {
                    const next = Math.min(duration, Math.max(d.end + delta, d.start + min));
                    if (overview) focusEdge(next);
                    onRangeChange(d.start, next);
                }
            },
            onLostPointerCapture(event: React.PointerEvent<HTMLElement>) {
                if (drag.current?.id === event.pointerId) drag.current = null;
                event.currentTarget.style.cursor = "default";
            },
        };
    }

    return <>
        <div className={styles.timeLabels}>
            {[0, .25, .5, .75, 1].map(f => <span key={f} style={{ left: f * 100 + "%" }}>{(viewStart + f * viewDuration).toFixed(3)}</span>)}
            {zoom > 1 && <input type="range" aria-label="Pan zoomed waveform" title="Drag to pan"
                min={0} max={duration - viewDuration} step="any" value={viewStart}
                onChange={e => setOffset(e.currentTarget.valueAsNumber)} />}
        </div>
        <div className={styles.waveformFrame}>
            <canvas ref={canvasRef} className={styles.waveform} aria-label="Loop selection"
                title="Drag the selection to move it, or drag either edge to resize"
                {...gestures(false)}
            />
        </div>
        {zoom > 1 && <div className={styles.overview}>
            <button onClick={() => focusEdge(start)} title="Center the start handle">Start</button>
            <div className={styles.rail} {...gestures(true)} title="Full track · drag the range or either edge">
                <div className={styles.selection} style={{ left: start / duration * 100 + "%", width: (end - start) / duration * 100 + "%" }} />
                <div className={styles.viewport} style={{ left: viewStart / duration * 100 + "%", width: 100 / zoom + "%" }} />
            </div>
            <button onClick={() => focusEdge(end)} title="Center the end handle">End</button>
        </div>}
    </>;
}

export default function TrackDetailDrawer({ track, onClose, onChange }: TrackDetailDrawerProps) {
    const duration = track.audio!.durationSeconds;
    const [zoom, setZoom] = useState(1);
    const start = track.trimStart ?? Math.min(duration * .56, Math.max(0, duration - 1.5));
    const end = track.trimEnd ?? Math.min(duration, start + Math.max(.2, duration * .38));
    const [showFX, setShowFX] = useState(false);
    const [playing, setPlaying] = useState(false);
    const [error, setError] = useState("");
    const timer = useRef<number | undefined>(undefined);
    function stop() {
        if (timer.current === undefined) return;
        window.clearTimeout(timer.current);
        timer.current = undefined;
        void invoke("stop_preview").catch(console.error);
        setPlaying(false);
    }
    useEffect(() => () => stop(), []);
    function preview() {
        if (playing) return stop();
        setError("");
        setPlaying(true);
        const id = window.setTimeout(() => {
            timer.current = undefined;
            setPlaying(false);
        }, (end - start) * 1000);
        timer.current = id;
        invoke("preview_region", { id: track.audio!.id, start, end, gain: track.volume / 100 }).catch(() => {
            if (timer.current !== id) return;
            stop();
            setError("Preview unavailable");
        });
    }
    function apply() {
        stop();
        const source = track.audio!.peaks;
        const scale = source.length / duration;
        const peaks = source.slice(Math.floor(start * scale), Math.ceil(end * scale));
        onChange({ ...track, appliedTrim: { start, end, peaks } });
    }
    const applied = track.appliedTrim?.start === start && track.appliedTrim.end === end;
    function updateRange(trimStart: number, trimEnd: number) {
        stop();
        onChange({ ...track, trimStart, trimEnd });
    }
    function commit(input: HTMLInputElement, left: boolean) {
        if (input.value === input.defaultValue) return;
        const n = input.valueAsNumber;
        const min = Math.min(.001, duration);
        const next = left ? Math.max(0, Math.min(n, end - min)) : Math.min(duration, Math.max(n, start + min));
        input.value = input.defaultValue;
        if (Number.isFinite(n)) updateRange(left ? next : start, left ? end : next);
    }

    return <section className={styles.drawer} aria-label={`${track.name} track editor`}>
        <div className={styles.editor}>
            <header className={styles.header}>
                <strong>Track View</strong><span className={styles.divider}>|</span><span>{track.name}</span>
                <div className={styles.zoom}>
                    <button className={styles.fxButton} aria-expanded={showFX} onClick={() => setShowFX(!showFX)}>FX</button>
                    <span>Zoom</span><button onClick={() => setZoom((value) => Math.max(1, value - 1))}>−</button><button onClick={() => setZoom((value) => Math.min(8, value + 1))}>＋</button><button className={styles.close} aria-label="Close track view" onClick={onClose}>×</button></div>
            </header>
            <div className={styles.body}>
                <DetailedWaveform track={track} start={start} end={end} zoom={zoom} onRangeChange={updateRange} />
            </div>
        </div>
        <EffectsPanel track={track} onChange={onChange} expanded={showFX} />
        <div className={styles.cropBar}>
            <div className={styles.fields}>
                <label>Start<input type="number" step="0.001" key={start} defaultValue={start.toFixed(3)} onBlur={e => commit(e.currentTarget, true)} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }} /><small>s</small></label>
                <label>End<input type="number" step="0.001" key={end} defaultValue={end.toFixed(3)} onBlur={e => commit(e.currentTarget, false)} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }} /><small>s</small></label>
                <label>Loop crossfade<input disabled type="number" value={track.crossfadeMs ?? 15} /><small>ms</small></label>
            </div>
            <footer>
                <button onClick={preview}>{playing ? "■ Stop" : "▶ Preview"}</button>
                <span role="status">{error || (end - start).toFixed(3) + " s"}</span>
                <button className={styles.apply} onClick={apply}>{applied ? "✓ Applied" : "Apply Trim"}</button>
            </footer>
        </div>
    </section>;
}
