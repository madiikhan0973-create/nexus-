import { FormEvent, useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';
import { FileUp, PenLine } from 'lucide-react';
import { api, apiMessage } from '../api';
import type { NexusDocument } from '../types';

export function DocumentChamber() {
  const [documents, setDocuments] = useState<NexusDocument[]>([]);
  const [selected, setSelected] = useState<NexusDocument | null>(null);
  const [title, setTitle] = useState('Investment memo');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    maxFiles: 1,
    onDrop: ([nextFile]) => setFile(nextFile),
  });

  async function load() {
    const { data } = await api.get('/documents');
    setDocuments(data.documents);
    if (!selected && data.documents[0]) setSelected(data.documents[0]);
  }

  useEffect(() => {
    load().catch((error) => toast.error(apiMessage(error)));
  }, []);

  useEffect(() => {
    if (!selected) return;
    api
      .get(`/documents/${selected._id}/file`, { responseType: 'blob' })
      .then(({ data }) => {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setPreviewUrl(URL.createObjectURL(data));
      })
      .catch((error) => toast.error(apiMessage(error)));
  }, [selected]);

  async function upload(event: FormEvent) {
    event.preventDefault();
    if (!file) return toast.error('Choose a document first');
    const body = new FormData();
    body.append('title', title);
    body.append('document', file);
    try {
      await api.post('/documents', body);
      setFile(null);
      toast.success('Document uploaded');
      await load();
    } catch (error) {
      toast.error(apiMessage(error));
    }
  }

  function draw(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas || !drawing.current) return;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#f7d27b';
    ctx.lineTo(event.clientX - rect.left, event.clientY - rect.top);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(event.clientX - rect.left, event.clientY - rect.top);
  }

  async function sign() {
    if (!selected || !canvasRef.current) return;
    try {
      const signatureData = canvasRef.current.toDataURL('image/png');
      const { data } = await api.post(`/documents/${selected._id}/sign`, { signatureData });
      setSelected(data.document);
      toast.success('E-signature attached to document');
      await load();
    } catch (error) {
      toast.error(apiMessage(error));
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
      <section className="glass holo-card p-6">
        <span className="badge">
          <FileUp size={14} /> chamber
        </span>
        <h2 className="mt-3 text-3xl font-black tracking-[-0.04em]">Document processing</h2>
        <form onSubmit={upload} className="mt-5">
          <input className="field mb-4" value={title} onChange={(e) => setTitle(e.target.value)} />
          <div
            {...getRootProps()}
            className={`mb-4 rounded-3xl border border-dashed p-8 text-center ${
              isDragActive ? 'border-[var(--cyan)] bg-cyan-400/10' : 'border-white/20 bg-black/25'
            }`}
          >
            <input {...getInputProps()} />
            <p>{file ? file.name : 'Drop PDF, DOCX, TXT, PNG, or JPG here'}</p>
          </div>
          <button className="btn-primary w-full">Upload document</button>
        </form>
        <div className="mt-5 grid gap-3">
          {documents.map((doc) => (
            <button
              key={doc._id}
              className="tilt rounded-2xl border border-white/10 bg-black/25 p-4 text-left"
              onClick={() => setSelected(doc)}
            >
              <strong>{doc.title}</strong>
              <p className="text-sm text-[var(--muted)]">
                v{doc.version} · {doc.status} · {Math.round(doc.size / 1024)} KB
              </p>
            </button>
          ))}
        </div>
      </section>

      <section className="glass holo-card p-6">
        <span className="badge">preview + e-sign</span>
        <div className="mt-4 min-h-[360px] overflow-hidden rounded-3xl border border-white/10 bg-black">
          {previewUrl ? (
            <iframe title="document preview" src={previewUrl} className="h-[520px] w-full" />
          ) : (
            <div className="grid h-[360px] place-items-center text-[var(--muted)]">Select or upload a document.</div>
          )}
        </div>
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-bold">Signature pad</span>
            <button className="btn-ghost" onClick={() => canvasRef.current?.getContext('2d')?.clearRect(0, 0, 640, 180)}>
              Clear
            </button>
          </div>
          <canvas
            ref={canvasRef}
            width={640}
            height={180}
            className="h-[180px] w-full rounded-3xl border border-white/10 bg-black/40"
            onPointerDown={(event) => {
              drawing.current = true;
              draw(event);
            }}
            onPointerMove={draw}
            onPointerUp={() => {
              drawing.current = false;
              canvasRef.current?.getContext('2d')?.beginPath();
            }}
          />
          <button className="btn-primary mt-4 flex items-center gap-2" onClick={sign}>
            <PenLine size={16} /> Attach e-signature
          </button>
        </div>
      </section>
    </div>
  );
}
