import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * The café is drawn on a stage of 1600 × 560 units. Every moving thing is a small <svg> of its own, placed by its box on the
 * stage (cafe.css): the browser then moves ready pictures instead of drawing the whole room again sixty times a second.
 */
export type Box = [x: number, y: number, w: number, h: number];
const place = ([x, y, w, h]: Box, more?: CSSProperties) => ({ '--x': x, '--y': y, '--w': w, '--h': h, ...more }) as CSSProperties;

export function Layer({ box, depth = 0, className, style, children }: { box: Box; /** pixels it moves with the pointer */ depth?: number; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <svg viewBox={box.join(' ')} className={cn('cafe-layer', className)} style={place(box, { '--d': depth, ...style } as CSSProperties)} aria-hidden focusable="false">
      {children}
    </svg>
  );
}

/** A frame that cuts off what moves inside it; its layers keep their places on the stage. */
export function Pane({ box, className, children }: { box: Box; className?: string; children: ReactNode }) {
  return (
    <div className={cn('cafe-layer cafe-pane', className)} style={place(box, { '--ox': box[0], '--oy': box[1] } as CSSProperties)} aria-hidden>
      {children}
    </div>
  );
}

/** An invisible button over something on the stage. */
export function Touch({ box, label, onClick }: { box: Box; label: string; onClick: () => void }) {
  return <button type="button" className="cafe-layer cafe-touch" style={place(box)} aria-label={label} title={label} onClick={onClick} />;
}
