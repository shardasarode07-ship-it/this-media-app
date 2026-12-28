import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  FileText,
  Film,
  Image as ImageIcon,
  Images,
  Mic,
  Pause,
  Play,
  Plus,
  Send,
  Smile,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import type {
  MessageAttachment,
  MessageItem,
  MessageReplyRef,
  VoiceMessageData,
} from '../types/hub';
import {
  FIELD_LIMITS,
  formatAudioDuration,
  formatFileSize,
  generateWaveformSamples,
  makeSafeId,
  sanitizeText,
} from '../utils/hubLogic';

interface ChatComposerProps {
  replyTo: MessageReplyRef | null;
  editingMessage: MessageItem | null;
  onClearReply: () => void;
  onCancelEdit: () => void;
  onSaveEdit: (messageId: string, nextText: string) => void;
  onSendMessage: (payload: {
    text: string;
    attachments?: MessageAttachment[];
    replyTo?: MessageReplyRef;
  }) => void;
  onSendVoice: (voice: VoiceMessageData, replyTo?: MessageReplyRef) => void;
  onNotice?: (message: string) => void;
}

const QUICK_EMOJIS = [
  '❤️', '😂', '😮', '🔥', '👍', '🙌',
  '😍', '😊', '🥹', '😎', '🎉', '💫',
  '☕', '📸', '🎵', '🌙', '✨', '👀',
] as const;

interface RecordedDraft {
  url: string;
  durationSec: number;
  waveform: number[];
}

