"use client";
import { useMemo, useState } from 'react';
import { DateTime } from 'luxon';

type Suggestion = {
  id: string;
  type: 'event' | 'reminder';
  title: string;
  start?: string;
  end?: string;
  allDay?: boolean;
  location?: string;
  confidence: number;
  context: string;
};

export default function HomePage() {
  const [emailText, setEmailText] = useState<string>(
    `Hi team,\n\nLet's meet on Tuesday at 2pm PT for 45 minutes to review Q4 plans. Location: Zoom.\n\nAlso, marketing copy is due next Friday.\n\nFYI: Midterm exam window is Oct 25-27.\n\nThanks!`
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);

  const userTz = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);

  async function analyze() {
    setLoading(true);
    setError(null);
    setSuggestions([]);
    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: emailText, timezone: userTz }),
      });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const data = await res.json();
      setSuggestions(data.suggestions as Suggestion[]);
    } catch (e: any) {
      setError(e?.message ?? 'Unexpected error');
    } finally {
      setLoading(false);
    }
  }

  async function downloadICS(s: Suggestion) {
    const res = await fetch('/api/ics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: s.title,
        start: s.start,
        end: s.end,
        allDay: s.allDay,
        description: s.context,
        location: s.location,
      }),
    });
    const text = await res.text();
    const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const dt = s.start ? DateTime.fromISO(s.start).toFormat('yyyyLLdd_HHmm') : DateTime.now().toFormat('yyyyLLdd');
    a.download = `MailMind_${dt}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid gap-16">
      <section>
        <h1>Intelligent scheduling from your inbox</h1>
        <p className="lead">Paste an email below. MailMind AI finds meetings, deadlines, and exam schedules and proposes calendar items.</p>
      </section>
      <section className="panel">
        <label htmlFor="emailText" className="label">Email text</label>
        <textarea id="emailText" value={emailText} onChange={(e) => setEmailText(e.target.value)} className="textarea" rows={12} />
        <div className="row">
          <button onClick={analyze} className="btn" disabled={loading}>{loading ? 'Analyzing…' : 'Analyze'}</button>
          <span className="muted">Detected timezone: {userTz}</span>
        </div>
        {error && <p className="error">{error}</p>}
      </section>
      <section className="panel">
        <h2>Suggestions</h2>
        {suggestions.length === 0 && <p className="muted">No suggestions yet.</p>}
        <div className="card-grid">
          {suggestions.map((s) => (
            <div className="card" key={s.id}>
              <div className="card-header">
                <span className={`badge ${s.type === 'event' ? 'badge-blue' : 'badge-amber'}`}>{s.type}</span>
                <span className="badge">{Math.round(s.confidence * 100)}%</span>
              </div>
              <h3>{s.title}</h3>
              {s.start && (
                <p className="muted">
                  Start: {DateTime.fromISO(s.start).toLocaleString(DateTime.DATETIME_MED)}{s.end ? ` → ${DateTime.fromISO(s.end).toLocaleString(DateTime.DATETIME_MED)}` : ''}
                </p>
              )}
              {s.allDay && <p className="muted">All-day</p>}
              {s.location && <p className="muted">Location: {s.location}</p>}
              <details>
                <summary>Context</summary>
                <pre className="prewrap">{s.context}</pre>
              </details>
              <div className="row">
                <button className="btn" onClick={() => downloadICS(s)}>Download .ics</button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
