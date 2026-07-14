import { FormEvent, useState } from 'react';
import toast from 'react-hot-toast';
import { LockKeyhole, ShieldCheck } from 'lucide-react';
import { api, apiMessage } from '../api';
import { useAuth } from '../AuthContext';

export function SecurityPanel() {
  const { user } = useAuth();
  const [code, setCode] = useState('123456');

  async function requestOtp() {
    try {
      await api.post('/auth/2fa/request', { email: user?.email });
      toast.success('Verification code generated');
    } catch (error) {
      toast.error(apiMessage(error));
    }
  }

  async function verify(event: FormEvent) {
    event.preventDefault();
    try {
      await api.post('/auth/2fa/verify', { email: user?.email, code });
      toast.success('2FA verification complete');
    } catch (error) {
      toast.error(apiMessage(error));
    }
  }

  return (
    <section className="glass holo-card p-6">
      <span className="badge">
        <ShieldCheck size={14} /> hardening
      </span>
      <h2 className="mt-3 text-3xl font-black tracking-[-0.04em]">Security controls</h2>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {[
          'Protected account sessions',
          'Encrypted password storage',
          'Role-based authorization',
          'Safe form validation',
          'Traffic and request protection',
          'Two-step verification workflow',
        ].map((item) => (
          <div key={item} className="tilt rounded-3xl border border-white/10 bg-black/25 p-5">
            <LockKeyhole className="mb-5 text-[var(--gold)]" />
            <strong>{item}</strong>
          </div>
        ))}
      </div>
      <form onSubmit={verify} className="mt-6 rounded-3xl border border-white/10 bg-black/25 p-5">
        <h3 className="text-xl font-black">Two-step verification</h3>
        <p className="mb-4 text-sm text-[var(--muted)]">Use OTP code 123456 to test account verification.</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn-ghost" onClick={requestOtp}>
            Generate OTP
          </button>
          <input className="field max-w-xs" value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="btn-primary">Verify OTP</button>
        </div>
      </form>
    </section>
  );
}
