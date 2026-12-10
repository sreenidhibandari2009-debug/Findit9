import React, { useEffect, useRef, useState } from 'react';
import {
  AlertOctagon,
  ImagePlus,
  Languages,
  Lock,
  Send,
  Shield,
  ShieldAlert,
} from 'lucide-react';
import { ChatMessage, Language, MatchRecord, Role } from '../types';
import { storageService } from '../services/storage';
import { translateText } from '../services/gemini';
import { runIntakePhotoPipeline } from '../agents/intakeAgent';
import { dispatchAgentNotification } from '../agents/notificationAgent';
import { maskContactInfo } from '../utils/privacy';
import { VoiceInputButton } from './VoiceInputButton';

interface MatchChatProps {
  match: MatchRecord;
  messages: ChatMessage[];
  role: Role;
  senderAlias: string;
  language: Language;
}

const TYPING_CHANNEL = 'findit_chat_typing_v1';

export const MatchChat: React.FC<MatchChatProps> = ({
  match,
  messages,
  role,
  senderAlias,
  language,
}) => {
  const [text, setText] = useState('');
  const [peerTyping, setPeerTyping] = useState<string | null>(null);
  const [sendingImage, setSendingImage] = useState(false);
  const [translatingId, setTranslatingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const lastSentAt = useRef(0);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const isUnlocked =
    match.finderVerification.passed &&
    match.ownerVerification.passed &&
    match.status !== 'Escalated' &&
    match.status !== 'Dismissed';

  useEffect(() => {
    if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return;
    const ch = new BroadcastChannel(TYPING_CHANNEL);
    channelRef.current = ch;
    let timer: ReturnType<typeof setTimeout> | null = null;
    ch.onmessage = (ev) => {
      if (ev.data?.matchId === match.id && ev.data?.alias !== senderAlias) {
        setPeerTyping(ev.data.alias);
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => setPeerTyping(null), 2200);
      }
    };
    return () => {
      if (timer) clearTimeout(timer);
      ch.close();
    };
  }, [match.id, senderAlias]);

  const notifyTyping = () => {
    channelRef.current?.postMessage({ matchId: match.id, alias: senderAlias });
  };

  const sendMessage = (customText?: string, imgData?: { url: string; shielded: boolean }) => {
    const raw = (customText ?? text).trim();
    if (!raw && !imgData) return;

    // Rate-limit chat messages (min 900ms gap)
    if (Date.now() - lastSentAt.current < 900) {
      setFeedback('Sending too fast — please wait a second.');
      return;
    }
    lastSentAt.current = Date.now();
    setFeedback(null);

    const { masked, didMask } = maskContactInfo(raw);
    const msg: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      matchId: match.id,
      senderAlias: role === 'admin' ? 'Help Desk Staff' : senderAlias,
      senderRole: role,
      text: masked,
      imageUrl: imgData?.url,
      privacyShieldActive: imgData?.shielded,
      timestamp: new Date().toISOString(),
    };

    storageService.update((draft) => {
      draft.chatMessages.push(msg);
    });

    if (didMask) {
      setFeedback('Phone numbers or emails were automatically masked for your privacy.');
    }
    if (!customText) setText('');

    dispatchAgentNotification({
      title: `New Chat Message from ${msg.senderAlias}`,
      body: masked || 'Shared an image in safe chat.',
      category: 'chat',
      targetRole: role === 'owner' ? 'finder' : 'owner',
      matchId: match.id,
      emailSubject: `[FindIt] New message from ${msg.senderAlias}`,
      emailBody: `${msg.senderAlias} sent a message in FindIt safe chat:\n"${masked}"`,
      reason: 'Notified counterpart of new anonymous chat message.',
    });
  };

  const handleImageShare = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSendingImage(true);
    setFeedback(null);
    try {
      const processed = await runIntakePhotoPipeline(file, role === 'finder' ? 'found' : 'lost');
      sendMessage(text || 'Shared a photo', {
        url: processed.publicImageUrl,
        shielded: processed.privacyShieldActive,
      });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to process image');
    } finally {
      setSendingImage(false);
      e.target.value = '';
    }
  };

  const handleTranslate = async (msg: ChatMessage) => {
    setTranslatingId(msg.id);
    setFeedback(null);
    try {
      const res = await translateText(msg.text, language);
      storageService.update((draft) => {
        const target = draft.chatMessages.find((m) => m.id === msg.id);
        if (target) {
          target.translatedText = res.translatedText;
          target.translatedLang = language;
        }
      });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Translation failed');
    } finally {
      setTranslatingId(null);
    }
  };

  const handleReportBlock = () => {
    storageService.update((draft) => {
      const m = draft.matches.find((x) => x.id === match.id);
      if (m) {
        m.chatReportedBy = [...(m.chatReportedBy || []), senderAlias];
        m.suspiciousFlags.push(`Chat reported by ${senderAlias}`);
      }
      draft.chatMessages.push({
        id: `msg-${Date.now()}`,
        matchId: match.id,
        senderAlias: 'System',
        senderRole: 'admin',
        text: `${senderAlias} flagged this conversation for Help Desk review.`,
        timestamp: new Date().toISOString(),
        isSystem: true,
      });
    });
    setFeedback('Reported to Help Desk staff.');
  };

  const handleMoveToHelpDesk = () => {
    storageService.update((draft) => {
      const m = draft.matches.find((x) => x.id === match.id);
      if (m) m.chatMovedToHelpDesk = true;
      draft.chatMessages.push({
        id: `msg-${Date.now()}`,
        matchId: match.id,
        senderAlias: 'System',
        senderRole: 'admin',
        text: 'Conversation escalated to Help Desk Staff moderation. Staff can now assist directly.',
        timestamp: new Date().toISOString(),
        isSystem: true,
      });
    });
    dispatchAgentNotification({
      title: 'Chat Moved to Help Desk',
      body: `${senderAlias} requested Help Desk staff to join match ${match.id}.`,
      category: 'chat',
      targetRole: 'admin',
      matchId: match.id,
      emailSubject: '[FindIt] Help Desk Requested in Match Chat',
      emailBody: `User ${senderAlias} moved match ${match.id} chat to Help Desk moderation.`,
      reason: 'User moved anonymous chat to Help Desk staff.',
    });
  };

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Anonymous Safe Chat
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Live across tabs · Phone numbers & emails auto-masked
            {match.chatMovedToHelpDesk && ' · Help Desk Staff Joined'}
          </p>
        </div>

        {isUnlocked && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleMoveToHelpDesk}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-blue-600" />
              <span>Move chat to help desk</span>
            </button>
            <button
              type="button"
              onClick={handleReportBlock}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 whitespace-nowrap"
            >
              <AlertOctagon className="w-3.5 h-3.5" />
              <span>Report / Block</span>
            </button>
          </div>
        )}
      </div>

      {!isUnlocked ? (
        <div className="p-8 text-center space-y-2">
          <Lock className="w-7 h-7 mx-auto text-slate-400" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            Chat unlocks after two-way verification passes
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Complete both Step A and Step B above so both Owner and Finder are verified before sharing messages or scheduling handover.
          </p>
        </div>
      ) : (
        <>
          <div className="h-72 overflow-y-auto p-4 space-y-3 bg-slate-50/70 dark:bg-slate-950/50">
            {messages.map((msg) => {
              if (msg.isSystem) {
                return (
                  <div
                    key={msg.id}
                    className="text-center text-xs text-slate-500 dark:text-slate-400 py-1 px-3"
                  >
                    {msg.text}
                  </div>
                );
              }
              const isMine =
                (role === 'admin' && msg.senderRole === 'admin') ||
                msg.senderAlias === senderAlias;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    <span className="font-semibold">{msg.senderAlias}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div
                    className={`max-w-[82%] rounded-xl px-3.5 py-2.5 text-sm space-y-2 ${
                      isMine
                        ? 'bg-blue-600 text-white'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {msg.imageUrl && (
                      <div className="relative rounded-lg overflow-hidden max-w-xs">
                        <img
                          src={msg.imageUrl}
                          alt="Shared in chat"
                          className="w-full h-36 object-cover"
                        />
                        {msg.privacyShieldActive && (
                          <span className="mt-1 inline-flex items-center gap-1 text-[10px] opacity-85">
                            <Shield className="w-3 h-3" /> Privacy Shield applied
                          </span>
                        )}
                      </div>
                    )}
                    {msg.text && <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>}
                    {msg.translatedText && (
                      <p
                        className={`text-xs pt-1.5 border-t ${
                          isMine
                            ? 'border-white/20 text-blue-50'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Translated ({msg.translatedLang?.toUpperCase()}): {msg.translatedText}
                      </p>
                    )}
                  </div>
                  {msg.text && (
                    <button
                      type="button"
                      disabled={translatingId === msg.id}
                      onClick={() => handleTranslate(msg)}
                      className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-blue-600 dark:hover:text-blue-400"
                    >
                      <Languages className="w-3 h-3" />
                      <span>
                        {translatingId === msg.id ? 'Translating...' : 'Translate message'}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
            {peerTyping && (
              <div className="text-xs italic text-slate-500 dark:text-slate-400">
                {peerTyping} is typing...
              </div>
            )}
          </div>

          {feedback && (
            <div className="px-4 py-2 text-xs bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border-t border-amber-200 dark:border-amber-900">
              {feedback}
            </div>
          )}

          <div className="p-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
            <label className="cursor-pointer p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300">
              <ImagePlus className="w-4 h-4" />
              <span className="sr-only">Share photo</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={sendingImage}
                onChange={handleImageShare}
              />
            </label>

            <VoiceInputButton
              compact
              language={language}
              onTranscript={(spoken) => setText((prev) => (prev ? `${prev} ${spoken}` : spoken))}
            />

            <input
              type="text"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                notifyTyping();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Write a message (phone/email auto-masked)..."
              className="flex-1 min-w-[180px] px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />

            <button
              type="button"
              onClick={() => sendMessage()}
              disabled={!text.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </div>
        </>
      )}
    </section>
  );
};
