import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Phone, PhoneOff, Video, VideoOff } from 'lucide-react';
import type { ConversationItem } from '../types/hub';
import { formatAudioDuration } from '../utils/hubLogic';
import { Avatar } from './GlassUI';

interface ChatCallModalProps {
  conversation: ConversationItem;
  mode: 'voice' | 'video';
  direction?: 'outgoing' | 'incoming';
  onClose: () => void;
}

export const ChatCallModal: React.FC<ChatCallModalProps> = ({
  conversation,
  mode,
  direction = 'outgoing',
  onClose,
}) => {
  const [callState, setCallState] = useState<'incoming' | 'local_preview'>(
    direction === 'incoming' ? 'incoming' : 'local_preview',
  );
  const [muted, setMuted] = useState(false);
  const [cameraOn, setCameraOn] = useState(mode === 'video');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [deviceStatus, setDeviceStatus] = useState<string>('Checking local device…');

  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Acquire real local audio/video stream when active
  useEffect(() => {
    if (callState !== 'local_preview') return;
    let cancelled = false;

    const startLocalMedia = async () => {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setDeviceStatus('Camera & microphone API unavailable in this browser.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: mode === 'video',
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current && mode === 'video') {
          videoRef.current.srcObject = stream;
        }
        setDeviceStatus(
          'Local media active. Remote calling requires a WebRTC signaling/TURN server.',
        );
      } catch {
        if (!cancelled) {
          setDeviceStatus(
            'Mic/camera permission denied or unavailable. Remote calling requires signaling/TURN setup.',
          );
        }
      }
    };

    void startLocalMedia();

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [callState, mode]);

  // Real microphone track mute toggle
  useEffect(() => {
    streamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !muted;
    });
  }, [muted]);

  // Real camera track on/off toggle & re-attach stream when video remounts
  useEffect(() => {
    streamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = cameraOn;
    });
    if (cameraOn && mode === 'video' && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraOn, mode, callState]);

  // Elapsed timer while call preview is active
  useEffect(() => {
    if (callState !== 'local_preview') return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [callState]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[76] flex items-center justify-center bg-[#101014]/88 backdrop-blur-xl p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${mode === 'video' ? 'Video' : 'Voice'} call with ${conversation.peerName}`}
    >
      <div className="hub-chat-shell liquid-modal-in w-full max-w-sm rounded-[32px] p-6 sm:p-7 flex flex-col items-center text-center space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[var(--chat-accent)]">
            {callState === 'incoming'
              ? `Incoming ${mode} call`
              : mode === 'video'
                ? 'Video call · Local check'
                : 'Voice call · Local check'}
          </p>
          {callState === 'local_preview' && (
            <p className="text-xs text-[#F0EDF2]/55 tabular-nums">
              {formatAudioDuration(elapsedSec)}
            </p>
          )}
        </div>

        {/* Real local camera preview or avatar */}
        {mode === 'video' && callState === 'local_preview' && cameraOn ? (
          <div className="w-full aspect-[4/3] rounded-2xl overflow-hidden bg-[#101014] border border-[#F0EDF2]/12 relative">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="h-full w-full object-cover scale-x-[-1]"
            />
            <span className="absolute bottom-2 left-2 rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] text-[#F0EDF2]/80">
              Your camera
            </span>
          </div>
        ) : (
          <div className="relative">
            <div
              className="absolute -inset-3 rounded-full border border-[var(--chat-accent)]/25 animate-pulse"
              aria-hidden="true"
            />
            <Avatar
              initials={conversation.peerInitials}
              tone={conversation.peerTone}
              alt={conversation.peerName}
              size="xl"
            />
          </div>
        )}

        <div className="space-y-1">
          <h2 className="font-[var(--font-display)] text-2xl font-bold text-[#F0EDF2]">
            {conversation.peerName}
          </h2>
          <p className="text-xs text-[#F0EDF2]/56">
            @{conversation.peerUsername}
            {conversation.peerCollege ? ` · ${conversation.peerCollege}` : ''}
          </p>
        </div>

        <p className="text-[11px] text-[#F0EDF2]/50 max-w-xs leading-relaxed">
          {callState === 'incoming'
            ? 'Accept to enable local device preview, or decline to dismiss.'
            : deviceStatus}
        </p>

        {callState === 'incoming' ? (
          <div className="flex items-center justify-center gap-6 pt-2">
            <button
              type="button"
              onClick={onClose}
              aria-label="Decline call"
              className="h-14 w-14 rounded-full bg-rose-500/85 hover:bg-rose-500 border border-rose-300/40 text-white flex items-center justify-center shadow-lg transition active:scale-95"
            >
              <PhoneOff className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setCallState('local_preview')}
              aria-label="Accept call"
              className="h-14 w-14 rounded-full bg-emerald-500/85 hover:bg-emerald-500 border border-emerald-300/40 text-white flex items-center justify-center shadow-lg transition active:scale-95"
            >
              <Phone className="h-5 w-5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => setMuted((v) => !v)}
              aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
              className={`h-12 w-12 rounded-full flex items-center justify-center transition border ${
                muted
                  ? 'bg-[var(--chat-accent)]/26 border-[var(--chat-accent)]/45 text-[#F0EDF2]'
                  : 'hub-chat-orb text-[#F0EDF2]/85'
              }`}
            >
              {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </button>

            {mode === 'video' && (
              <button
                type="button"
                onClick={() => setCameraOn((v) => !v)}
                aria-label={cameraOn ? 'Turn camera off' : 'Turn camera on'}
                className={`h-12 w-12 rounded-full flex items-center justify-center transition border ${
                  !cameraOn
                    ? 'bg-[var(--chat-accent)]/26 border-[var(--chat-accent)]/45 text-[#F0EDF2]'
                    : 'hub-chat-orb text-[#F0EDF2]/85'
                }`}
              >
                {cameraOn ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
              </button>
            )}


            <button
              type="button"
              onClick={onClose}
              aria-label="End call"
              className="h-12 w-12 rounded-full bg-rose-500/85 hover:bg-rose-500 border border-rose-300/40 text-white flex items-center justify-center shadow-lg transition active:scale-95"
            >
              <PhoneOff className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
