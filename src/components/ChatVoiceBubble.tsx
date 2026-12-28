import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { VoiceMessageData } from '../types/hub';
import { formatAudioDuration } from '../utils/hubLogic';

interface ChatVoiceBubbleProps {
  voice: VoiceMessageData;
  isMine: boolean;
}

const SPEED_STEPS = [1, 1.5, 2] as const;

export const ChatVoiceBubble: React.FC<ChatVoiceBubbleProps> = ({ voice, isMine }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [speedIdx, setSpeedIdx] = useState(0);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const loadedUrlRef = useRef<string | undefined>(undefined);
  const speed = SPEED_STEPS[speedIdx];

  const durationSec = Math.max(1, voice.durationSec || 1);
  const bars = voice.waveform.length > 0 ? voice.waveform : [0.35, 0.55, 0.8, 0.5, 0.72, 0.4, 0.65, 0.45];

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
        loadedUrlRef.current = undefined;
      }
    };
  }, []);

  useEffect(() => {
    if (loadedUrlRef.current !== voice.url) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      loadedUrlRef.current = voice.url;
      setIsPlaying(false);
      setProgress(0);
      setPlaybackError(null);
    }
  }, [voice.url]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  const togglePlayback = () => {
    if (!voice.url) {
      setPlaybackError('Audio file unavailable');
      return;
    }

    if (isPlaying) {
      audioRef.current?.pause();
      setIsPlaying(false);
      return;
    }

    setPlaybackError(null);
    if (!audioRef.current || loadedUrlRef.current !== voice.url) {
      const audio = new Audio(voice.url);
      loadedUrlRef.current = voice.url;
      audio.playbackRate = speed;
      audio.addEventListener('timeupdate', () => {
        if (audio.duration > 0) {
          setProgress(Math.min(1, audio.currentTime / audio.duration));
        }
      });
      audio.addEventListener('ended', () => {
        setIsPlaying(false);
        setProgress(0);
      });
      audio.addEventListener('error', () => {
        setIsPlaying(false);
        setPlaybackError('Unable to play audio');
      });
      audioRef.current = audio;
    }

    audioRef.current.playbackRate = speed;
    void audioRef.current
      .play()
      .then(() => {
        setIsPlaying(true);
      })
      .catch(() => {
        setIsPlaying(false);
        setPlaybackError('Playback blocked or unavailable');
      });
  };

  const handleSeek = (ratio: number) => {
    if (!voice.url) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    setProgress(clamped);
    if (audioRef.current && Number.isFinite(audioRef.current.duration) && audioRef.current.duration > 0) {
      audioRef.current.currentTime = clamped * audioRef.current.duration;
    }
  };

  const handleCycleSpeed = () => {
    setSpeedIdx((prev) => (prev + 1) % SPEED_STEPS.length);
  };

  const activeBarCount = Math.floor(progress * bars.length);
  const currentSec = progress * durationSec;
  const displayTime = playbackError
    ? playbackError
    : isPlaying || currentSec >= 1
      ? formatAudioDuration(currentSec)
      : formatAudioDuration(durationSec);

  return (
    <div className="flex items-center gap-2.5 min-w-[210px] sm:min-w-[244px] py-0.5">
      <button
        type="button"
        onClick={togglePlayback}
        aria-label={isPlaying ? 'Pause voice message' : 'Play voice message'}
        className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 transition border active:scale-95 ${
          isMine
            ? 'bg-[var(--chat-accent)]/20 border-[var(--chat-accent)]/35 text-[#F0EDF2] hover:bg-[var(--chat-accent)]/30'
            : 'bg-[#F0EDF2]/10 border-[#F0EDF2]/14 text-[#F0EDF2] hover:bg-[#F0EDF2]/16'
        }`}
      >
        {isPlaying ? (
          <Pause className="h-4 w-4" />
        ) : (
          <Play className="h-4 w-4 translate-x-[1px]" />
        )}
      </button>

      <div className="flex-1 min-w-0 space-y-1">
        <div
          className="flex items-center gap-[3px] h-7 cursor-pointer"
          role="slider"
          aria-label="Voice message waveform"
          aria-valuemin={0}
          aria-valuemax={Math.round(durationSec)}
          aria-valuenow={Math.round(progress * durationSec)}
          tabIndex={0}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            handleSeek((e.clientX - rect.left) / rect.width);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') handleSeek(progress + 0.1);
            if (e.key === 'ArrowLeft') handleSeek(progress - 0.1);
          }}
        >
          {bars.map((height, idx) => {
            const lit = idx < activeBarCount || (progress > 0 && idx === activeBarCount);
            return (
              <span
                key={idx}
                className="flex-1 rounded-full transition-colors duration-150 min-w-[2px]"
                style={{
                  height: `${Math.max(22, Math.round(height * 100))}%`,
                  backgroundColor: lit
                    ? 'rgba(var(--chat-accent-rgb), 0.95)'
                    : 'rgba(240, 237, 242, 0.24)',
                }}
              />
            );
          })}
        </div>

        <div className="flex items-center justify-between text-[11px] text-[#F0EDF2]/65 tabular-nums">
          <span>{displayTime}</span>
          <button
            type="button"
            onClick={handleCycleSpeed}
            aria-label={`Playback speed ${speed}x`}
            className="px-1.5 py-0.5 rounded-full bg-[#F0EDF2]/[0.08] hover:bg-[#F0EDF2]/[0.14] text-[10px] font-medium text-[#F0EDF2]/90 transition whitespace-nowrap"
          >
            {speed}x
          </button>
        </div>
      </div>
    </div>
  );
};
