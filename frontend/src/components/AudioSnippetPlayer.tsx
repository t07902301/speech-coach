import { useState, useRef, useEffect, useCallback } from 'react';

/**
 * Defines a start and end timestamp (in seconds) within an `AudioBuffer`.
 */
export interface TimeRange {
    start: number;
    end: number;
}

export interface AudioSnippetPlayerProps {
    /** Decoded Web Audio buffer to slice playback from. Playback is a no-op if null. */
    audioBuffer: AudioBuffer | null;
    /** Inclusive-style `[start, end]` window in seconds for the snippet to play. */
    timeRange: TimeRange;
}

/**
 * Plays a specific `[start, end]` segment of a Web Audio `AudioBuffer` with toggleable
 * play/stop controls. Automatically stops active playback whenever `timeRange` changes.
 *
 * @example
 * ```tsx
 * function WaveformEditor({ buffer }: { buffer: AudioBuffer | null }) {
 *   const [range, setRange] = useState<TimeRange>({ start: 1.5, end: 4.25 });
 *
 *   return (
 *     <>
 *       <RangeControls onChange="{setRange}" value="{range}"/>
 *       <AudioSnippetPlayer audioBuffer="{buffer}" timeRange="{range}"/>
 *     </>
 *   );
 * }
 * ```
 */
const AudioSnippetPlayer: React.FC<AudioSnippetPlayerProps> = ({ audioBuffer, timeRange }) => {
    const [isPlaying, setIsPlaying] = useState<boolean>(false);
    const audioCtxRef = useRef<AudioContext | null>(null);
    const activeSourceRef = useRef<AudioBufferSourceNode | null>(null);

    const stopAudio = useCallback(() => {
        if (activeSourceRef.current) {
            try {
                activeSourceRef.current.stop();
            } catch {
                // Ignore if already stopped
            }
            activeSourceRef.current.onended = null;
            activeSourceRef.current = null;
        }
        setIsPlaying(false);
    }, []);

    // Stop playback if user updates segment selection while playing
    useEffect(() => {
        stopAudio();
    }, [timeRange.start, timeRange.end, stopAudio]);

    // Clean up AudioContext on unmount
    useEffect(() => {
        return () => {
            stopAudio();
            if (audioCtxRef.current) {
                void audioCtxRef.current.close();
                audioCtxRef.current = null;
            }
        };
    }, [stopAudio]);

    const playSegment = () => {
        if (!audioBuffer) return;

        // Reuse or create AudioContext instance (webkitAudioContext for older Safari)
        if (!audioCtxRef.current) {
            const AudioContextCtor =
                window.AudioContext ||
                (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            audioCtxRef.current = new AudioContextCtor();
        }

        const ctx = audioCtxRef.current;

        if (ctx.state === 'suspended') {
            void ctx.resume();
        }

        // Stop any currently playing audio node
        stopAudio();

        const start = Math.max(0, timeRange.start);
        const duration = Math.max(0, timeRange.end - start);
        if (duration <= 0) return;

        // Create buffer source node
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);

        // Reset playing state when audio snippet ends naturally
        source.onended = () => {
            if (activeSourceRef.current === source) {
                activeSourceRef.current = null;
            }
            setIsPlaying(false);
        };

        // start(whenToPlay, offsetInSeconds, durationInSeconds)
        source.start(0, start, duration);
        activeSourceRef.current = source;
        setIsPlaying(true);
    };

    return (
        <div style={{ marginTop: '15px', padding: '10px', border: '1px solid #ccc', borderRadius: '5px' }}>
            <p>
                <strong>Selected Range:</strong> {timeRange.start.toFixed(2)}s – {timeRange.end.toFixed(2)}s
            </p>
            <button
                type="button"
                onClick={isPlaying ? stopAudio : playSegment}
                disabled={!audioBuffer}
                style={{
                    padding: '8px 16px',
                    backgroundColor: isPlaying ? '#DC3545' : '#28A745',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: audioBuffer ? 'pointer' : 'not-allowed',
                    opacity: audioBuffer ? 1 : 0.6,
                }}
            >
                {isPlaying ? 'Stop Segment' : 'Play Selected Segment'}
            </button>
        </div>
    );
};

export default AudioSnippetPlayer;