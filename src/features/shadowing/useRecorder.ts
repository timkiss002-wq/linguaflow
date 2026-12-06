import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Microphone for listen-and-repeat: records the learner's voice (to play back) and, where the browser has it
 * (Chrome, Edge, Safari), runs its built-in speech recognition to turn what was said into text. No AI service or
 * API key; the recognition itself is done by the browser maker's servers, so it needs the internet.
 */
interface RecognitionResultList {
  length: number;
  [i: number]: { isFinal: boolean; length: number; [j: number]: { transcript: string } };
}
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: RecognitionResultList }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => Recognition;

const Ctor = (): RecognitionCtor | undefined => {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
export const recognitionSupported = () => Boolean(Ctor());

export type RecState = 'idle' | 'listening' | 'done' | 'error';

export function useRecorder(lang = 'en-US') {
  const [state, setState] = useState<RecState>('idle');
  const [heard, setHeard] = useState<string[]>([]);
  const [interim, setInterim] = useState('');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);
  const media = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const finals = useRef<string[]>([]);

  const cleanup = () => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  };

  const stop = useCallback(() => {
    rec.current?.stop();
    if (media.current?.state === 'recording') media.current.stop();
  }, []);

  const reset = useCallback(() => {
    rec.current?.abort();
    if (media.current?.state === 'recording') media.current.stop();
    cleanup();
    setHeard([]);
    setInterim('');
    setError(null);
    setAudioUrl((u) => {
      if (u) URL.revokeObjectURL(u);
      return null;
    });
    setState('idle');
  }, []);

  const start = useCallback(async () => {
    reset();
    setError(null);
    finals.current = [];
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError('Chưa được dùng micro. Bấm biểu tượng ổ khóa cạnh địa chỉ trang → cho phép Micro, rồi thử lại.');
      setState('error');
      return;
    }
    // own voice, to play back
    try {
      const chunks: Blob[] = [];
      const mr = new MediaRecorder(stream.current);
      mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      mr.onstop = () => {
        setAudioUrl(URL.createObjectURL(new Blob(chunks, { type: mr.mimeType || 'audio/webm' })));
        cleanup();
      };
      mr.start();
      media.current = mr;
    } catch {
      media.current = null;
    }
    const C = Ctor();
    if (!C) {
      setState('listening');
      return;
    }
    const r = new C();
    r.lang = lang;
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 5;
    r.onresult = (e) => {
      let live = '';
      const alts: string[] = [];
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i]!;
        if (res.isFinal) for (let j = 0; j < res.length; j++) alts.push(res[j]!.transcript.trim());
        else live += res[0]!.transcript;
      }
      if (alts.length) finals.current = alts;
      setInterim(live);
    };
    r.onerror = (e) => {
      if (e.error === 'no-speech') setError('Không nghe thấy gì — nói to và rõ hơn một chút rồi thử lại.');
      else if (e.error === 'not-allowed') setError('Chưa được dùng micro. Cho phép Micro cho trang này rồi thử lại.');
      else if (e.error === 'network') setError('Nhận dạng giọng nói cần có mạng.');
      else if (e.error !== 'aborted') setError(`Không nhận dạng được (${e.error}).`);
    };
    r.onend = () => {
      if (media.current?.state === 'recording') media.current.stop();
      setHeard(finals.current);
      setInterim('');
      setState(finals.current.length ? 'done' : 'error');
    };
    rec.current = r;
    setState('listening');
    r.start();
  }, [lang, reset]);

  /** Without speech recognition (e.g. Firefox): stop recording and let the learner judge by listening. */
  const stopManual = useCallback(() => {
    if (media.current?.state === 'recording') media.current.stop();
    setState('done');
  }, []);

  useEffect(() => () => reset(), [reset]);

  return { state, heard, interim, audioUrl, error, start, stop, stopManual, reset, supported: recognitionSupported() };
}
