import { useEffect, useRef } from "react";
import styles from "./LoopClip.module.css";

interface LoopClipProps {
    name: string;
    /** Loudness per slice, 0..1 (from the get_waveform_peaks command). */
    peaks: number[];
    /** Clip length as a fraction of the loop (1 = fills the whole lane). */
    widthFraction: number;
    onRemove: () => void;
}

const WAVE_COLOR = "#cba6f7"; // --mauve
const WAVE_HEIGHT_FRACTION = 0.5; // Figma "Waveform" is 58px tall inside the 116px clip

// Figma "Loop Clip" + "Waveform": a rounded mauve box with one vertical line per
// pixel column, centered, as tall as the audio is loud at that point.
// Drawn on a <canvas> because a real song has thousands of columns, which would
// be far too many DOM elements.
export default function LoopClip({ name, peaks, widthFraction, onRemove }: LoopClipProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const draw = () => {
            const { width, height } = canvas.getBoundingClientRect();
            const dpr = window.devicePixelRatio || 1;
            canvas.width = Math.max(1, Math.round(width * dpr));
            canvas.height = Math.max(1, Math.round(height * dpr));
            const ctx = canvas.getContext("2d");
            if (!ctx || peaks.length === 0) return;

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, width, height);
            ctx.fillStyle = WAVE_COLOR;

            const mid = height / 2;
            const maxHalf = (height * WAVE_HEIGHT_FRACTION) / 2;
            const columns = Math.floor(width);
            for (let x = 0; x < columns; x++) {
                // Each pixel column shows the loudest peak in its slice of the audio.
                const from = Math.floor((x / columns) * peaks.length);
                const to = Math.max(from + 1, Math.floor(((x + 1) / columns) * peaks.length));
                let peak = 0;
                for (let i = from; i < to && i < peaks.length; i++) peak = Math.max(peak, peaks[i]);
                const half = Math.max(0.5, peak * maxHalf);
                ctx.fillRect(x, mid - half, 1, half * 2);
            }
        };

        draw();
        // Redraw when the window (and so the clip) changes size.
        const observer = new ResizeObserver(draw);
        observer.observe(canvas);
        return () => observer.disconnect();
    }, [peaks]);

    return (
        <div className={styles.clip} style={{ width: `${Math.min(1, widthFraction) * 100}%` }} title={name}>
            <canvas className={styles.waveform} ref={canvasRef} aria-label={`${name} waveform`} role="img" />
            <button type="button" className={styles.remove} aria-label={`Remove ${name}`} onClick={onRemove}>
                ×
            </button>
        </div>
    );
}
