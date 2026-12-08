import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/** Local calendar date as YYYY-MM-DD. */
export function todayISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Today means "no backdate": send null so the server uses its own date. */
export function backdateOrNull(value: string, today: string = todayISO()): string | null {
  return value && value !== today ? value : null;
}

export function BackdateField({ id, label, value, onChange, hint }: { id: string; label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  const today = todayISO();
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type="date" value={value} max={today} onChange={(e) => onChange(e.target.value)} className="mt-1 h-12 rounded-xl" />
      {hint && <p className="mt-1 text-xs text-muted-foreground">{value && value < today ? `Backdated to ${value}. ` : ''}{hint}</p>}
    </div>
  );
}
