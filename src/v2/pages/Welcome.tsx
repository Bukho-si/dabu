import { Link } from 'react-router-dom';
import { Users, ShieldCheck, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BrandMark } from '@/v2/components/Shell';
import { brand } from '@/v2/lib/brand';

const points = [
  { icon: Users, title: 'One app, many groups', body: 'Stokvels, burial societies and village funeral funds, each kept separate.' },
  { icon: ShieldCheck, title: 'Records, not custody', body: 'Dabu records what your group pays. Your money stays in your own bank account.' },
  { icon: Smartphone, title: 'Join with a code', body: 'Your treasurer shares a one-time code. You join in seconds from your phone.' },
];

export default function Welcome() {
  return (
    <div className="min-h-[100dvh] bg-primary text-primary-foreground pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto max-w-lg px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)]">
        <div className="[&_a]:text-primary-foreground"><BrandMark to="/welcome" /></div>
        <section className="pt-14 pb-10">
          <p className="inline-block rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold text-accent">For stokvels and burial societies</p>
          <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight">
            Group money,<br /><span className="text-accent">finally clear.</span>
          </h1>
          <p className="mt-4 text-primary-foreground/75">{brand.name} keeps your group's members, roles and invites in one place, so everyone sees the same picture.</p>
          <div className="mt-8 grid gap-3">
            <Button asChild size="lg" className="h-12 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90">
              <Link to="/app/signin?mode=signup&next=%2Fapp%2Fnew">Create a group</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 rounded-xl border-primary-foreground/25 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
              <Link to="/app/signin">Sign in</Link>
            </Button>
            <Link to="/app/signin?next=%2Fapp%2Fjoin" className="py-2 text-center text-sm font-semibold text-accent">I have a join code</Link>
          </div>
        </section>
        <section className="grid gap-3 pb-12">
          {points.map(({ icon: Icon, title, body }) => (
            <div key={title} className="flex gap-4 rounded-2xl bg-primary-foreground/[0.06] p-4">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              <div><p className="font-semibold">{title}</p><p className="mt-1 text-sm text-primary-foreground/70">{body}</p></div>
            </div>
          ))}
          <p className="pt-4 text-center text-xs text-primary-foreground/50">Contributions, payouts and funeral events are coming in the next phase.</p>
        </section>
      </div>
    </div>
  );
}
