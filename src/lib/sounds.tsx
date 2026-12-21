import React, { createContext, useContext, useState, useCallback, useRef } from 'react';

export type SoundName =
  | 'tap'
  | 'select'
  | 'toggle'
  | 'open'
  | 'close'
  | 'success'
  | 'coin'
  | 'delete'
  | 'pop'
  | 'wink'
  | 'tick'
  | 'strum';

interface SoundContextValue {
  muted: boolean;
  toggleMute: () => void;
  play: (name: SoundName) => void;
}

const SoundContext = createContext<SoundContextValue>({
  muted: false,
  toggleMute: () => {},
  play: () => {},
});

/**
 * Zero-file Web Audio API sound kit inspired by beUI & Kobra Systems.
 * Lazily initializes AudioContext on first user interaction.
 */
export function SoundProvider({ children }: { children: React.ReactNode }) {
  const [muted, setMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem('octopay_muted') === 'true';
    } catch {
      return false;
    }
  });

  const ctxRef = useRef<AudioContext | null>(null);

  const getCtx = useCallback(() => {
    if (typeof window === 'undefined') return null;
    if (!ctxRef.current) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) ctxRef.current = new AC();
    }
    if (ctxRef.current && ctxRef.current.state === 'suspended') {
      ctxRef.current.resume().catch(() => {});
    }
    return ctxRef.current;
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('octopay_muted', String(next));
      } catch {}
      return next;
    });
  }, []);

  const play = useCallback(
    (name: SoundName) => {
      if (muted) return;
      const ctx = getCtx();
      if (!ctx) return;

      const now = ctx.currentTime;
      const master = 0.14;

      const tone = (
        freqStart: number,
        freqEnd: number,
        dur: number,
        type: OscillatorType = 'sine',
        delay = 0,
        vol = master
      ) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freqStart, now + delay);
        if (freqEnd !== freqStart) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + delay + dur);
        }
        gain.gain.setValueAtTime(0.0001, now + delay);
        gain.gain.linearRampToValueAtTime(vol, now + delay + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.01);
      };

      switch (name) {
        case 'tap':
          tone(720, 420, 0.032, 'triangle', 0, master * 0.7);
          break;
        case 'select':
          tone(540, 760, 0.045, 'sine', 0, master * 0.65);
          break;
        case 'toggle':
          tone(460, 680, 0.055, 'sine', 0, master * 0.65);
          break;
        case 'open':
          tone(320, 560, 0.085, 'sine', 0, master * 0.55);
          break;
        case 'close':
          tone(480, 290, 0.07, 'sine', 0, master * 0.5);
          break;
        case 'pop':
          tone(420, 880, 0.06, 'sine', 0, master * 0.65);
          break;
        case 'wink':
          tone(620, 940, 0.07, 'sine', 0, master * 0.6);
          tone(940, 1180, 0.09, 'sine', 0.055, master * 0.5);
          break;
        case 'success':
          // Two warm mallet notes rising a fifth (beUI style)
          tone(523.25, 523.25, 0.12, 'sine', 0, master * 0.8);
          tone(783.99, 783.99, 0.18, 'sine', 0.075, master * 0.85);
          break;
        case 'coin':
          // Bright metallic chime for logged Cash App / Robux payment
          tone(987.77, 987.77, 0.09, 'sine', 0, master * 0.75);
          tone(1318.51, 1318.51, 0.24, 'sine', 0.065, master * 0.8);
          break;
        case 'delete':
          tone(340, 170, 0.09, 'triangle', 0, master * 0.7);
          break;
        case 'tick':
          tone(880, 620, 0.018, 'triangle', 0, master * 0.4);
          break;
        case 'strum':
          // Soft rising Bencho-style chord for 3D/Flat flip or filter switch
          tone(440, 440, 0.09, 'sine', 0, master * 0.45);
          tone(554.37, 554.37, 0.1, 'sine', 0.04, master * 0.45);
          tone(659.25, 659.25, 0.14, 'sine', 0.08, master * 0.5);
          break;
      }
    },
    [muted, getCtx]
  );

  return (
    <SoundContext.Provider value={{ muted, toggleMute, play }}>
      {children}
    </SoundContext.Provider>
  );
}

export function useSound() {
  return useContext(SoundContext);
}
