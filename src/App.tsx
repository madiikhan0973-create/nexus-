import { useState } from 'react';
import { AuthPanel } from './components/AuthPanel';
import { DashboardShell, type ModuleKey } from './components/DashboardShell';
import { DocumentChamber } from './components/DocumentChamber';
import { MeetingsPanel } from './components/MeetingsPanel';
import { PaymentPanel } from './components/PaymentPanel';
import { ProfilePanel } from './components/ProfilePanel';
import { SecurityPanel } from './components/SecurityPanel';
import { VideoRoom } from './components/VideoRoom';
import { useAuth } from './AuthContext';

function App() {
  const { user, loading } = useAuth();
  const [active, setActive] = useState<ModuleKey>('profile');
  const [roomId, setRoomId] = useState('');

  function joinRoom(nextRoomId: string) {
    setRoomId(nextRoomId);
    setActive('video');
  }

  if (loading) {
    return (
      <div className="nexus-shell grid place-items-center">
        <div className="glass holo-card p-8 text-center">
          <span className="badge">Nexus</span>
          <p className="mt-4 text-[var(--muted)]">Restoring secure session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <div className="orb one" />
        <div className="orb two" />
        <AuthPanel />
      </>
    );
  }

  return (
    <>
      <div className="orb one" />
      <div className="orb two" />
      <DashboardShell active={active} onChange={setActive}>
        {active === 'profile' && <ProfilePanel />}
        {active === 'meetings' && <MeetingsPanel onJoinRoom={joinRoom} />}
        {active === 'video' && <VideoRoom initialRoomId={roomId} />}
        {active === 'documents' && <DocumentChamber />}
        {active === 'payments' && <PaymentPanel />}
        {active === 'security' && <SecurityPanel />}
      </DashboardShell>
    </>
  );
}

export default App;
