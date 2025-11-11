import Link from 'next/link';
import { useEffect, useState } from 'react';

export default function Header() {
  const [tutor, setTutor] = useState<string>('');
  const [campus, setCampus] = useState<string>('');

  useEffect(() => {
    try {
      setTutor(localStorage.getItem('st_tutor') || '');
      setCampus(localStorage.getItem('st_campus') || (process.env.NEXT_PUBLIC_CAMPUS_NAME || ''));
    } catch {}
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-neutral-950/80 backdrop-blur border-b border-neutral-900">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
        <div className="text-xl font-semibold">
          <span className="text-white">{process.env.NEXT_PUBLIC_CAMPUS_NAME || 'Success Tutoring'}</span>
        </div>
        <nav className="ml-auto flex items-center gap-2">
          <Link href="/print" className="btn btn-muted">Print</Link>
          <Link href="/feedback" className="btn btn-muted">Feedback</Link>
          <Link href="/login?next=/print" className="btn btn-muted">Logout</Link>
        </nav>
      </div>
      {(tutor || campus) && (
        <div className="max-w-6xl mx-auto px-4 pb-2 small">
          {campus && <span className="badge mr-2">Campus: {campus}</span>}
          {tutor && <span className="badge">Tutor: {tutor}</span>}
        </div>
      )}
    </header>
  );
}
