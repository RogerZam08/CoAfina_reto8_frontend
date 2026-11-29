import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Square, Volume2 } from 'lucide-react';
import { buildNarrationScript, selectNarrationVoice } from '../../../lib/narration';
import type { ArtworkObject } from '../../../lib/schema';
import { useLanguage } from '../../context/LanguageContext';

interface AudioNarrationButtonProps {
  artwork: ArtworkObject;
}

// Vite discovers published recordings at build time. An empty directory costs no requests.
const recordings = import.meta.glob('/public/assets/audio/*.mp3', { query: '?url', import: 'default' });

export function AudioNarrationButton({ artwork }: AudioNarrationButtonProps) {
  const { lang } = useLanguage();
  return <NarrationPlayer key={`${artwork.id}:${lang}`} artwork={artwork} />;
}

function NarrationPlayer({ artwork }: AudioNarrationButtonProps) {
  const { lang, tr } = useLanguage();
  const [speechState, setSpeechState] = useState<'idle' | 'speaking' | 'paused'>('idle');
  const synth = globalThis.speechSynthesis;
  const [voice, setVoice] = useState(() => selectNarrationVoice(synth?.getVoices() ?? [], lang));
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const [recordingFailed, setRecordingFailed] = useState(false);
  const [voiceFailed, setVoiceFailed] = useState(false);
  const path = `/assets/audio/${encodeURIComponent(artwork.id)}.${lang}.mp3`;
  const hasRecording = !recordingFailed && Object.hasOwn(recordings, `/public${path}`);

  useEffect(() => {
    const player = audio.current;
    return () => { player?.pause(); };
  }, [hasRecording]);

  useEffect(() => {
    const refresh = () => {
      setVoice(selectNarrationVoice(synth?.getVoices() ?? [], lang));
      setVoiceFailed(false);
    };
    refresh();
    synth?.addEventListener('voiceschanged', refresh);
    return () => {
      synth?.removeEventListener('voiceschanged', refresh);
      if (utteranceRef.current) {
        utteranceRef.current = null;
        synth.cancel();
      }
    };
  }, [lang, synth]);

  if (!hasRecording && (!voice || voiceFailed)) {
    return <span role="status" className="font-mono text-[11px] text-[#b8b5ad]">{tr.detail.audioUnsupported}</span>;
  }

  const handleStop = () => {
    if (audio.current) {
      audio.current.pause();
      audio.current.currentTime = 0;
    }
    if (utteranceRef.current) {
      utteranceRef.current = null;
      synth.cancel();
    }
    setSpeechState('idle');
  };

  const failRecording = () => {
    setRecordingFailed(true);
    setSpeechState('idle');
  };

  const handleToggle = () => {
    if (speechState === 'speaking') {
      if (audio.current) audio.current.pause();
      else synth.pause();
      setSpeechState('paused');
      return;
    }
    if (audio.current) {
      setSpeechState('speaking');
      void audio.current.play().catch((error: DOMException) => {
        if (error.name !== 'AbortError') failRecording();
      });
      return;
    }
    setSpeechState('speaking');
    if (speechState === 'paused') {
      synth.resume();
    } else if (voice) {
      const utterance = new SpeechSynthesisUtterance(buildNarrationScript(artwork, lang));
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = lang === 'en' ? 0.94 : 0.92;
      utteranceRef.current = utterance;
      utterance.onend = utterance.onerror = (event: Event) => {
        if (utteranceRef.current !== utterance) return;
        utteranceRef.current = null;
        setSpeechState('idle');
        if (event.type === 'error') setVoiceFailed(true);
      };
      synth.speak(utterance);
    }
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      {hasRecording && (
        <audio ref={audio} src={path} preload="none" onEnded={() => setSpeechState('idle')} onError={failRecording} />
      )}
      <button
        type="button"
        data-testid="audio-narration-btn"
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
