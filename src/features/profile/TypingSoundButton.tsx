import { Keyboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { TypingSoundPanel } from './TypingSoundPanel';

/** The same settings one click away, also while doing an exercise. */
export function TypingSoundButton() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" aria-label="Cài đặt tiếng gõ phím" title="Tiếng gõ phím">
          <Keyboard aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        <TypingSoundPanel />
      </PopoverContent>
    </Popover>
  );
}
