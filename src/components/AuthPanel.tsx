import { FormEvent, useState } from 'react';
import toast from 'react-hot-toast';
import { ShieldCheck, Sparkles, Mail } from 'lucide-react';
import { apiMessage } from '../api';
import { useAuth } from '../AuthContext';
import type { Role } from '../types';

export function AuthPanel() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<Role>('entrepreneur');
  const [name, setName] = useState('Ava Founder');
  const [email, setEmail] = useState('nexus.google.demo@gmail.com');
  const [password, setPassword] = useState('Nexus@12345');
  const [busy, setBusy] = useState(false);

  function fillDemoCredentials(nextEmail: string, nextRole: Role) {
    setMode('login');
    setRole(nextRole);
    setEmail(nextEmail);
    setPassword('Nexus@12345');
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      if (mode === 'login') await login(email, password);
      else await register(name, email, password, role);
      toast.success('Secure session started');
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="nexus-shell grid items-center lg:grid-cols-[1.1fr_0.9fr] gap-8">
      <section className="relative z-10">
        <span className="badge mb-6">
          <Sparkles size={14} /> private deal network
        </span>
        <h1 className="max-w-4xl text-5xl md:text-7xl font-black leading-[0.93] tracking-[-0.06em]">
          Nexus brings investors and founders into one secure workspace.
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-[var(--muted)]">
          Build your profile, schedule meetings, join video calls, manage documents,
          collect e-signatures, and track payments from one refined dashboard.
        </p>
        <div className="mt-8 grid max-w-3xl gap-4 md:grid-cols-3">
          {['Investor matching', 'Founder meetings', 'Signed documents'].map((item) => (
            <div key={item} className="glass tilt rounded-3xl p-5">
              <ShieldCheck className="mb-6 text-[var(--cyan)]" />
              <strong>{item}</strong>
              <p className="mt-2 text-sm text-[var(--muted)]">Designed for trusted collaboration.</p>
            </div>
          ))}
        </div>
      </section>

      <form onSubmit={submit} className="glass holo-card p-6 md:p-8">
        <div className="mb-6 flex gap-2 rounded-full bg-black/30 p-1">
          {(['register', 'login'] as const).map((item) => (
            <button
              type="button"
              key={item}
              onClick={() => setMode(item)}
              className={item === mode ? 'btn-primary flex-1' : 'btn-ghost flex-1'}
            >
              {item}
            </button>
          ))}
        </div>

        {mode === 'register' && (
          <>
            <label className="mb-3 block text-sm text-[var(--muted)]">Full name</label>
            <input className="field mb-4" value={name} onChange={(e) => setName(e.target.value)} />
            <label className="mb-3 block text-sm text-[var(--muted)]">Role</label>
            <select className="field mb-4" value={role} onChange={(e) => setRole(e.target.value as Role)}>
              <option value="entrepreneur">Entrepreneur</option>
              <option value="investor">Investor</option>
            </select>
          </>
        )}

        <label className="mb-3 block text-sm text-[var(--muted)]">Email</label>
        <input className="field mb-4" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <label className="mb-3 block text-sm text-[var(--muted)]">Password</label>
        <input
          className="field mb-6"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button className="btn-primary w-full" disabled={busy}>
          {busy ? 'Processing...' : mode === 'login' ? 'Login to Nexus' : 'Create account'}
        </button>
        <div className="mt-5 rounded-3xl border border-white/10 bg-black/25 p-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold">
            <Mail size={15} /> Demo Gmail-style accounts
          </div>
          <p className="mb-3 text-xs text-[var(--muted)]">
            These are app demo credentials, not real Google accounts.
          </p>
          <div className="grid gap-2">
            <button
              type="button"
              className="btn-ghost text-left"
              onClick={() => fillDemoCredentials('nexus.google.demo@gmail.com', 'entrepreneur')}
            >
              Founder: nexus.google.demo@gmail.com
            </button>
            <button
              type="button"
              className="btn-ghost text-left"
              onClick={() => fillDemoCredentials('investor.google.demo@gmail.com', 'investor')}
            >
              Investor: investor.google.demo@gmail.com
            </button>
          </div>
          <p className="mt-3 text-xs text-[var(--muted)]">Password for both: Nexus@12345</p>
        </div>
      </form>
    </main>
  );
}
