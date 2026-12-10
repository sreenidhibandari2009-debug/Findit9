import React, { useRef, useState } from 'react';
import { Loader2, Mic, MicOff } from 'lucide-react';
import { Language } from '../types';
import { LANGUAGES, t } from '../i18n/translations';

interface VoiceInputButtonProps {
  language: Language;
  onTranscript: (text: string) => void | Promise<void>;
  compact?: boolean;
  processing?: boolean;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const VoiceInputButton: React.FC<VoiceInputButtonProps> = ({
  language,
  onTranscript,
  compact = false,
  processing = false,
}) => {
  const [listening, setListening] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const speechLang = LANGUAGES.find((l) => l.code === language)?.speechLang || 'en-IN';

  const toggleVoice = () => {
    setErrorMsg(null);
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setErrorMsg('Voice input requires Chrome or Edge Web Speech API.');
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = speechLang;
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onresult = async (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        setListening(false);
        if (transcript.trim()) {
          await onTranscript(transcript.trim());
        }
      };

      rec.onerror = (ev) => {
        setListening(false);
        if (ev.error !== 'aborted') {
          setErrorMsg(`Mic error: ${ev.error}`);
        }
      };

      rec.onend = () => {
        setListening(false);
      };

      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      setErrorMsg('Could not start microphone.');
    }
  };

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={toggleVoice}
        disabled={processing}
        title={`Voice input (${speechLang})`}
        className={`inline-flex items-center gap-2 rounded-lg border font-medium transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-xs sm:text-sm'
        } ${
          listening
            ? 'bg-rose-600 text-white border-rose-600'
            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
        } disabled:opacity-60`}
      >
        {processing ? (
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
        ) : listening ? (
          <span className="relative flex items-center justify-center">
            <span className="absolute inline-flex h-5 w-5 rounded-full bg-white/40 animate-ping" />
            <MicOff className="w-4 h-4 relative" aria-hidden="true" />
          </span>
        ) : (
          <Mic className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
        )}
        <span>
          {processing
            ? t(language, 'voiceCleaning')
            : listening
            ? t(language, 'voiceListening')
            : `${t(language, 'voiceStart')} (${speechLang})`}
        </span>
      </button>
      {errorMsg && <span className="text-xs text-rose-600 dark:text-rose-400">{errorMsg}</span>}
    </div>
  );
};
