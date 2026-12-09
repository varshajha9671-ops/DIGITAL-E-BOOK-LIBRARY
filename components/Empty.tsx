export default function Empty({ title, hint }: { title: string; hint?: string }) {
  return <div className="rounded-xl border border-dashed border-line p-10 text-center"><p className="font-semibold">{title}</p>{hint && <p className="text-sm opacity-70 mt-1">{hint}</p>}</div>;
}
