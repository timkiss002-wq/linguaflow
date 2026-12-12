import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { setTypingSound, typingSoundOn } from '@/lib/ui/typing-sound';

/** Kept in this browser; the box below is for trying the sound. */
export function TypingSoundCard() {
  const [on, setOn] = useState(typingSoundOn);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Tiếng gõ phím</CardTitle>
        <CardDescription>Tiếng “tách tách” mỗi khi bạn gõ câu trả lời.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <label className="flex items-center gap-3 text-sm font-medium">
          <Switch
            checked={on}
            onCheckedChange={(next) => {
              setTypingSound(next);
              setOn(next);
            }}
            aria-label="Tiếng gõ phím"
          />
          {on ? 'Đang bật' : 'Đang tắt'}
        </label>
        <Input type="text" placeholder="Gõ thử ở đây…" aria-label="Gõ thử tiếng phím" />
      </CardContent>
    </Card>
  );
}
