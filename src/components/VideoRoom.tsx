import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { io, Socket } from 'socket.io-client';
import { Mic, MicOff, PhoneOff, Video, VideoOff } from 'lucide-react';
import { useAuth } from '../AuthContext';

export function VideoRoom({ initialRoomId }: { initialRoomId: string }) {
  const { token } = useAuth();
  const localVideo = useRef<HTMLVideoElement>(null);
  const remoteVideo = useRef<HTMLVideoElement>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const [roomId, setRoomId] = useState(initialRoomId);
  const [joined, setJoined] = useState(false);
  const [audioOn, setAudioOn] = useState(true);
  const [videoOn, setVideoOn] = useState(true);

  useEffect(() => setRoomId(initialRoomId), [initialRoomId]);

  function makePeer(socket: Socket, stream: MediaStream) {
    const peer = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    stream.getTracks().forEach((track) => peer.addTrack(track, stream));
    peer.onicecandidate = (event) => {
      if (event.candidate) socket.emit('signal', { roomId, signal: { candidate: event.candidate } });
    };
    peer.ontrack = (event) => {
      if (remoteVideo.current) remoteVideo.current.srcObject = event.streams[0];
    };
    peerRef.current = peer;
    return peer;
  }

  async function join() {
    if (!token || !roomId) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      if (localVideo.current) localVideo.current.srcObject = stream;

      const socket = io('/', { auth: { token }, path: '/socket.io' });
      socketRef.current = socket;
      const peer = makePeer(socket, stream);

      socket.on('connect', () => socket.emit('join-room', { roomId }));
      socket.on('peer-joined', async () => {
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        socket.emit('signal', { roomId, signal: offer });
      });
      socket.on('signal', async ({ signal }) => {
        if (signal.type === 'offer') {
          await peer.setRemoteDescription(new RTCSessionDescription(signal));
          const answer = await peer.createAnswer();
          await peer.setLocalDescription(answer);
          socket.emit('signal', { roomId, signal: answer });
        } else if (signal.type === 'answer') {
          await peer.setRemoteDescription(new RTCSessionDescription(signal));
        } else if (signal.candidate) {
          await peer.addIceCandidate(new RTCIceCandidate(signal.candidate));
        }
      });
      setJoined(true);
      toast.success('Joined video room');
    } catch {
      toast.error('Camera/microphone permission is required for calls');
    }
  }

  function toggle(kind: 'audio' | 'video') {
    const stream = localStreamRef.current;
    if (!stream) return;
    const tracks = kind === 'audio' ? stream.getAudioTracks() : stream.getVideoTracks();
    tracks.forEach((track) => {
      track.enabled = !track.enabled;
      socketRef.current?.emit('media-toggle', { roomId, kind, enabled: track.enabled });
      if (kind === 'audio') setAudioOn(track.enabled);
      else setVideoOn(track.enabled);
    });
  }

  function leave() {
    socketRef.current?.emit('leave-room', { roomId });
    socketRef.current?.disconnect();
    peerRef.current?.close();
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    socketRef.current = null;
    peerRef.current = null;
    localStreamRef.current = null;
    setJoined(false);
  }

  useEffect(() => leave, []);

  return (
    <section className="glass holo-card p-6">
      <span className="badge">video room</span>
      <h2 className="mt-3 text-3xl font-black tracking-[-0.04em]">Video calling bridge</h2>
      <p className="mb-5 text-[var(--muted)]">Join a meeting room and control audio, camera, and call exit.</p>
      <div className="mb-5 flex flex-wrap gap-3">
        <input className="field max-w-xl" value={roomId} onChange={(e) => setRoomId(e.target.value)} placeholder="Meeting room id" />
        {!joined ? (
          <button className="btn-primary" onClick={join}>Join room</button>
        ) : (
          <button className="btn-ghost flex items-center gap-2" onClick={leave}>
            <PhoneOff size={16} /> End call
          </button>
        )}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <video ref={localVideo} autoPlay muted playsInline className="aspect-video w-full rounded-3xl border border-white/10 bg-black object-cover" />
        <video ref={remoteVideo} autoPlay playsInline className="aspect-video w-full rounded-3xl border border-white/10 bg-black object-cover" />
      </div>
      <div className="mt-5 flex gap-3">
        <button className="btn-ghost flex items-center gap-2" onClick={() => toggle('audio')}>
          {audioOn ? <Mic size={16} /> : <MicOff size={16} />} Audio
        </button>
        <button className="btn-ghost flex items-center gap-2" onClick={() => toggle('video')}>
          {videoOn ? <Video size={16} /> : <VideoOff size={16} />} Video
        </button>
      </div>
    </section>
  );
}
