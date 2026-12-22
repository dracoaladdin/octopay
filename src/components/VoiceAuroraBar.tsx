import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, MicOff, Sparkles, X } from 'lucide-react';
import { springs } from '../lib/motion';
import { useSound } from '../lib/sounds';

interface VoiceAuroraBarProps {
  /** Hint shown while listening (e.g. 'Say "Paid $120 on Cash App to $kai for Logo, 60% Kai 40% Maya"') */
  hint: string;
  /** Compact button label before expanding */
  buttonLabel?: string;
  /** Called live on every interim & final speech update */
  onTranscript: (transcript: string) => void;
}

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: {
      0: { transcript: string };
      isFinal: boolean;
    };
  };
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const BAR_COUNT = 26;

/**
 * libraries.dev-inspired Vocal Aurora Bar:
 * - Click mic to open a sleek frosted capsule with an iridescent rainbow aurora
 *   bloom (cyan, emerald, violet, rose) & live 26-band spectrum rising from the
 *   bottom edge, driven in real-time by the browser Web Audio AnalyserNode + Web Speech API.
 */
export function VoiceAuroraBar({
  hint,
  buttonLabel = 'Voice Auto-Fill',
  onTranscript,
}: VoiceAuroraBarProps) {
  const { play } = useSound();
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [level, setLevel] = useState(0.15);
  const [bands, setBands] = useState<number[]>(() => Array(BAR_COUNT).fill(0.12));

  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  const stopAudio = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setLevel(0.12);
    setBands(Array(BAR_COUNT).fill(0.1));
  }, []);

  const stopListening = useCallback(() => {
    if (recRef.current) {
      try {
        recRef.current.onend = null;
        recRef.current.stop();
      } catch {}
      recRef.current = null;
    }
    stopAudio();
    setListening(false);
  }, [stopAudio]);

  useEffect(() => {
    return () => stopListening();
  }, [stopListening]);

  const startMicVisualizer = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.78;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        const nextBands: number[] = [];
        for (let i = 0; i < BAR_COUNT; i++) {
          // Mirror spectrum smoothly around center for a vocal wave silhouette
          const distFromCenter = Math.abs(i - (BAR_COUNT - 1) / 2) / ((BAR_COUNT - 1) / 2);
          const binIdx = Math.min(data.length - 1, Math.floor(distFromCenter * 14) + 1);
          const raw = data[binIdx] / 255;
          const shaped = Math.max(0.1, raw * (1.15 - distFromCenter * 0.45));
          sum += raw;
          nextBands.push(Math.min(1, shaped));
        }
        setBands(nextBands);
        setLevel(Math.min(1, 0.16 + (sum / BAR_COUNT) * 1.4));
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } catch {
      // Fallback gentle breathing wave if mic analyser blocked while recognition runs
      const start = performance.now();
      const loop = (now: number) => {
        const t = (now - start) / 400;
        const nextBands = Array.from({ length: BAR_COUNT }, (_, i) => {
          const dist = Math.abs(i - (BAR_COUNT - 1) / 2) / ((BAR_COUNT - 1) / 2);
          return Math.max(0.12, (0.35 + 0.25 * Math.sin(t + i * 0.45)) * (1 - dist * 0.5));
        });
        setBands(nextBands);
        setLevel(0.35 + 0.15 * Math.sin(t));
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    }
  };

  const startListening = async () => {
    setErrorMsg(null);
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (!SR) {
      setErrorMsg('Voice recognition requires Chrome, Edge, or Safari.');
      return;
    }

    play('open');
    setOpen(true);
    setTranscript('');
    setListening(true);

    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';

    rec.onresult = (e: SpeechRecognitionEventLike) => {
      let combined = '';
      for (let i = 0; i < e.results.length; i++) {
        combined += e.results[i][0].transcript + ' ';
      }
      const clean = combined.trim();
      setTranscript(clean);
      onTranscriptRef.current(clean);
    };

    rec.onerror = (e) => {
      if (e.error === 'not-allowed') {
        setErrorMsg('Microphone permission blocked. Allow mic access in your browser bar.');
      } else if (e.error !== 'no-speech') {
        setErrorMsg(`Voice error: ${e.error}`);
      }
      stopListening();
    };

    rec.onend = () => {
      setListening(false);
      stopAudio();
    };

    recRef.current = rec;
    try {
      rec.start();
      await startMicVisualizer();
    } catch {
      setErrorMsg('Could not start microphone.');
      stopListening();
    }
  };

  const handleClose = () => {
    play('close');
    stopListening();
    setOpen(false);
    setErrorMsg(null);
  };

  return (
    <div className="w-full">
      <AnimatePresence mode="wait" initial={false}>
        {!open ? (
          <motion.button
            key="voice-trigger"
            type="button"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
            onClick={startListening}
            className="glass-inset t-press w-full rounded-[14px] px-3.5 py-2.5 flex items-center justify-between gap-2.5 cursor-pointer group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                style={{
                  background:
                    'linear-gradient(135deg, rgba(56,189,248,0.28), rgba(168,85,247,0.32), rgba(236,72,153,0.28))',
                  color: 'var(--fg)',
                }}
              >
                <Mic className="w-3.5 h-3.5" />
              </span>
              <div className="text-left min-w-0">
                <div className="text-[12.5px] font-semibold leading-tight flex items-center gap-1.5">
                  {buttonLabel}
                  <Sparkles className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                </div>
                <div className="text-[11px] truncate" style={{ color: 'var(--fg-muted)' }}>
                  Speak naturally — fills fields live as you talk
                </div>
              </div>
            </div>
            <span
              className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold shrink-0"
              style={{ background: 'var(--other-bg)', color: 'var(--accent)' }}
            >
              Tap Mic
            </span>
          </motion.button>
        ) : (
          <motion.div
            key="voice-aurora-active"
            initial={{ opacity: 0, scale: 0.96, filter: 'blur(4px)' }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 0.96, filter: 'blur(4px)', transition: { duration: 0.14 } }}
            transition={springs.morph}
            className="relative overflow-hidden rounded-[22px] p-4 space-y-3"
            style={{
              background:
                'linear-gradient(180deg, rgba(16, 20, 32, 0.92) 0%, rgba(10, 14, 24, 0.96) 100%)',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              boxShadow:
                'inset 0 1px 0 rgba(255,255,255,0.22), 0 16px 40px rgba(4, 12, 32, 0.45)',
              color: '#f4f8ff',
            }}
          >
            {/* Iridescent Bottom Aurora Bloom (exact libraries.dev Voice vocal glow!) */}
            <motion.div
              animate={{
                opacity: listening ? 0.45 + level * 0.55 : 0.22,
                scaleY: listening ? 0.85 + level * 0.65 : 0.7,
                scaleX: listening ? 1 + level * 0.1 : 1,
              }}
              transition={{ duration: 0.08 }}
              style={{
                transformOrigin: 'bottom center',
                background:
                  'radial-gradient(ellipse 75% 95% at 50% 105%, rgba(52, 211, 153, 0.72) 0%, rgba(56, 189, 248, 0.75) 28%, rgba(168, 85, 247, 0.7) 54%, rgba(236, 72, 153, 0.52) 76%, transparent 94%)',
              }}
              className="pointer-events-none absolute inset-x-[-10%] bottom-[-18px] h-[92px] blur-xl"
            />

            {/* Live Vocal Spectrum Bars rising from the bottom edge */}
            <div
              className="pointer-events-none absolute inset-x-4 bottom-0 h-11 flex items-end justify-between gap-[3px] opacity-85"
              aria-hidden="true"
            >
              {bands.map((b, i) => {
                const hue = 160 + (i / BAR_COUNT) * 175; // emerald -> cyan -> violet -> rose
                return (
                  <span
                    key={i}
                    className="flex-1 rounded-t-full"
                    style={{
                      height: `${Math.max(8, Math.round(b * 100))}%`,
                      background: `linear-gradient(180deg, hsla(${hue}, 95%, 74%, 0.95), hsla(${hue}, 90%, 58%, 0.15))`,
                      transition: 'height 65ms linear',
                    }}
                  />
                );
              })}
            </div>

            {/* Live Transcript Display */}
            <div className="relative z-10 min-h-[28px]">
              {errorMsg ? (
                <div className="text-[12.5px] text-rose-300 font-medium">{errorMsg}</div>
              ) : transcript ? (
                <div className="text-[13.5px] font-medium text-white/95 leading-snug">
                  “{transcript}”
                </div>
              ) : (
                <div className="text-[14px] font-medium text-white/55">
                  {listening ? 'Listening...' : 'Paused — tap mic to speak again'}
                </div>
              )}
              {!errorMsg && (
                <div className="text-[11px] text-sky-200/60 mt-1">{hint}</div>
              )}
            </div>

            {/* Bottom Controls Row (matches the screenshot layout!) */}
            <div className="relative z-10 flex items-center justify-between gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-medium bg-white/10 border border-white/12 text-white/85">
                <span
                  className={`w-2 h-2 rounded-full ${
                    listening ? 'bg-emerald-400 animate-pulse' : 'bg-white/40'
                  }`}
                />
                Voice AI
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => (listening ? stopListening() : startListening())}
                  className="t-press t-press--icon w-9 h-9 rounded-full flex items-center justify-center cursor-pointer border border-white/20"
                  style={{
                    background: listening
                      ? 'rgba(236, 72, 153, 0.35)'
                      : 'rgba(255, 255, 255, 0.12)',
                    color: '#ffffff',
                  }}
                  aria-label={listening ? 'Stop listening' : 'Start listening'}
                >
                  {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={handleClose}
                  className="t-press t-press--icon w-9 h-9 rounded-full flex items-center justify-center cursor-pointer bg-white/12 hover:bg-white/20 border border-white/15 text-white"
                  aria-label="Close voice input"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
