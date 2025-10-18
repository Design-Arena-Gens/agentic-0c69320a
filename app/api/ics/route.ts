import { NextRequest } from 'next/server';
import { z } from 'zod';

const Schema = z.object({
  title: z.string().min(1),
  start: z.string().optional(),
  end: z.string().optional(),
  allDay: z.boolean().optional(),
  description: z.string().optional(),
  location: z.string().optional(),
});

function pad(n: number): string { return n.toString().padStart(2, '0'); }

function formatICSDate(dt: Date): string {
  const yyyy = dt.getFullYear();
  const mm = pad(dt.getMonth() + 1);
  const dd = pad(dt.getDate());
  const hh = pad(dt.getHours());
  const min = pad(dt.getMinutes());
  const ss = pad(dt.getSeconds());
  return `${yyyy}${mm}${dd}T${hh}${min}${ss}`;
}

function escapeText(input?: string): string {
  if (!input) return '';
  return input
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export async function POST(req: NextRequest) {
  const json = await req.json();
  const { title, start, end, allDay, description, location } = Schema.parse(json);

  const dtStart = start ? new Date(start) : new Date();
  const dtEnd = end ? new Date(end) : new Date(dtStart.getTime() + 30 * 60 * 1000);
  const now = new Date();
  const uid = `${now.getTime()}-mailmind@local`;

  const lines: string[] = [];
  lines.push('BEGIN:VCALENDAR');
  lines.push('VERSION:2.0');
  lines.push('PRODID:-//MailMind AI//EN');
  lines.push('CALSCALE:GREGORIAN');
  lines.push('METHOD:PUBLISH');
  lines.push('BEGIN:VEVENT');
  lines.push(`UID:${uid}`);
  lines.push(`DTSTAMP:${formatICSDate(now)}Z`);
  if (allDay) {
    const endDay = new Date(dtEnd.getFullYear(), dtEnd.getMonth(), dtEnd.getDate() + 1);
    const ymd = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
    lines.push(`DTSTART;VALUE=DATE:${ymd(dtStart)}`);
    lines.push(`DTEND;VALUE=DATE:${ymd(endDay)}`);
  } else {
    lines.push(`DTSTART:${formatICSDate(dtStart)}Z`);
    lines.push(`DTEND:${formatICSDate(dtEnd)}Z`);
  }
  lines.push(`SUMMARY:${escapeText(title)}`);
  if (description) lines.push(`DESCRIPTION:${escapeText(description)}`);
  if (location) lines.push(`LOCATION:${escapeText(location)}`);
  lines.push('STATUS:CONFIRMED');
  lines.push('TRANSP:OPAQUE');
  lines.push('END:VEVENT');
  lines.push('END:VCALENDAR');

  const ics = lines.join('\r\n');
  return new Response(ics, {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="mailmind.ics"',
    },
  });
}
