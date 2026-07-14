import { FormEvent, useEffect, useState } from 'react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { CalendarPlus, Check, Video, X } from 'lucide-react';
import { api, apiMessage } from '../api';
import { useAuth } from '../AuthContext';
import type { Meeting, User } from '../types';

function localDate(minutesFromNow: number) {
  const date = new Date(Date.now() + minutesFromNow * 60_000);
  date.setSeconds(0, 0);
  return date.toISOString().slice(0, 16);
}

export function MeetingsPanel({ onJoinRoom }: { onJoinRoom: (roomId: string) => void }) {
  const { user } = useAuth();
  const [people, setPeople] = useState<User[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [participantId, setParticipantId] = useState('');
  const [title, setTitle] = useState('Seed strategy session');
  const [start, setStart] = useState(localDate(60));
  const [end, setEnd] = useState(localDate(120));
  const [agenda, setAgenda] = useState('Discuss milestones, data room, and investment fit.');

  async function load() {
    const [peopleRes, meetingRes] = await Promise.all([
      api.get('/auth/users', { params: { role: user?.role === 'investor' ? 'entrepreneur' : 'investor' } }),
      api.get('/meetings'),
    ]);
    setPeople(peopleRes.data.users);
    setMeetings(meetingRes.data.meetings);
    if (!participantId && peopleRes.data.users[0]) {
      setParticipantId(peopleRes.data.users[0].id || peopleRes.data.users[0]._id);
    }
  }

  useEffect(() => {
    load().catch((error) => toast.error(apiMessage(error)));
  }, []);

  async function schedule(event: FormEvent) {
    event.preventDefault();
    try {
      await api.post('/meetings', {
        title,
        participantId,
        start: new Date(start).toISOString(),
        end: new Date(end).toISOString(),
        agenda,
      });
      toast.success('Meeting scheduled');
      await load();
    } catch (error) {
      toast.error(apiMessage(error));
    }
  }

  async function respond(id: string, status: 'accepted' | 'rejected') {
    try {
      await api.patch(`/meetings/${id}/respond`, { status });
      toast.success(`Meeting ${status}`);
      await load();
    } catch (error) {
      toast.error(apiMessage(error));
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
      <form onSubmit={schedule} className="glass holo-card p-6">
        <span className="badge">
          <CalendarPlus size={14} /> scheduling
        </span>
        <h2 className="mt-3 text-3xl font-black tracking-[-0.04em]">Calendar bridge</h2>
        <p className="mb-5 text-[var(--muted)]">Prevents double booking across host and participant calendars.</p>
        <label className="mb-3 block text-sm text-[var(--muted)]">Title</label>
        <input className="field mb-4" value={title} onChange={(e) => setTitle(e.target.value)} />
        <label className="mb-3 block text-sm text-[var(--muted)]">Participant</label>
        <select className="field mb-4" value={participantId} onChange={(e) => setParticipantId(e.target.value)}>
          {people.map((person) => (
            <option key={person.id || person._id} value={person.id || person._id}>
              {person.name} · {person.role}
            </option>
          ))}
        </select>
        <div className="grid gap-4 md:grid-cols-2">
          <label>
            <span className="mb-2 block text-sm text-[var(--muted)]">Start</span>
            <input className="field" type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
          </label>
          <label>
            <span className="mb-2 block text-sm text-[var(--muted)]">End</span>
            <input className="field" type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} />
          </label>
        </div>
        <label className="mt-4 block">
          <span className="mb-2 block text-sm text-[var(--muted)]">Agenda</span>
          <textarea className="field min-h-24" value={agenda} onChange={(e) => setAgenda(e.target.value)} />
        </label>
        <button className="btn-primary mt-5 w-full">Schedule meeting</button>
      </form>

      <section className="glass holo-card p-6">
        <span className="badge">calendar records</span>
        <div className="mt-4 grid gap-3">
          {meetings.map((meeting) => {
            const isParticipant = (meeting.participant.id || meeting.participant._id) === (user?.id || user?._id);
            return (
              <article key={meeting._id} className="tilt rounded-3xl border border-white/10 bg-black/25 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-black">{meeting.title}</h3>
                    <p className="text-sm text-[var(--muted)]">
                      {format(new Date(meeting.start), 'PPp')} → {format(new Date(meeting.end), 'p')}
                    </p>
                    <p className="mt-2 text-sm text-[var(--muted)]">
                      {meeting.host.name} with {meeting.participant.name}
                    </p>
                  </div>
                  <span className="badge">{meeting.status}</span>
                </div>
                <p className="mt-3 text-sm">{meeting.agenda}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {isParticipant && meeting.status === 'pending' && (
                    <>
                      <button className="btn-ghost flex items-center gap-2" onClick={() => respond(meeting._id, 'accepted')}>
                        <Check size={15} /> Accept
                      </button>
                      <button className="btn-ghost flex items-center gap-2" onClick={() => respond(meeting._id, 'rejected')}>
                        <X size={15} /> Reject
                      </button>
                    </>
                  )}
                  <button className="btn-primary flex items-center gap-2" onClick={() => onJoinRoom(meeting.roomId)}>
                    <Video size={15} /> Join video
                  </button>
                </div>
              </article>
            );
          })}
          {!meetings.length && <p className="text-[var(--muted)]">Create users in both roles, then schedule a meeting.</p>}
        </div>
      </section>
    </div>
  );
}
