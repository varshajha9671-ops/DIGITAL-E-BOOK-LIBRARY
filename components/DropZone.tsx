'use client';
import { useState } from 'react';
export default function DropZone({ label, accept, file, onFile }: { label: string; accept: string; file: File | null; onFile: (f: File | null) => void }) {
  const [over, setOver] = useState(false);
  return (
    <label onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); onFile(e.dataTransfer.files?.[0] || null); }}
      className={`block rounded-xl border-2 border-dashed p-5 text-center cursor-pointer ${over ? 'border-accent bg-accent/10' : 'border-line'}`}>
      <span className="font-semibold block">{label}</span>
      <span className="text-sm opacity-70">{file ? `${file.name} (${(file.size / 1048576).toFixed(1)} MB)` : 'Drag a file here or click to choose'}</span>
      <input type="file" accept={accept} className="sr-only" onChange={(e) => onFile(e.target.files?.[0] || null)} />
    </label>
  );
}
