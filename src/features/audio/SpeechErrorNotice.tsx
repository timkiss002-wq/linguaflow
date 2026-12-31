import { VolumeX } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import type { SpeechError } from '@/lib/speech/tts';
import type { SpeechLanguage } from '@/lib/speech/voices';

const NAME: Record<SpeechLanguage, [string, string, string]> = {
  zh: ['Chinese (Simplified, China)', 'Chinese (China mainland)', 'Chinese (Mandarin)'],
  en: ['English', 'English', 'English'],
  ko: ['Korean', 'Korean', 'Korean'],
  de: ['German', 'German', 'German'],
};

/** Explains how to get a voice when the device can't speak the lesson language. */
export function SpeechErrorNotice({ error, language }: { error: SpeechError; language: SpeechLanguage }) {
  if (error.reason === 'blocked') {
    return (
      <Alert variant="info">
        <VolumeX />
        <AlertDescription>{error.message}</AlertDescription>
      </Alert>
    );
  }
  return (
    <Alert variant="destructive">
      <VolumeX />
      <AlertTitle>Audio unavailable</AlertTitle>
      <AlertDescription className="space-y-1.5">
        <p>{error.message}</p>
        {error.reason === 'no-voice' && (
          <ul className="list-disc space-y-0.5 pl-4 text-xs">
            <li>Chrome / Edge on a computer include online voices — make sure you are online.</li>
            <li>
              Windows: Settings → Time &amp; language → Speech → add a voice for {NAME[language][0]}.
            </li>
            <li>macOS / iOS: Settings → Accessibility → Spoken Content → System voice → add {NAME[language][1]}.</li>
            <li>Android: Settings → Text-to-speech → Google → install {NAME[language][2]} voice data.</li>
          </ul>
        )}
        {error.reason === 'unsupported' && <p className="text-xs">Try a recent version of Chrome, Edge, Safari or Firefox.</p>}
        <p className="text-xs">
          You can choose a voice in <Link to="/settings" className="underline">Settings</Link>.
        </p>
      </AlertDescription>
    </Alert>
  );
}
