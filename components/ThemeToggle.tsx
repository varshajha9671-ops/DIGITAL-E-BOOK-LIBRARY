'use client';
export default function ThemeToggle() {
  return (
    <button className="btn btn-ghost !py-1" aria-label="Toggle light and dark mode"
      onClick={() => { const d = document.documentElement.classList.toggle('dark'); try { localStorage.setItem('theme', d ? 'dark' : 'light'); } catch {} }}>
      ◐
    </button>
  );
}