export const ChatComposer: React.FC<ChatComposerProps> = ({
  replyTo,
  editingMessage,
  onClearReply,
  onCancelEdit,
  onSaveEdit,
  onSendMessage,
  onSendVoice,
  onNotice,
}) => {
  const [draft, setDraft] = useState('');
  const [queuedAttachments, setQueuedAttachments] = useState<MessageAttachment[]>([]);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);

  // Voice recording & preview-before-send state
  const [isRecording, setIsRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [recBars, setRecBars] = useState<number[]>(() => generateWaveformSamples(2, 22));
  const [recordedDraft, setRecordedDraft] = useState<RecordedDraft | null>(null);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const composerRootRef = useRef<HTMLDivElement | null>(null);
  const queuedRef = useRef<MessageAttachment[]>([]);
  const recordedDraftRef = useRef<RecordedDraft | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const multiInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recTimerRef = useRef<number | null>(null);
  const recSecondsRef = useRef(0);
  const cancelRecordingRef = useRef(false);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  queuedRef.current = queuedAttachments;
  recordedDraftRef.current = recordedDraft;

  // Close attachment/emoji popovers on Escape or outside click
  useEffect(() => {
    if (!attachMenuOpen && !emojiOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (composerRootRef.current && !composerRootRef.current.contains(e.target as Node)) {
        setAttachMenuOpen(false);
        setEmojiOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAttachMenuOpen(false);
        setEmojiOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [attachMenuOpen, emojiOpen]);

  // Populate draft when editing an existing message
  useEffect(() => {
    if (editingMessage) {
      setDraft(editingMessage.text);
      setAttachMenuOpen(false);
      setEmojiOpen(false);
      window.setTimeout(() => textareaRef.current?.focus(), 0);
    }
  }, [editingMessage]);

  // Auto-resize message input smoothly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [draft]);

  // Cleanup recorder & preview audio on unmount
  useEffect(() => {
    return () => {
      if (recTimerRef.current !== null) window.clearInterval(recTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        cancelRecordingRef.current = true;
        mediaRecorderRef.current.stop();
      }
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }
      queuedRef.current.forEach((att) => {
        if (att.url.startsWith('blob:')) URL.revokeObjectURL(att.url);
      });
      if (recordedDraftRef.current?.url.startsWith('blob:')) {
        URL.revokeObjectURL(recordedDraftRef.current.url);
      }
    };
  }, []);

  const MAX_ATTACHMENT_BYTES = 15 * 1024 * 1024;

  const handleFilesSelected = (
    files: FileList | null,
    forcedKind?: 'image' | 'video' | 'file',
  ) => {
    if (!files || files.length === 0) return;
    const next: MessageAttachment[] = [];
    let skippedOversized = 0;
    Array.from(files).slice(0, 6).forEach((file) => {
      if (file.size > MAX_ATTACHMENT_BYTES) {
        skippedOversized += 1;
        return;
      }
      const kind: 'image' | 'video' | 'file' =
        forcedKind ||
        (file.type.startsWith('image/')
          ? 'image'
          : file.type.startsWith('video/')
            ? 'video'
            : 'file');
      next.push({
        id: makeSafeId('att'),
        kind,
        name: file.name,
        url: URL.createObjectURL(file),
        sizeBytes: file.size,
        mimeType: file.type || undefined,
        isLocalPreviewOnly: true,
      });
    });
    if (skippedOversized > 0) {
      onNotice?.(
        skippedOversized === 1
          ? '1 file skipped — attachments must be 15 MB or smaller.'
          : `${skippedOversized} files skipped — attachments must be 15 MB or smaller.`,
      );
    }
    if (next.length > 0) {
      setQueuedAttachments((prev) => {
        const merged = [...prev, ...next];
        if (merged.length > 6) {
          merged.slice(6).forEach((att) => {
            if (att.url.startsWith('blob:')) URL.revokeObjectURL(att.url);
          });
        }
        return merged.slice(0, 6);
      });
    }
    setAttachMenuOpen(false);
  };

  const removeQueuedAttachment = (id: string) => {
    setQueuedAttachments((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.url.startsWith('blob:')) {
        URL.revokeObjectURL(target.url);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const submitMessage = () => {
    const cleaned = sanitizeText(draft, FIELD_LIMITS.messageMax);

    if (editingMessage) {
      if (!cleaned) return;
      onSaveEdit(editingMessage.id, cleaned);
      setDraft('');
      onCancelEdit();
      if (textareaRef.current) textareaRef.current.style.height = 'auto';
      return;
    }

    if (!cleaned && queuedAttachments.length === 0) return;
    const sentAttachments = queuedAttachments.length > 0 ? queuedAttachments : undefined;
    queuedRef.current = [];
    onSendMessage({
      text: cleaned,
      attachments: sentAttachments,
      replyTo: replyTo ?? undefined,
    });
    setDraft('');
    setQueuedAttachments([]);
    setEmojiOpen(false);
    setAttachMenuOpen(false);
    onClearReply();
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const stopRecTimer = () => {
    if (recTimerRef.current !== null) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
  };

  const cleanupStream = () => {
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStreamRef.current = null;
  };

  const clearRecordedDraft = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    setPreviewPlaying(false);
    if (recordedDraft?.url) {
      URL.revokeObjectURL(recordedDraft.url);
    }
    setRecordedDraft(null);
  };

  const startRecording = async () => {
    setMicError(null);
    setAttachMenuOpen(false);
    setEmojiOpen(false);
    clearRecordedDraft();

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setMicError('Microphone recording is unavailable in this browser.');
      onNotice?.('Microphone recording is unavailable here.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      chunksRef.current = [];
      cancelRecordingRef.current = false;

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        stopRecTimer();
        cleanupStream();
        const duration = Math.max(1, recSecondsRef.current);
        const canceled = cancelRecordingRef.current;
        setIsRecording(false);
        setRecSeconds(0);
        recSecondsRef.current = 0;

        if (!canceled && chunksRef.current.length > 0) {
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          const url = URL.createObjectURL(blob);
          setRecordedDraft({
            url,
            durationSec: duration,
            waveform: generateWaveformSamples(Date.now() % 100, 26),
          });
        }
        chunksRef.current = [];
      };

      recorder.start();
      setIsRecording(true);
      setRecSeconds(0);
      recSecondsRef.current = 0;
      recTimerRef.current = window.setInterval(() => {
        recSecondsRef.current += 1;
        setRecSeconds(recSecondsRef.current);
        setRecBars(generateWaveformSamples(recSecondsRef.current * 1.3, 22));
      }, 1000);
    } catch {
      cleanupStream();
      setMicError('Allow microphone access to record a voice note.');
      onNotice?.('Microphone access was blocked.');
    }
  };

  const cancelRecording = () => {
    cancelRecordingRef.current = true;
    stopRecTimer();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      cleanupStream();
      setIsRecording(false);
      setRecSeconds(0);
      recSecondsRef.current = 0;
    }
  };

  const stopRecordingForPreview = () => {
    cancelRecordingRef.current = false;
    stopRecTimer();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const toggleDraftPreview = () => {
    if (!recordedDraft) return;
    if (previewPlaying) {
      previewAudioRef.current?.pause();
      setPreviewPlaying(false);
      return;
    }
    if (!previewAudioRef.current) {
      const audio = new Audio(recordedDraft.url);
      audio.addEventListener('ended', () => setPreviewPlaying(false));
      previewAudioRef.current = audio;
    }
    void previewAudioRef.current
      .play()
      .then(() => setPreviewPlaying(true))
      .catch(() => setPreviewPlaying(false));
  };

  const sendRecordedDraft = () => {
    if (!recordedDraft) return;
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    setPreviewPlaying(false);
    const sentDraft = recordedDraft;
    recordedDraftRef.current = null;
    onSendVoice(
      {
        url: sentDraft.url,
        durationSec: sentDraft.durationSec,
        waveform: sentDraft.waveform,
        isLocalPreviewOnly: true,
      },
      replyTo ?? undefined,
    );
    setRecordedDraft(null);
    onClearReply();
  };

  const handleInsertEmoji = (emoji: string) => {
    setDraft((prev) => `${prev}${emoji}`.slice(0, FIELD_LIMITS.messageMax));
    textareaRef.current?.focus();
  };

  const canSend = editingMessage
    ? draft.trim().length > 0
    : draft.trim().length > 0 || queuedAttachments.length > 0;

  return (
    <div ref={composerRootRef} className="relative px-3 sm:px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {/* Hidden native pickers */}
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleFilesSelected(e.target.files, 'image');
          e.target.value = '';
        }}
      />
      <input
        ref={multiInputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        className="hidden"
        onChange={(e) => {
          handleFilesSelected(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          handleFilesSelected(e.target.files, 'image');
          e.target.value = '';
        }}
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          handleFilesSelected(e.target.files, 'video');
          e.target.value = '';
        }}
      />
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          handleFilesSelected(e.target.files, 'file');
          e.target.value = '';
        }}
      />

      {/* Attachment menu popover */}
      {attachMenuOpen && (
        <div
          className="absolute bottom-[calc(100%-4px)] left-3 sm:left-4 z-30 hub-chat-popover rounded-[12px] p-1.5 flex flex-col gap-0.5 min-w-[205px] liquid-modal-in"
          role="menu"
          aria-label="Attachment options"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => photoInputRef.current?.click()}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#F3F6FC] hover:bg-white/[0.08] transition text-left"
          >
            <ImageIcon className="h-4 w-4 text-[#00F0FF]" />
            Photos
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => videoInputRef.current?.click()}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#F3F6FC] hover:bg-white/[0.08] transition text-left"
          >
            <Film className="h-4 w-4 text-[#00F0FF]" />
            Videos
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => cameraInputRef.current?.click()}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#F3F6FC] hover:bg-white/[0.08] transition text-left"
          >
            <Camera className="h-4 w-4 text-[#00F0FF]" />
            Camera
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#F3F6FC] hover:bg-white/[0.08] transition text-left"
          >
            <FileText className="h-4 w-4 text-[#8B5CF6]" />
            Files
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => multiInputRef.current?.click()}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#F3F6FC] hover:bg-white/[0.08] transition text-left"
          >
            <Images className="h-4 w-4 text-[#00F0FF]" />
            Multiple media
          </button>
        </div>
      )}

      {/* Emoji picker popover */}
      {emojiOpen && (
        <div
          className="absolute bottom-[calc(100%-4px)] right-3 sm:right-4 z-30 hub-chat-popover rounded-2xl p-2.5 grid grid-cols-6 gap-1 liquid-modal-in"
          role="dialog"
          aria-label="Emoji picker"
        >
          {QUICK_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => handleInsertEmoji(emoji)}
              aria-label={`Insert ${emoji}`}
              className="h-9 w-9 rounded-xl hover:bg-white/[0.12] flex items-center justify-center text-lg transition active:scale-90"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {/* Mic fallback inline message */}
      {micError && (
        <div className="mb-2 flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-amber-500/12 border border-amber-300/25 text-xs text-amber-100">
          <span>{micError}</span>
          <button
            type="button"
            onClick={() => setMicError(null)}
            aria-label="Dismiss microphone notice"
            className="p-1 text-amber-200 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Active Edit Message Banner (solid Deep Graphite) */}
      {editingMessage && (
        <div className="mb-2 flex items-center justify-between gap-3 px-3.5 py-2 rounded-[12px] bg-[#0E1422] border border-[#00F0FF]/35">
          <div className="min-w-0">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#00F0FF]">
              Editing message
            </p>
            <p className="text-xs text-[#8E9BB0] truncate">{editingMessage.text}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDraft('');
              onCancelEdit();
            }}
            aria-label="Cancel edit"
            className="h-7 w-7 rounded-[8px] hover:bg-white/10 flex items-center justify-center text-[#8E9BB0] hover:text-[#F3F6FC] shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Active Reply Quote Banner (solid Deep Graphite) */}
      {!editingMessage && replyTo && (
        <div className="mb-2 flex items-center justify-between gap-3 px-3.5 py-2 rounded-[12px] bg-[#0E1422] border border-white/[0.08] border-l-2 border-l-[#00F0FF]/70">
          <div className="min-w-0">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#00F0FF] truncate">
              Replying to {replyTo.senderName}
            </p>
            <p className="text-xs text-[#8E9BB0] truncate">{replyTo.text}</p>
          </div>
          <button
            type="button"
            onClick={onClearReply}
            aria-label="Cancel reply"
            className="h-7 w-7 rounded-[8px] hover:bg-white/10 flex items-center justify-center text-[#8E9BB0] hover:text-[#F3F6FC] shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Queued Attachments Preview */}
      {queuedAttachments.length > 0 && (
        <div className="mb-2 flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {queuedAttachments.map((att) => (
            <div
              key={att.id}
              className="relative shrink-0 rounded-[12px] border border-white/[0.1] bg-[#0E1422] overflow-hidden"
            >
              {att.kind === 'image' ? (
                <img src={att.url} alt={att.name} className="h-16 w-16 object-cover" />
              ) : (
                <div className="h-16 px-3 flex items-center gap-2 max-w-[170px]">
                  <FileText className="h-4 w-4 text-[#00F0FF] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#F3F6FC] truncate">{att.name}</p>
                    <p className="text-[10px] font-mono text-[#8E9BB0] tabular-nums">
                      {formatFileSize(att.sizeBytes) || att.kind}
                    </p>
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={() => removeQueuedAttachment(att.id)}
                aria-label={`Remove ${att.name}`}
                className="absolute top-1 right-1 h-5 w-5 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-rose-500 transition"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Voice Recording Bar OR Preview-Before-Send Bar OR Standard Composer */}
      {isRecording ? (
        <div className="hub-composer-capsule rounded-[16px] px-3 py-2 flex items-center gap-2.5">
          <button
            type="button"
            onClick={cancelRecording}
            aria-label="Delete recording"
            className="h-9 w-9 rounded-[10px] bg-[#141B2D] border border-white/[0.08] hover:border-rose-400/40 text-[#8E9BB0] hover:text-rose-200 flex items-center justify-center shrink-0 transition"
          >
            <Trash2 className="h-4 w-4" />
          </button>

          <span className="h-2.5 w-2.5 rounded-full bg-rose-400 hub-rec-dot shrink-0" aria-hidden="true" />
          <span className="text-xs font-mono font-medium text-[#F3F6FC] tabular-nums shrink-0">
            {formatAudioDuration(recSeconds)}
          </span>

          <div className="flex-1 flex items-center gap-[3px] h-6 px-1 overflow-hidden">
            {recBars.map((h, i) => (
              <span
                key={i}
                className="flex-1 rounded-full bg-[#00F0FF] transition-all duration-150"
                style={{ height: `${Math.max(20, Math.round(h * 100))}%` }}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={stopRecordingForPreview}
            aria-label="Stop and preview recording"
            className="hub-chamfer-btn hub-chamfer-primary h-10 w-10 flex items-center justify-center shrink-0"
            style={{ ['--hub-chamfer' as string]: '8px' }}
          >
            <Square className="h-3.5 w-3.5 fill-current" />
          </button>
        </div>
      ) : recordedDraft ? (
        <div className="hub-composer-capsule rounded-[16px] px-3 py-2 flex items-center gap-2.5">
          <button
            type="button"
            onClick={clearRecordedDraft}
            aria-label="Delete recorded voice note"
            className="h-9 w-9 rounded-[10px] bg-[#141B2D] border border-white/[0.08] hover:border-rose-400/40 text-[#8E9BB0] hover:text-rose-200 flex items-center justify-center shrink-0 transition"
          >
            <Trash2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleDraftPreview}
            aria-label={previewPlaying ? 'Pause preview' : 'Play preview'}
            className="h-9 w-9 rounded-[10px] bg-[#141B2D] border border-white/[0.08] text-[#F3F6FC] hover:border-[#00F0FF]/45 flex items-center justify-center shrink-0 transition"
          >
            {previewPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-[1px]" />}
          </button>

          <div className="flex-1 flex items-center gap-[3px] h-6 px-1 overflow-hidden">
            {recordedDraft.waveform.slice(0, 22).map((h, i) => (
              <span
                key={i}
                className="flex-1 rounded-full bg-[#00F0FF]/80"
                style={{ height: `${Math.max(22, Math.round(h * 100))}%` }}
              />
            ))}
          </div>

          <span className="text-[11px] font-mono font-medium text-[#8E9BB0] tabular-nums shrink-0">
            {formatAudioDuration(recordedDraft.durationSec)}
          </span>

          <button
            type="button"
            onClick={sendRecordedDraft}
            aria-label="Send voice message"
            className="hub-chamfer-btn hub-chamfer-primary h-10 w-10 flex items-center justify-center shrink-0"
            style={{ ['--hub-chamfer' as string]: '8px' }}
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitMessage();
          }}
          className="hub-composer-capsule rounded-[16px] px-2 py-2 flex items-end gap-1.5"
        >
          {/* 1. Plus (+) attachment */}
          <button
            type="button"
            onClick={() => {
              setAttachMenuOpen((v) => !v);
              setEmojiOpen(false);
            }}
            aria-label="Add attachment"
            className={`h-10 w-10 rounded-[10px] border flex items-center justify-center shrink-0 transition active:scale-95 ${
              attachMenuOpen
                ? 'bg-[#00F0FF]/15 border-[#00F0FF]/45 text-[#00F0FF]'
                : 'bg-[#141B2D] border-white/[0.08] text-[#8E9BB0] hover:text-[#00F0FF] hover:border-[#00F0FF]/35'
            }`}
          >
            <Plus className="h-4 w-4" />
          </button>

          {/* 2. Camera */}
          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            aria-label="Open camera"
            className="h-10 w-10 rounded-[10px] bg-[#141B2D] border border-white/[0.08] flex items-center justify-center text-[#8E9BB0] hover:text-[#00F0FF] hover:border-[#00F0FF]/35 shrink-0 transition active:scale-95"
          >
            <Camera className="h-4 w-4" />
          </button>

          {/* 3. Microphone */}
          <button
            type="button"
            onClick={() => void startRecording()}
            aria-label="Record voice message"
            className="h-10 w-10 rounded-[10px] bg-[#141B2D] border border-white/[0.08] flex items-center justify-center text-[#8E9BB0] hover:text-[#00F0FF] hover:border-[#00F0FF]/35 shrink-0 transition active:scale-95"
          >
            <Mic className="h-4 w-4" />
          </button>

          {/* 4. Message input */}
          <label htmlFor="chat-message-input" className="sr-only">
            Write a message
          </label>
          <textarea
            id="chat-message-input"
            ref={textareaRef}
            rows={1}
            maxLength={FIELD_LIMITS.messageMax}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submitMessage();
              }
            }}
            placeholder={editingMessage ? 'Edit message…' : 'Message...'}
            className="flex-1 min-w-0 bg-transparent border-0 resize-none py-2.5 px-2 text-sm text-[#F3F6FC] placeholder:text-[#8E9BB0] focus:outline-none max-h-[120px] leading-snug"
          />

          {/* 5. Emoji */}
          <button
            type="button"
            onClick={() => {
              setEmojiOpen((v) => !v);
              setAttachMenuOpen(false);
            }}
            aria-label="Add emoji"
            className={`h-10 w-10 rounded-[10px] border flex items-center justify-center shrink-0 transition active:scale-95 ${
              emojiOpen
                ? 'bg-[#00F0FF]/15 border-[#00F0FF]/45 text-[#00F0FF]'
                : 'bg-[#141B2D] border-white/[0.08] text-[#8E9BB0] hover:text-[#00F0FF] hover:border-[#00F0FF]/35'
            }`}
          >
            <Smile className="h-4 w-4" />
          </button>

          {/* 6. Chamfered Geometric Electric Cyan Send (or Save Edit) */}
          <button
            type="submit"
            disabled={!canSend}
            aria-label={editingMessage ? 'Save edited message' : 'Send message'}
            className="hub-chamfer-btn hub-chamfer-primary h-10 w-11 flex items-center justify-center shrink-0 disabled:opacity-35"
            style={{ ['--hub-chamfer' as string]: '8px' }}
          >
            {editingMessage ? <Check className="h-4 w-4" /> : <Send className="h-4 w-4" />}
          </button>
        </form>
      )}
    </div>
  );
};
