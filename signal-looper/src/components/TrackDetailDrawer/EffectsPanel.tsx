import { useState } from "react";
import type { Track } from "../TrackRow/TrackRow";
import styles from "./TrackDetailDrawer.module.css";

const presets = {
    Reverb: ["Hall", "Room", "Plate"],
    Delay: ["Slapback", "Quarter note", "Ping pong"],
    "EQ & Filter": ["Low pass", "High pass", "Bass boost"],
    Distortion: ["Warm drive", "Overdrive", "Fuzz"],
};
type Effect = keyof typeof presets;
const names = Object.keys(presets) as Effect[];

export default function EffectsPanel({ track, onChange, expanded }: {
    track: Track;
    onChange: (track: Track) => void;
    expanded: boolean;
}) {
    const [active, setActive] = useState<Effect>("Reverb");
    const [library, setLibrary] = useState(false);
    const settings = track.effects?.[active] ?? { enabled: false, preset: presets[active][0], mix: 25 };
    function update(patch: Partial<typeof settings>) {
        onChange({ ...track, effects: { ...track.effects, [active]: { ...settings, ...patch } } });
    }

    return <aside className={styles.effects} data-expanded={expanded} aria-label="Effects">
        <header><strong>{library ? "FX Library" : "Effects"}</strong><span>Audio FX inactive</span></header>
        <div className={styles.choices}>
            {names.map(name => <button key={name} aria-pressed={name === active}
                onClick={() => setActive(name)}>
                {name}{track.effects?.[name]?.enabled && <i aria-label="enabled" />}
            </button>)}
        </div>
        {library ? <div className={styles.presets}>
            {presets[active].map(preset => <button key={preset} onClick={() => {
                update({ preset, enabled: true });
                setLibrary(false);
            }}>{preset}{preset === settings.preset ? " ✓" : ""}</button>)}
        </div> : <div className={styles.settings}>
            <div><strong>{active}</strong>
                <button role="switch" aria-label={active} aria-checked={settings.enabled}
                    className={styles.toggle} onClick={() => update({ enabled: !settings.enabled })}><i /></button>
            </div>
            <label>Preset<select value={settings.preset} onChange={e => update({ preset: e.target.value })}>
                {presets[active].map(name => <option key={name}>{name}</option>)}
            </select></label>
            <label>Mix<input type="range" value={settings.mix} onChange={e => update({ mix: e.target.valueAsNumber })} />
                <output>{settings.mix}%</output></label>
        </div>}
        <button className={styles.library} onClick={() => setLibrary(!library)}>
            {library ? "‹  Back to settings" : "▦　FX Library"}
        </button>
    </aside>;
}
