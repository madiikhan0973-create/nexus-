import { CalendarDays, CreditCard, FileSignature, LogOut, Shield, UserRound, Video } from 'lucide-react';
import type { ElementType, ReactNode } from 'react';
import { useAuth } from '../AuthContext';

export type ModuleKey = 'profile' | 'meetings' | 'video' | 'documents' | 'payments' | 'security';

const modules: { key: ModuleKey; label: string; icon: ElementType }[] = [
  { key: 'profile', label: 'Profiles', icon: UserRound },
  { key: 'meetings', label: 'Meetings', icon: CalendarDays },
  { key: 'video', label: 'Video Room', icon: Video },
  { key: 'documents', label: 'Documents', icon: FileSignature },
  { key: 'payments', label: 'Payments', icon: CreditCard },
  { key: 'security', label: 'Security', icon: Shield },
];

interface Props {
  active: ModuleKey;
  onChange: (key: ModuleKey) => void;
  children: ReactNode;
}

export function DashboardShell({ active, onChange, children }: Props) {
  const { user, logout } = useAuth();

  return (
    <main className="nexus-shell">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="badge">Nexus Command Deck</span>
          <h1 className="mt-3 text-4xl font-black tracking-[-0.05em]">Welcome, {user?.name}</h1>
          <p className="text-[var(--muted)]">
            {user?.role === 'investor' ? 'Investor workspace' : 'Entrepreneur workspace'} for collaboration and deal flow.
          </p>
        </div>
        <button className="btn-ghost flex items-center gap-2" onClick={logout}>
          <LogOut size={16} /> Logout
        </button>
      </header>
      <div className="module-grid">
        <nav className="glass holo-card p-4">
          <div className="mb-4 rounded-3xl border border-white/10 bg-black/25 p-4">
            <p className="text-sm text-[var(--muted)]">Signed in as</p>
            <p className="font-bold">{user?.email}</p>
          </div>
          <div className="grid gap-2">
            {modules.map(({ key, label, icon: Icon }) => (
              <button
                type="button"
                key={key}
                onClick={() => onChange(key)}
                className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-left transition ${
                  active === key ? 'bg-[var(--gold)] text-black' : 'bg-white/[0.04] hover:bg-white/[0.08]'
                }`}
              >
                <Icon size={18} />
                <span className="font-bold">{label}</span>
              </button>
            ))}
          </div>
        </nav>
        <section className="min-w-0">{children}</section>
      </div>
    </main>
  );
}
