import { Bell } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useDailyGoal } from './goal';

const today = () => new Date().toLocaleDateString('en-CA');
const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* private mode */
  }
};

/** Hours (local time) at which an unfinished goal triggers a system notification, once each per day. */
const REMIND_AT = [12, 20];
const SNOOZE_MS = 2 * 60 * 60 * 1000;

/**
 * Daily vocabulary goal: on the home page until the new words of today are learned,
 * plus (if the learner allows it) a system notification at noon and 8 pm while the app is open.
 */
export function DailyGoalReminder() {
  const goal = useDailyGoal();
  const navigate = useNavigate();
  const [snoozedUntil, setSnoozedUntil] = useState(() => Number(read('vocab:snooze') ?? 0));
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission));
  const left = goal ? goal.goal - goal.learned : 0;

  useEffect(() => {
    if (!goal || goal.done || permission !== 'granted' || read('vocab:notify') !== 'on') return;
    const check = () => {
      const hour = new Date().getHours();
      const slot = [...REMIND_AT].reverse().find((h) => hour >= h);
      if (slot === undefined) return;
      const key = `vocab:notified:${today()}:${slot}`;
      if (read(key)) return;
      write(key, '1');
      try {
        const n = new Notification('LinguaFlow — từ vựng hôm nay', {
          body: `Bạn mới học ${goal.learned}/${goal.goal} từ mới. Còn ${left} từ nữa là xong mục tiêu hôm nay!`,
          tag: 'linguaflow-daily-words',
          icon: '/favicon.svg',
        });
        n.onclick = () => {
          window.focus();
          navigate('/review');
          n.close();
        };
      } catch {
        /* some mobile browsers only allow notifications from a service worker */
      }
    };
    check();
    const id = setInterval(check, 10 * 60 * 1000);
    return () => clearInterval(id);
  }, [goal, permission, left, navigate]);

  if (!goal || goal.done || Date.now() < snoozedUntil) return null;

  const enableNotifications = async () => {
    if (typeof Notification === 'undefined') return;
    const p = await Notification.requestPermission();
    setPermission(p);
    if (p === 'granted') write('vocab:notify', 'on');
  };

  return (
    <section role="status" aria-label="Từ mới hôm nay" data-testid="daily-goal-reminder">
      <div className="flex items-baseline justify-between gap-3 border-b-2 border-foreground/80 pb-2">
        <h2 className="font-bold">Từ mới hôm nay</h2>
        <button
          type="button"
          className="text-sm text-muted-foreground hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => {
            const until = Date.now() + SNOOZE_MS;
            write('vocab:snooze', String(until));
            setSnoozedUntil(until);
          }}
        >
          Ẩn 2 giờ
        </button>
      </div>
      <p className="mt-3 flex items-baseline gap-2.5">
        <span className="text-4xl font-bold tabular-nums tracking-tight">
          {goal.learned}/{goal.goal}
        </span>
        <span className="text-sm text-muted-foreground">còn {left} từ nữa là đủ</span>
      </p>
      <div className="mt-3 h-2 overflow-hidden rounded-sm bg-foreground/10" aria-hidden>
        <div className="h-full bg-[#ffcb45]" style={{ width: `${(goal.learned / goal.goal) * 100}%` }} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button asChild size="sm" variant="outline">
          <Link to="/review">Học từ mới</Link>
        </Button>
        {permission === 'default' && (
          <Button variant="ghost" size="sm" onClick={enableNotifications}>
            <Bell className="size-3.5" /> Nhắc tôi
          </Button>
        )}
      </div>
    </section>
  );
}
