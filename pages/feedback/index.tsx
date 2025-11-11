import Header from '../../components/Header';
import { useEffect, useMemo, useState } from 'react';
import { fetchCSV } from '../../lib/csv';
import { prn, applyTokens } from '../../utils/tokens';

type Contact = {
  id?: string;
  firstName?: string;
  lastName?: string;
  parentName?: string;
  parentEmail?: string;
  years?: string;
  pronouns?: string;
};

type Curriculum = {
  year: string;
  subject: string;
  strand: string;
  lesson: string;
  topic?: string;
  template1?: string;
  template2?: string;
  template3?: string;
};

function fullName(c: Contact) {
  const a = [c.firstName, c.lastName].filter(Boolean).join(' ').trim();
  return a || c.id || '';
}

export default function FeedbackPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [curr, setCurr] = useState<Curriculum[]>([]);
  const [student, setStudent] = useState('');
  const [year, setYear] = useState('');
  const [subject, setSubject] = useState('');
  const [strand, setStrand] = useState('');
  const [lesson, setLesson] = useState('');
  const [custom, setCustom] = useState('');
  const [body, setBody] = useState('Hi Parent,');
  const [subjectLine, setSubjectLine] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string>('');

  // Load CSVs client-side
  useEffect(() => {
    const load = async () => {
      try {
        const cc = await fetchCSV<Contact>(process.env.NEXT_PUBLIC_CONTACTS_CSV_URL || '');
        const cu = await fetchCSV<Curriculum>(process.env.NEXT_PUBLIC_CURRICULUM_CSV_URL || '');
        setContacts(cc);
        setCurr(cu);
      } catch (e) {
        console.error(e);
      }
    };
    load();
  }, []);

  // Datalists
  const years = useMemo(() => Array.from(new Set(curr.map(c => c.year))).sort(), [curr]);
  const subjects = useMemo(() => Array.from(new Set(curr.filter(c => !year || c.year===year).map(c => c.subject))).sort(), [curr, year]);
  const strands = useMemo(() => Array.from(new Set(curr.filter(c => (!year || c.year===year)&&(!subject||c.subject===subject)).map(c => c.strand))).sort(), [curr, year, subject]);
  const lessons = useMemo(() => Array.from(new Set(curr.filter(c => (!year || c.year===year)&&(!subject||c.subject===subject)&&(!strand||c.strand===strand)).map(c => c.lesson))).sort(), [curr, year, subject, strand]);

  // Current curriculum row (first match)
  const row = useMemo(() => curr.find(c => c.year===year && c.subject===subject && c.strand===strand && c.lesson===lesson), [curr, year, subject, strand, lesson]);

  // Student object
  const studentObj = useMemo(() => {
    const nameNorm = (student||'').toLowerCase();
    return contacts.find(c => fullName(c).toLowerCase() === nameNorm || (c.parentEmail||'').toLowerCase()===nameNorm);
  }, [contacts, student]);

  // Build preview
  useEffect(() => {
    const tokens = {
      name: fullName(studentObj || {firstName: student, lastName:''}),
      topic: row?.topic || '',
      tutor: (typeof window !== 'undefined' ? localStorage.getItem('st_tutor') : '') || '',
      centre: (typeof window !== 'undefined' ? localStorage.getItem('st_campus') : '') || (process.env.NEXT_PUBLIC_CAMPUS_NAME || ''),
      they: prn((studentObj?.pronouns || 'they/them')).they,
      them: prn((studentObj?.pronouns || 'they/them')).them,
      their: prn((studentObj?.pronouns || 'they/them')).their,
      theirs: prn((studentObj?.pronouns || 'they/them')).theirs,
      is_are: prn((studentObj?.pronouns || 'they/them')).is_are,
      has_have: prn((studentObj?.pronouns || 'they/them')).has_have,
      does_do: prn((studentObj?.pronouns || 'they/them')).does_do
    };
    const tpl = custom || row?.template1 || '';
    const rendered = applyTokens(tpl, tokens);
    setBody(rendered || 'Hi Parent,');
    setSubjectLine(`Lesson Feedback • ${row?.subject||''} • ${row?.topic||''}`.trim());
  }, [custom, row, studentObj]);

  async function send() {
    if (!studentObj?.parentEmail) { setMsg('Select a valid student (with email)'); return; }
    setBusy(true); setMsg('');
    try {
      const res = await fetch('/api/send-feedback', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({
          to: studentObj.parentEmail,
          subject: subjectLine || 'Lesson Feedback',
          html: body.replace(/\n/g,'<br>')
        })
      });
      const j = await res.json();
      if (!j?.ok) throw new Error(j?.error||'Send failed');
      setMsg('Sent ✔');
    } catch(e:any) {
      setMsg(e?.message || 'Send failed');
    } finally { setBusy(false); }
  }

  return (
    <div className="min-h-screen text-neutral-100">
      <Header />
      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <div className="h1">Lesson Feedback</div>

        <div className="grid md:grid-cols-4 gap-4">
          <div className="md:col-span-1 card section">
            <div className="small mb-2">Student (required)</div>
            <input className="input" list="students" value={student} onChange={e=>setStudent(e.target.value)} placeholder="Search name or email…" required />
            <datalist id="students">
              {contacts.map((c,i)=>(
                <option key={i} value={fullName(c)}>{c.parentEmail}</option>
              ))}
            </datalist>
          </div>

          <div className="card section">
            <div className="small mb-2">Year</div>
            <select className="input" value={year} onChange={e=>setYear(e.target.value)}>
              <option value="">Select year…</option>
              {years.map(y=> <option key={y} value={y}>{y}</option>)}
            </select>
          </div>

          <div className="card section">
            <div className="small mb-2">Subject</div>
            <select className="input" value={subject} onChange={e=>setSubject(e.target.value)}>
              <option value="">Select subject…</option>
              {subjects.map(y=> <option key={y} value={y}>{y}</option>)}
            </select>
          </div>

          <div className="card section">
            <div className="small mb-2">Strand</div>
            <select className="input" value={strand} onChange={e=>setStrand(e.target.value)}>
              <option value="">Select strand…</option>
              {strands.map(y=> <option key={y} value={y}>{y}</option>)}
            </select>
          </div>

          <div className="card section md:col-span-2">
            <div className="small mb-2">Lesson</div>
            <select className="input" value={lesson} onChange={e=>setLesson(e.target.value)}>
              <option value="">Select lesson…</option>
              {lessons.map(y=> <option key={y} value={y}>{y}</option>)}
            </select>
          </div>

          <div className="card section md:col-span-2">
            <div className="small mb-2">Topic</div>
            <div className="input">{row?.topic || 'Will load from curriculum CSV'}</div>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {[row?.template1||'', row?.template2||'', row?.template3||''].map((t,i)=>(
            <div key={i} className="card section space-y-2">
              <div className="small mb-1">Template {i+1}</div>
              <textarea className="input h-40" value={t} readOnly />
              <button className="btn btn-muted" onClick={()=>setCustom(t)}>Use this</button>
            </div>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="card section">
            <div className="small mb-1">Custom message</div>
            <textarea className="input h-40" value={custom} onChange={e=>setCustom(e.target.value)} placeholder="Write a custom message… Use {they}/{their}/{is_are} tokens if needed." />
          </div>
          <div className="card section">
            <div className="small mb-1">Email Preview</div>
            <div className="grid grid-cols-5 gap-3 mb-2">
              <div className="col-span-1 small pt-2">To</div>
              <input className="col-span-4 input" value={studentObj?.parentEmail || ''} readOnly />
              <div className="col-span-1 small pt-2">Subject</div>
              <input className="col-span-4 input" value={subjectLine} onChange={e=>setSubjectLine(e.target.value)} />
            </div>
            <textarea className="input h-52" value={body} onChange={e=>setBody(e.target.value)} />
            <div className="mt-3 flex gap-2">
              <button className="btn btn-primary" disabled={busy || !studentObj?.parentEmail} onClick={send}>{busy ? 'Sending…' : 'Send to Parent'}</button>
              {msg && <div className="small">{msg}</div>}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
