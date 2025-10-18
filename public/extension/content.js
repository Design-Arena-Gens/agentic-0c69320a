(() => {
  const BASE_URL = 'https://agentic-0c69320a.vercel.app';

  function getTimezone() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return 'UTC'; }
  }

  function findEmailText() {
    const isGmail = location.host.includes('mail.google.com');
    const isOutlook = location.host.includes('outlook.');

    if (isGmail) {
      // Gmail: read visible email body elements
      const nodes = Array.from(document.querySelectorAll('div.a3s.aiL, div.gs div.a3s'));
      const text = nodes.map(n => n.innerText).filter(Boolean).join('\n\n').trim();
      return text;
    }

    if (isOutlook) {
      // Outlook: read reading pane content
      const node = document.querySelector('[aria-label="Message body"]') || document.querySelector('.ReadingPane');
      return node ? node.innerText.trim() : '';
    }

    return '';
  }

  function ensurePanel() {
    let panel = document.getElementById('mailmind-panel');
    if (panel) return panel;
    panel = document.createElement('div');
    panel.id = 'mailmind-panel';
    Object.assign(panel.style, {
      position: 'fixed', right: '16px', bottom: '16px', zIndex: 999999,
      background: '#0f152b', color: '#e4e8f5', border: '1px solid rgba(255,255,255,0.12)',
      borderRadius: '12px', padding: '12px', width: '320px', boxShadow: '0 10px 30px rgba(0,0,0,0.4)'
    });

    const btn = document.createElement('button');
    btn.textContent = 'Analyze with MailMind AI';
    Object.assign(btn.style, { background: '#4f8cff', color: '#fff', border: 'none', padding: '10px 12px', borderRadius: '8px', cursor: 'pointer', width: '100%', fontWeight: 700 });

    const status = document.createElement('div');
    status.style.marginTop = '8px';
    status.style.fontSize = '12px';
    status.style.color = '#8a93ad';

    const list = document.createElement('div');
    list.style.marginTop = '8px';
    list.style.maxHeight = '260px';
    list.style.overflow = 'auto';

    btn.addEventListener('click', async () => {
      const text = findEmailText();
      if (!text) { status.textContent = 'No email text detected.'; return; }
      status.textContent = 'Analyzing…';
      list.innerHTML = '';
      try {
        const res = await fetch(`${BASE_URL}/api/extract`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, timezone: getTimezone() })
        });
        const data = await res.json();
        const suggestions = data.suggestions || [];
        status.textContent = suggestions.length ? `Found ${suggestions.length} suggestion(s)` : 'No suggestions found.';
        for (const s of suggestions) {
          const card = document.createElement('div');
          Object.assign(card.style, { border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '8px', marginBottom: '8px' });
          const title = document.createElement('div');
          title.textContent = `${s.type.toUpperCase()}: ${s.title} (${Math.round(s.confidence*100)}%)`;
          title.style.fontWeight = '700';
          const ctx = document.createElement('div');
          ctx.textContent = s.context;
          ctx.style.whiteSpace = 'pre-wrap';
          ctx.style.fontSize = '12px';
          ctx.style.color = '#8a93ad';
          const dl = document.createElement('button');
          dl.textContent = 'Download .ics';
          Object.assign(dl.style, { marginTop: '6px', background: '#4f8cff', color: '#fff', border: 'none', padding: '6px 8px', borderRadius: '6px', cursor: 'pointer' });
          dl.addEventListener('click', async () => {
            const res = await fetch(`${BASE_URL}/api/ics`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: s.title, start: s.start, end: s.end, allDay: s.allDay, description: s.context, location: s.location }) });
            const text = await res.text();
            const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href = url; a.download = 'MailMind.ics'; a.click(); URL.revokeObjectURL(url);
          });
          card.append(title, ctx, dl);
          list.appendChild(card);
        }
      } catch (e) {
        status.textContent = 'Error while analyzing.';
      }
    });

    const close = document.createElement('button');
    close.textContent = '×';
    Object.assign(close.style, { position: 'absolute', top: '4px', right: '8px', background: 'transparent', color: '#8a93ad', border: 'none', fontSize: '18px', cursor: 'pointer' });
    close.addEventListener('click', () => panel.remove());

    panel.append(close, btn, status, list);
    document.body.appendChild(panel);
    return panel;
  }

  function installFloatingActivator() {
    const activatorId = 'mailmind-activator';
    if (document.getElementById(activatorId)) return;
    const button = document.createElement('button');
    button.id = activatorId;
    button.textContent = '🧠 MailMind';
    Object.assign(button.style, { position: 'fixed', right: '16px', bottom: '16px', zIndex: 999998, background: '#1c2d5f', color: '#fff', border: 'none', padding: '10px 12px', borderRadius: '9999px', cursor: 'pointer', fontWeight: 700 });
    button.addEventListener('click', ensurePanel);
    document.body.appendChild(button);
  }

  const observer = new MutationObserver(() => {
    installFloatingActivator();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  installFloatingActivator();
})();
