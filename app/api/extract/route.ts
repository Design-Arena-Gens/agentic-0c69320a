import { NextRequest, NextResponse } from 'next/server';
import * as chrono from 'chrono-node';
import { DateTime, Duration } from 'luxon';
import { z } from 'zod';

const RequestSchema = z.object({
  text: z.string().min(1),
  timezone: z.string().optional(),
});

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

function inferTitle(text: string): string {
  const lower = text.toLowerCase();
  if (/(zoom|google meet|teams|call|meet|sync|review|standup)/.test(lower)) {
    return 'Meeting';
  }
  if (/(deadline|due|submit|by eod|eod|eow|eom)/.test(lower)) {
    return 'Deadline Reminder';
  }
  if (/(exam|test|midterm|final)/.test(lower)) {
    return 'Exam/Test';
  }
  return 'Reminder';
}

function detectLocation(text: string): string | undefined {
  const m = text.match(/(?:Location|Where)\s*:\s*(.+)/i);
  if (m) return m[1].trim();
  if (/(zoom|google meet|teams)/i.test(text)) return 'Online';
  return undefined;
}

function detectDuration(text: string): Duration | undefined {
  const m = text.match(/for\s+(\d{1,3})\s*(minutes|min|minute|hours|hrs|hr|h)\b/i);
  if (!m) return undefined;
  const amount = parseInt(m[1], 10);
  const unit = m[2].toLowerCase();
  if (unit.startsWith('min')) return Duration.fromObject({ minutes: amount });
  if (unit.startsWith('h')) return Duration.fromObject({ hours: amount });
  return undefined;
}

function score(text: string, context: string): number {
  let s = 0.5;
  if (/(meet|call|review|sync|standup)/i.test(context)) s += 0.2;
  if (/(deadline|due|submit)/i.test(context)) s += 0.2;
  if (/(exam|test|midterm|final)/i.test(context)) s += 0.2;
  if (/(zoom|meet|teams)/i.test(context)) s += 0.05;
  return Math.min(0.99, s);
}

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const { text, timezone } = RequestSchema.parse(json);

    const now = timezone ? DateTime.now().setZone(timezone) : DateTime.now();

    // Use Chrono with timezone assumption
    const results = chrono.parse(text, now.toJSDate());

    const suggestions: Suggestion[] = [];

    for (const r of results) {
      const contextSnippet = text.slice(Math.max(0, r.index - 80), Math.min(text.length, r.index + r.text.length + 80));
      const baseTitle = inferTitle(contextSnippet);
      const meetingLike = /(meet|call|review|sync|standup|zoom|teams|google meet)/i.test(contextSnippet);
      const deadlineLike = /(deadline|due|submit|by eod|eod|eow|eom)/i.test(contextSnippet);
      const examLike = /(exam|test|midterm|final)/i.test(contextSnippet);

      const startDate = r.start?.date();
      const endDate = r.end?.date();

      const start = startDate ? DateTime.fromJSDate(startDate, { zone: timezone ?? undefined }) : undefined;
      let end = endDate ? DateTime.fromJSDate(endDate, { zone: timezone ?? undefined }) : undefined;

      const dur = detectDuration(contextSnippet);
      if (start && !end && dur) {
        end = start.plus(dur);
      }

      // Determine if a time component (hour) is certain using Chrono's API
      const hasTimeComponent = !!(r.start && (r.start.isCertain?.('hour') ?? false));

      const suggestion: Suggestion = {
        id: `${r.index}-${r.text}`,
        type: meetingLike ? 'event' : deadlineLike || examLike ? 'reminder' : hasTimeComponent ? 'event' : 'reminder',
        title: baseTitle,
        start: start ? start.toISO() ?? undefined : undefined,
        end: end ? end.toISO() ?? undefined : undefined,
        allDay: start ? !hasTimeComponent : undefined,
        location: detectLocation(contextSnippet),
        confidence: score(text, contextSnippet),
        context: contextSnippet,
      };

      suggestions.push(suggestion);
    }

    // De-duplicate overlapping suggestions by identical start/end ranges
    const deduped = suggestions.filter((s, idx, arr) => idx === arr.findIndex(t => t.start === s.start && t.end === s.end && t.type === s.type));

    return NextResponse.json({ suggestions: deduped });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Invalid request' }, { status: 400 });
  }
}
