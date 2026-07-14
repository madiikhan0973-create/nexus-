import { FormEvent, useState } from 'react';
import toast from 'react-hot-toast';
import { Building2, Save } from 'lucide-react';
import { api, apiMessage } from '../api';
import { useAuth } from '../AuthContext';
import type { Profile } from '../types';

const fields: { key: keyof Profile; label: string; area?: boolean }[] = [
  { key: 'organization', label: 'Company / Fund' },
  { key: 'location', label: 'Location' },
  { key: 'website', label: 'Website' },
  { key: 'ticketSize', label: 'Ticket size / round' },
  { key: 'bio', label: 'Bio', area: true },
  { key: 'startupHistory', label: 'Startup history', area: true },
  { key: 'investmentHistory', label: 'Investment history', area: true },
  { key: 'preferences', label: 'Preferences', area: true },
];

export function ProfilePanel() {
  const { user, setUser } = useAuth();
  const [profile, setProfile] = useState<Profile>(user?.profile || {});
  const [sectors, setSectors] = useState((user?.profile?.sectors || []).join(', '));
  const [busy, setBusy] = useState(false);

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const payload = {
        ...profile,
        sectors: sectors
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
      };
      const { data } = await api.put('/profile', payload);
      setUser(data.user);
      toast.success('Profile saved');
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="glass holo-card p-6">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <span className="badge">
            <Building2 size={14} /> role profile
          </span>
          <h2 className="mt-3 text-3xl font-black tracking-[-0.04em]">Investor / founder profile</h2>
          <p className="text-[var(--muted)]">Extended profile data is persisted and retrieved through protected routes.</p>
        </div>
        <button className="btn-primary flex items-center gap-2" disabled={busy}>
          <Save size={16} /> Save
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {fields.map(({ key, label, area }) => (
          <label key={key} className={area ? 'md:col-span-2' : ''}>
            <span className="mb-2 block text-sm text-[var(--muted)]">{label}</span>
            {area ? (
              <textarea
                className="field min-h-24"
                value={(profile[key] as string) || ''}
                onChange={(e) => setProfile({ ...profile, [key]: e.target.value })}
              />
            ) : (
              <input
                className="field"
                value={(profile[key] as string) || ''}
                onChange={(e) => setProfile({ ...profile, [key]: e.target.value })}
              />
            )}
          </label>
        ))}
        <label className="md:col-span-2">
          <span className="mb-2 block text-sm text-[var(--muted)]">Sectors</span>
          <input className="field" value={sectors} onChange={(e) => setSectors(e.target.value)} />
        </label>
      </div>
    </form>
  );
}
