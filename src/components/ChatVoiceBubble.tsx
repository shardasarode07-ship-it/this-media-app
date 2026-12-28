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
        className={`h-9 w-9 rounded-[10px] flex items-center justify-center shrink-0 transition border active:scale-95 ${
          isMine
            ? 'bg-[#00F0FF] border-[#00F0FF] text-[#060913] hover:brightness-110'
            : 'bg-[#141B2D] border-white/[0.12] text-[#00F0FF] hover:border-[#00F0FF]/45'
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
                  backgroundColor: lit ? '#00F0FF' : 'rgba(142, 155, 176, 0.3)',
                }}
              />
            );
          })}
        </div>

        <div className="flex items-center justify-between text-[10.5px] font-mono text-[#8E9BB0] tabular-nums">
          <span>{displayTime}</span>
          <button
            type="button"
            onClick={handleCycleSpeed}
            aria-label={`Playback speed ${speed}x`}
            className="px-2 py-0.5 rounded-[6px] bg-[#141B2D] border border-white/[0.08] hover:border-[#00F0FF]/40 text-[10px] font-semibold text-[#F3F6FC] transition whitespace-nowrap"
          >
            {speed}x
          </button>
        </div>
      </div>
    </div>
  );
};
