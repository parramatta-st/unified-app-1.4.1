import Header from '../../components/Header';
import { useEffect, useMemo, useState } from 'react';

type Item = {
  id:number; subject:string; topic:string; year:string;
  type?:string; name?:string; item_type?:string;
  path?:string; page_count?:number; file_bytes?:number; active?:number;
};

export default function PrintPage() {
  const [status, setStatus] = useState<string>('Checking…');
  const [qty, setQty] = useState<number>(1);
  const [student, setStudent] = useState('');
  const [catalog, setCatalog] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>('');
  const [step, setStep] = useState<{year?:string; subject?:string; topic?:string}>({});

  // Load contacts for datalist (student mandatory)
  const [contacts, setContacts] = useState<{firstName?:string; lastName?:string; parentEmail?:string}[]>([]);
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_CONTACTS_CSV_URL || '';
    if (!url) return;
    import('../../lib/csv').then(async m => {
      const rows = await m.fetchCSV<any>(url);
      setContacts(rows);
    }).catch(()=>{});
  }, []);

  function fullName(c:any) {
    const a = [c.firstName, c.lastName].filter(Boolean).join(' ').trim();
    return a || '';
  }

  async function refresh() {
    setStatus('Checking…');
    try {
      const h = await fetch('/api/print-proxy?action=health').then(r => r.json());
      if (!h?.ok) throw new Error('Not connected');
      setStatus(`Connected · ${h.printer || 'Printer'}`);
      const c = await fetch('/api/print-proxy?action=catalog').then(r => r.json());
      const items: Item[] = (c?.items || []).map((it:Item)=> ({
        ...it,
        type: it.type || it.item_type || 'Lesson',
        name: it.name || (it.type || it.item_type || 'Lesson')
      }));
      setCatalog(items);
    } catch (e:any) {
      setStatus('Not Connected');
      setCatalog([]);
    }
  }

  useEffect(() => { refresh(); }, []);

  // Data groupings
  const years = useMemo(() => Array.from(new Set(catalog.map(i => i.year))).sort(), [catalog]);
  const subjects = useMemo(() => Array.from(new Set(catalog.filter(i => !step.year || i.year===step.year).map(i => i.subject))).sort(), [catalog, step.year]);
  const topics = useMemo(() => Array.from(new Set(catalog.filter(i => (!step.year||i.year===step.year) && (!step.subject||i.subject===step.subject)).map(i => i.topic))).sort(), [catalog, step.year, step.subject]);
  const itemsInTopic = useMemo(() => catalog.filter(i => i.year===step.year && i.subject===step.subject && i.topic===step.topic), [catalog, step]);

  // Print single
  async function sendPrint(material_id:number) {
    if (!student) { setMessage('Pick a student first.'); return; }
    setBusy(true); setMessage('');
    try {
      const body = { material_id, qty, meta: { student } };
      const r = await fetch('/api/print-proxy?action=print', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
      const j = await r.json();
      if (!j?.ok) throw new Error(j?.error || 'Print failed');
      setMessage('Sent to printer.');
      await fetch('/api/log-print', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ when: new Date().toISOString(), kind:'print', student, qty, ok:true, year: step.year, subject: step.subject, topic: step.topic }) });
    } catch (e:any) {
      setMessage(e?.message || 'Print failed');
    } finally {
      setBusy(false);
    }
  }

  // Print entire topic
  async function printTopic() {
    if (!student) { setMessage('Pick a student first.'); return; }
    if (!step.year || !step.subject || !step.topic) return;
    setBusy(true); setMessage('');
    try {
      const body = { topic: step.topic, year: step.year, subject: step.subject, qty, meta: { student } };
      const r = await fetch('/api/print-proxy?action=print-topic', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
      const j = await r.json();
      if (!j?.ok) throw new Error(j?.error || 'Print failed');
      setMessage('Topic sent to printer.');
      await fetch('/api/log-print', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ when: new Date().toISOString(), kind:'print-topic', student, qty, ok:true, year: step.year, subject: step.subject, topic: step.topic }) });
    } catch (e:any) {
      setMessage(e?.message || 'Print failed');
    } finally {
      setBusy(false);
    }
  }

  // Helpers
  function Tile(props: any) { return <button {...props} className={"tile w-full text-left " + (props.className||'')} /> }

  return (
    <div className="min-h-screen text-neutral-100">
      <Header />
      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <div className="grid md:grid-cols-2 gap-4">
          <div className="card section">
            <div className="h2 mb-2">Status</div>
            <div className="small mb-3">{status}</div>
            <button className="btn btn-muted" onClick={refresh}>Refresh</button>
          </div>
          <div className="card section">
            <div className="h2 mb-2">Quantity</div>
            <input type="number" min={1} max={50} value={qty} onChange={e=>setQty(parseInt(e.target.value||'1',10))} className="input w-32" />
          </div>
        </div>

        <div className="card section">
          <div className="h2 mb-4">Select a Year</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {years.map(y=> (
              <Tile key={y} onClick={()=>setStep({year:y})}>
                <span className="inline-block w-10 h-10 rounded-lg bg-neutral-800 mr-3" />
                <span className="text-xl font-semibold">{y}</span>
              </Tile>
            ))}
            {years.length===0 && <div className="small">No materials available.</div>}
          </div>
        </div>

        {step.year && (
          <div className="card section">
            <div className="flex items-center justify-between">
              <div className="h2 mb-4">Select a Subject</div>
              <button className="btn btn-muted" onClick={()=>setStep({})}>All Years</button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {subjects.map(s => (
                <Tile key={s} onClick={()=>setStep({year: step.year, subject: s})}>
                  <span className="inline-block w-8 h-8 rounded-lg bg-neutral-800 mr-3" />
                  <span className="font-semibold">{s}</span>
                </Tile>
              ))}
            </div>
          </div>
        )}

        {step.year && step.subject && (
          <div className="card section">
            <div className="flex items-center justify-between">
              <div className="h2 mb-4">Select a Topic</div>
              <button className="btn btn-muted" onClick={()=>setStep({year: step.year})}>Back</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {topics.map(t => (
                <Tile key={t} onClick={()=>setStep({year: step.year, subject: step.subject, topic: t})}>
                  <span className="inline-block w-8 h-8 rounded-lg bg-neutral-800 mr-3" />
                  <span className="font-semibold">{t}</span>
                </Tile>
              ))}
            </div>
          </div>
        )}

        {step.year && step.subject && step.topic && (
          <div className="card section space-y-4">
            <div className="flex flex-wrap items-center gap-2 justify-between">
              <div className="h2">Items • {step.subject} • {step.topic} • {step.year}</div>
              <div className="flex items-center gap-2">
                <div className="small">Student (required)</div>
                <div>
                  <input className="input w-56" list="students" value={student} onChange={e=>setStudent(e.target.value)} placeholder="Select student…" required />
                  <datalist id="students">
                    {contacts.map((c,i)=>(<option key={i} value={fullName(c)}>{c.parentEmail}</option>))}
                  </datalist>
                </div>
                <button className="btn btn-primary disabled:opacity-60" onClick={printTopic} disabled={busy || !student}>Print Topic (L+R+H)</button>
              </div>
            </div>
            <div className="rounded-xl border border-neutral-800 overflow-hidden">
              <div className="grid grid-cols-12 text-sm text-neutral-400 px-4 py-2 bg-neutral-900">
                <div className="col-span-3">Type</div>
                <div className="col-span-7">Name</div>
                <div className="col-span-2 text-right">Action</div>
              </div>
              {itemsInTopic.map(it => (
                <div key={it.id} className="grid grid-cols-12 items-center px-4 py-3 hover:bg-neutral-900/50">
                  <div className="col-span-3">{it.type || it.item_type || 'Lesson'}</div>
                  <div className="col-span-7">{it.name || it.type}</div>
                  <div className="col-span-2 text-right">
                    <button disabled={busy || !student} onClick={()=>sendPrint(it.id)} className="btn btn-primary disabled:opacity-60">Print</button>
                  </div>
                </div>
              ))}
            </div>
            {message && <div className="small">{message}</div>}
          </div>
        )}

      </main>
    </div>
  );
}
