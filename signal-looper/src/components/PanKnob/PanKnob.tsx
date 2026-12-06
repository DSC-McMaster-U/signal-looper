import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import styles from "./PanKnob.module.css";

const MAX_ANGLE = 135; // degrees the indicator turns at full left/right
const DRAG_RANGE_PX = 100; // pixels of vertical drag to go from center to full left/right

interface PanKnobProps {
    /** -1 (full left) .. 0 (center) .. 1 (full right) */
    value: number;
    onChange: (value: number) => void;
    label: string;
}

const clamp = (v: number) => Math.min(1, Math.max(-1, v));
const round = (v: number) => Math.round(v * 100) / 100;

// Figma "Pan Knob": drag up/down to turn it (up = right), double-click to recenter,
// arrow keys work when focused.
export default function PanKnob({ value, onChange, label }: PanKnobProps) {
    const drag = useRef<{ startY: number; startValue: number } | null>(null);

    const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { startY: e.clientY, startValue: value };
    };
    const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
        if (!drag.current) return;
        const delta = (drag.current.startY - e.clientY) / DRAG_RANGE_PX;
        onChange(round(clamp(drag.current.startValue + delta)));
    };
    const onPointerUp = () => {
        drag.current = null;
    };
    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        const step = e.shiftKey ? 0.25 : 0.05;
        if (e.key === "ArrowUp" || e.key === "ArrowRight") onChange(round(clamp(value + step)));
        else if (e.key === "ArrowDown" || e.key === "ArrowLeft") onChange(round(clamp(value - step)));
        else if (e.key === "Home") onChange(-1);
        else if (e.key === "End") onChange(1);
        else if (e.key === "0") onChange(0);
        else return;
        e.preventDefault();
    };

    const percent = Math.round(Math.abs(value) * 100);
    const valueText = percent === 0 ? "Center" : `${percent}% ${value < 0 ? "left" : "right"}`;

    return (
        <div className={styles.panKnob}>
            <div
                className={styles.dial}
                role="slider"
                tabIndex={0}
                aria-label={label}
                aria-valuemin={-1}
                aria-valuemax={1}
                aria-valuenow={value}
                aria-valuetext={valueText}
                title={valueText}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onDoubleClick={() => onChange(0)}
                onKeyDown={onKeyDown}
            >
                <span className={styles.indicator} style={{ transform: `rotate(${value * MAX_ANGLE}deg)` }} />
            </div>
            <div className={styles.labels} aria-hidden="true">
                <span>L</span>
                <span>R</span>
            </div>
        </div>
    );
}
