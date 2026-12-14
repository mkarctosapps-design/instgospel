import React, { useEffect, useRef, useState } from 'react';
import { Lock, Pause, Play, ChevronDown, ChevronUp } from 'lucide-react';
import { formatDuration } from '../utils/crypto';

interface VoicePlayerProps {
  messageId: string;
  audioUrl?: string;
  duration?: number;
  waveform?: number[];
  transcript?: string;
  isMe: boolean;
}

const DEFAULT_WAVEFORM = [38, 65, 45, 86, 58, 92, 50, 74, 42, 84, 64, 88, 52, 70, 44, 62, 36];

export const VoicePlayer: React.FC<VoicePlayerProps> = ({
  audioUrl,
  duration = 5,
  waveform = DEFAULT_WAVEFORM,
  transcript,
  isMe,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [speed, setSpeed] = useState<1 | 1.5 | 2>(1);
  const [showTranscript, setShowTranscript] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const simTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (simTimerRef.current) {
        window.clearInterval(simTimerRef.current);
      }
    };
  }, []);

  const stopPlayback = () => {
    setIsPlaying(false);
    setProgress(0);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (simTimerRef.current) {
      window.clearInterval(simTimerRef.current);
      simTimerRef.current = null;
    }
  };

  const playSynthesizedPreview = () => {
    // Clean Web Audio chime + simulated waveform progression for seeded/demo voice notes
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.14);
        gain.gain.setValueAtTime(0.05, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.26);
      }
    } catch {
      // AudioContext blocked in automated headless runs; visual progress still proceeds
    }

    const totalMs = Math.max(1500, duration * 1000);
    const stepMs = 80;
    let elapsed = progress * totalMs;

    if (simTimerRef.current) window.clearInterval(simTimerRef.current);
    simTimerRef.current = window.setInterval(() => {
      elapsed += stepMs * speed;
      const ratio = Math.min(1, elapsed / totalMs);
      setProgress(ratio);
      if (ratio >= 1) {
        stopPlayback();
      }
    }, stepMs);
  };

  const togglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      if (audioRef.current) audioRef.current.pause();
      if (simTimerRef.current) {
        window.clearInterval(simTimerRef.current);
        simTimerRef.current = null;
      }
      return;
    }

    setIsPlaying(true);

    if (audioUrl) {
      if (!audioRef.current) {
        const audio = new Audio(audioUrl);
        audioRef.current = audio;
        audio.ontimeupdate = () => {
          if (audio.duration && Number.isFinite(audio.duration)) {
            setProgress(audio.currentTime / audio.duration);
          }
        };
        audio.onended = () => stopPlayback();
      }
      audioRef.current.playbackRate = speed;
      audioRef.current.play().catch(() => {
        playSynthesizedPreview();
      });
    } else {
      playSynthesizedPreview();
    }
  };

  const cycleSpeed = () => {
    const next: 1 | 1.5 | 2 = speed === 1 ? 1.5 : speed === 1.5 ? 2 : 1;
    setSpeed(next);
    if (audioRef.current) {
      audioRef.current.playbackRate = next;
    }
  };

  const activeBars = Math.round(progress * waveform.length);
  const currentSec = Math.min(duration, Math.round(progress * duration));

  const seekToBar = (barIndex: number) => {
    const ratio = (barIndex + 1) / waveform.length;
    setProgress(ratio);
    if (audioRef.current && audioRef.current.duration && Number.isFinite(audioRef.current.duration)) {
      audioRef.current.currentTime = ratio * audioRef.current.duration;
    }
  };

  return (
    <div className="flex flex-col gap-2 min-w-[232px] sm:min-w-[268px]">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pausar mensagem de voz' : 'Reproduzir mensagem de voz'}
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-95 ${
            isMe
              ? 'bg-white/20 hover:bg-white/30 text-white'
              : 'bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20'
          }`}
        >
          {isPlaying ? (
            <Pause className="w-4 h-4" strokeWidth={1.75} />
          ) : (
            <Play className="w-4 h-4 ml-0.5" strokeWidth={1.75} />
          )}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-[3px] h-7" role="slider" aria-label="Progresso do áudio" aria-valuemin={0} aria-valuemax={duration} aria-valuenow={currentSec}>
            {waveform.map((h, i) => {
              const filled = i < activeBars;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => seekToBar(i)}
                  aria-label={`Ir para ${Math.round(((i + 1) / waveform.length) * duration)} segundos`}
                  style={{ height: `${Math.max(22, h)}%` }}
                  className={`flex-1 rounded-full transition-all duration-150 ${
                    isPlaying && filled ? 'animate-pulse' : ''
                  } ${
                    filled
                      ? isMe
                        ? 'bg-white'
                        : 'bg-blue-600 dark:bg-blue-400'
                      : isMe
                      ? 'bg-white/35 hover:bg-white/55'
                      : 'bg-zinc-300 dark:bg-zinc-600 hover:bg-zinc-400 dark:hover:bg-zinc-500'
                  }`}
                />
              );
            })}
          </div>
          <div className="flex items-center justify-between text-[11px] mt-1 font-mono opacity-85">
            <span>
              {formatDuration(currentSec)} / {formatDuration(duration)}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px]">
              <Lock className="w-2.5 h-2.5 text-emerald-500" /> E2EE
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={cycleSpeed}
          aria-label={`Velocidade de reprodução ${speed}x`}
          className={`px-2 py-1 rounded-lg text-[11px] font-mono font-semibold shrink-0 transition-colors ${
            isMe
              ? 'bg-white/15 hover:bg-white/25 text-white'
              : 'bg-zinc-200/75 dark:bg-zinc-800 hover:bg-zinc-300/70 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200'
          }`}
        >
          {speed}x
        </button>
      </div>

      {transcript && (
        <div className="pt-0.5">
          <button
            type="button"
            onClick={() => setShowTranscript(!showTranscript)}
            className={`inline-flex items-center gap-1 text-[11px] font-medium transition-opacity hover:opacity-100 opacity-85 ${
              isMe ? 'text-blue-100' : 'text-blue-600 dark:text-blue-400'
            }`}
          >
            {showTranscript ? 'Ocultar transcrição' : 'Ver transcrição'}
            {showTranscript ? (
              <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.75} />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.75} />
            )}
          </button>

          {showTranscript && (
            <p
              className={`mt-1.5 p-3 rounded-2xl text-xs leading-relaxed border ${
                isMe
                  ? 'bg-black/20 text-white/95 border-white/10'
                  : 'bg-white/80 dark:bg-[#18181B]/80 text-zinc-700 dark:text-zinc-200 border-black/5 dark:border-white/10'
              }`}
            >
              {transcript}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
