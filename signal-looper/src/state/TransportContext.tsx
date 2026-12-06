import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type Dispatch,
    type ReactNode,
    type SetStateAction,
} from "react";

export type TransportState = "stopped" | "playing" | "paused";

interface TransportValue {
    bpm: number;
    setBpm: (bpm: number) => void;
    beatsPerBar: number;
    setBeatsPerBar: (beats: number) => void;
    /** Loop length in bars. */
    bars: number;
    setBars: (bars: number) => void;
    transport: TransportState;
    setTransport: Dispatch<SetStateAction<TransportState>>;
    /** Loop length in seconds at the current tempo. */
    loopSeconds: number;
    /**
     * Where the playhead is right now, in seconds from the start of the loop.
     * Read it inside requestAnimationFrame instead of storing it in state, so the
     * playhead can move at 60fps without re-rendering the whole app.
     */
    getPosition: () => number;
}

const TransportContext = createContext<TransportValue | null>(null);

// Shared timing state for the transport bar and the track view, so the ruler,
// grid, playhead and position readout all follow the same tempo and play state.
export function TransportProvider({ children }: { children: ReactNode }) {
    const [bpm, setBpm] = useState(120);
    const [beatsPerBar, setBeatsPerBar] = useState(4);
    const [bars, setBars] = useState(4);
    const [transport, setTransport] = useState<TransportState>("stopped");

    const loopSeconds = (bars * beatsPerBar * 60) / bpm;

    // The play clock. `offset` is time already played; `startedAt` is when the
    // current play began (performance.now() in ms), or null while not playing.
    const clock = useRef<{ offset: number; startedAt: number | null }>({ offset: 0, startedAt: null });
    const loopRef = useRef(loopSeconds);
    loopRef.current = loopSeconds;

    useEffect(() => {
        const c = clock.current;
        const now = performance.now();
        if (transport === "playing") {
            if (c.startedAt === null) c.startedAt = now;
        } else {
            if (c.startedAt !== null) c.offset += (now - c.startedAt) / 1000;
            c.startedAt = null;
            if (transport === "stopped") c.offset = 0;
        }
    }, [transport]);

    const getPosition = useCallback(() => {
        const c = clock.current;
        const elapsed = c.offset + (c.startedAt === null ? 0 : (performance.now() - c.startedAt) / 1000);
        const loop = loopRef.current;
        return loop > 0 ? elapsed % loop : 0;
    }, []);

    const value = useMemo(
        () => ({ bpm, setBpm, beatsPerBar, setBeatsPerBar, bars, setBars, transport, setTransport, loopSeconds, getPosition }),
        [bpm, beatsPerBar, bars, transport, loopSeconds, getPosition],
    );

    return <TransportContext.Provider value={value}>{children}</TransportContext.Provider>;
}

export function useTransport() {
    const value = useContext(TransportContext);
    if (!value) throw new Error("useTransport must be used inside <TransportProvider>");
    return value;
}

/**
 * Calls `onFrame` every animation frame while `active`, and once whenever
 * anything in `redrawOn` changes (e.g. stop, or a tempo change while paused).
 */
export function useAnimationFrame(onFrame: () => void, active: boolean, redrawOn: unknown[] = []) {
    const cb = useRef(onFrame);
    cb.current = onFrame;
    useEffect(() => {
        // Starts on the next frame, after TransportProvider has updated the clock
        // for this change (parent effects run after child effects).
        let id = requestAnimationFrame(function tick() {
            cb.current();
            if (active) id = requestAnimationFrame(tick);
        });
        return () => cancelAnimationFrame(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [active, ...redrawOn]);
}
