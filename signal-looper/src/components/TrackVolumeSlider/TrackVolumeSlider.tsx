import type { CSSProperties } from "react";
import styles from "./TrackVolumeSlider.module.css";

interface TrackVolumeSliderProps {
    /** 0..100 */
    value: number;
    onChange: (value: number) => void;
    label: string;
}

// Figma "Volume Slider" inside "Track Header": mauve fill, surface1 track, round thumb.
export default function TrackVolumeSlider({ value, onChange, label }: TrackVolumeSliderProps) {
    return (
        <input
            className={styles.slider}
            type="range"
            min={0}
            max={100}
            value={value}
            aria-label={label}
            aria-valuetext={`${value}%`}
            onChange={(e) => onChange(Number(e.target.value))}
            style={{ "--fill": `${value}%` } as CSSProperties}
        />
    );
}
