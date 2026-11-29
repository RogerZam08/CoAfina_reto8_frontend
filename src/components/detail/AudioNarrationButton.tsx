import { useEffect, useState } from 'react';
import { Pause, Play, Square, Volume2 } from 'lucide-react';
import { buildNarrationScript, type IndigenousNameEntry } from '../../../lib/citations';
import type { ArtworkObject } from '../../../lib/schema';
import { useLanguage } from '../../context/LanguageContext';

interface AudioNarrationButtonProps {
  artwork: ArtworkObject;
  indigenousNames?: readonly IndigenousNameEntry[];
}

/**
 * 100% browser-local Web Speech API audio narration (zero cloud TTS calls or keys).
 */
export function AudioNarrationButton({
  artwork,
  indigenousNames = [],
}: AudioNarrationButtonProps) {
  const { lang, tr } = useLanguage();
  const [speechState, setSpeechState] = useState<'idle' | 'speaking' | 'paused'>('idle');
  const [supported] = useState<boolean>(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window
  );

  // Stop speech cleanly on unmount, artwork navigation, or language change
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setSpeechState('idle');
    };
  }, [artwork.id, lang]);

  if (!supported) {
    return (
      <span className="font-mono text-[11px] text-[#b8b5ad]">
        {tr.detail.audioUnsupported}
      </span>
    );
  }

  const handleToggle = () => {
    const synth = window.speechSynthesis;
    if (speechState === 'speaking') {
      synth.pause();
      setSpeechState('paused');
      return;
    }
    if (speechState === 'paused') {
      synth.resume();
      setSpeechState('speaking');
      return;
    }

    synth.cancel();
    const script = buildNarrationScript(artwork, lang, indigenousNames);
    const utterance = new SpeechSynthesisUtterance(script);
    utterance.lang = lang === 'en' ? 'en-US' : 'es-MX';
    utterance.rate = 0.96;
    utterance.onend = () => setSpeechState('idle');
    utterance.onerror = () => setSpeechState('idle');
    setSpeechState('speaking');
    synth.speak(utterance);
  };

  const handleStop = () => {
    window.speechSynthesis.cancel();
    setSpeechState('idle');
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        data-testid="audio-narration-btn"
        aria-pressed={speechState === 'speaking'}
        onClick={handleToggle}
        className="pressable inline-flex h-11 items-center gap-2 rounded-[8px] border border-white/25 bg-white/10 px-4 font-mono text-xs text-[#f7f6f2] hover:bg-white/20 cursor-pointer"
      >
        {speechState === 'speaking' ? (
          <Pause className="h-3.5 w-3.5 shrink-0 text-[#f07465]" aria-hidden="true" />
        ) : speechState === 'paused' ? (
          <Play className="h-3.5 w-3.5 shrink-0 text-[#f07465]" aria-hidden="true" />
        ) : (
          <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#f07465]" aria-hidden="true" />
        )}
        <span>
          {speechState === 'speaking'
            ? tr.detail.audioPause
            : speechState === 'paused'
              ? tr.detail.audioResume
              : tr.detail.audioPlay}
        </span>
      </button>

      {speechState !== 'idle' && (
        <button
          type="button"
          data-testid="audio-narration-stop-btn"
          onClick={handleStop}
          aria-label={tr.detail.audioStop}
          className="pressable inline-flex h-11 w-11 items-center justify-center rounded-[8px] border border-white/25 bg-white/10 text-[#f7f6f2] hover:bg-white/20 cursor-pointer"
        >
          <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
