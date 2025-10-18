export default function ArchitecturePage() {
  return (
    <div className="grid gap-16">
      <section>
        <h1>MailMind AI Architecture</h1>
        <p className="lead">Workflow and components for Gmail and Outlook integration, extraction, and calendar suggestions.</p>
      </section>

      <section className="panel">
        <h2>Workflow</h2>
        <ol className="list">
          <li>Content script observes Gmail/Outlook DOM to detect open or selected email threads.</li>
          <li>User invokes “Analyze with MailMind AI” from injected UI.</li>
          <li>Extension extracts visible email text (sender, subject, body) and browser timezone.</li>
          <li>Extension sends payload to <code>/api/extract</code> with text, timezone, and optional thread metadata.</li>
          <li>Server parses temporal entities (Chrono) and applies domain rules to propose events or reminders.</li>
          <li>Client shows suggestions with confidence; user can download <code>.ics</code> via <code>/api/ics</code> or add to calendar.</li>
        </ol>
      </section>

      <section className="panel">
        <h2>Key Components</h2>
        <ul className="list">
          <li><strong>Chrome Extension (MV3)</strong>: content script, service worker, minimal popup.</li>
          <li><strong>Extraction API</strong>: Next.js route using Chrono + rules + Zod validation.</li>
          <li><strong>ICS API</strong>: Generates RFC 5545-compliant calendar files.</li>
          <li><strong>UI</strong>: Demo page to test extraction and event creation.</li>
        </ul>
      </section>

      <section className="panel">
        <h2>Detection Rules</h2>
        <ul className="list">
          <li><strong>Meetings</strong>: phrases like “meet”, “call”, “review”, “sync”, location hints like Zoom/Meet.
          </li>
          <li><strong>Deadlines</strong>: “due”, “deadline”, “submit by”, “EOD/EOW/EOM”.</li>
          <li><strong>Exams/Tests</strong>: “exam”, “test”, “midterm”, window ranges.</li>
          <li><strong>Durations</strong>: “for 30 minutes”, “1h”, “45 min”.</li>
        </ul>
      </section>

      <section className="panel">
        <h2>Privacy & Security</h2>
        <ul className="list">
          <li>Processes only user-selected text. No persistent storage by default.</li>
          <li>Send minimal data; anonymize by stripping signatures/PII if configured.</li>
          <li>All server communication over HTTPS.</li>
          <li>Content Security Policy restricts origins.</li>
        </ul>
      </section>

      <section className="panel">
        <h2>Extensibility</h2>
        <ul className="list">
          <li>Plug-in rule modules per vertical (education, sales, recruiting).</li>
          <li>Optional OAuth to create events directly in Google/Microsoft calendars.</li>
          <li>LLM re-ranking layer to improve confidence scoring.</li>
        </ul>
      </section>
    </div>
  );
}
