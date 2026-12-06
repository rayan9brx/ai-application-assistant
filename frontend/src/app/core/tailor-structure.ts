import { BULLET, CERTIFICATES, ENTRY, PROJECTS, SUMMARY, TRAILING_YEAR, isContactLine, isHeading, isProse } from './classic-cv';
import { kindForHeading } from './cv-builder';

/**
 * The CV text as the structure the /tailor AI gets and must return unchanged (StructuredTailoring on
 * the backend): contact, summary, sections → entries → title, subtitle, dates, bullets. Every value
 * the AI may reword is tied to its line(s) in the text, so a change replaces exactly those lines and
 * headings, entries and bullets can never merge or move.
 */
export interface TailorEntry {
  title: string;
  subtitle: string;
  dates: string;
  /** Description lines of the entry that aren't bullets. */
  details: string[];
  bullets: string[];
}

export type TailorKind = 'experience' | 'projects' | 'education' | 'skills' | 'certifications' | 'other';

export interface TailorSection {
  heading: string;
  kind: TailorKind;
  /** Free text lines (skills lines, languages…). */
  lines: string[];
  entries: TailorEntry[];
}

export interface TailorCv {
  name: string;
  title: string;
  contact: string[];
  summary: string;
  sections: TailorSection[];
}

/** Lines `from`–`to` of the text hold the value; `prefix` (a bullet marker) is kept. */
interface Slot {
  from: number;
  to: number;
  prefix: string;
}

export interface TailorStructure {
  cv: TailorCv;
  /** Editable values by path: "title", "summary", "sections/1/entries/0/bullets/2"… */
  slots: Record<string, Slot>;
}

function sectionKind(heading: string): TailorKind {
  // Certificates first: "Weiterbildung" would otherwise read as education.
  if (CERTIFICATES.test(heading)) return 'certifications';
  const kind = kindForHeading(heading);
  if (kind === 'experience' || kind === 'projects' || kind === 'education' || kind === 'skills') return kind;
  return 'other';
}

export function tailorStructure(text: string): TailorStructure {
  const lines = text.replace(/\t/g, '    ').split(/\r\n?|\n/);
  const cv: TailorCv = { name: '', title: '', contact: [], summary: '', sections: [] };
  const slots: Record<string, Slot> = {};
  const slot = (path: string, from: number, to = from, prefix = '') => (slots[path] = { from, to, prefix });

  // Header, as parseClassic reads it: name, then up to 3 title / contact lines.
  let i = 0;
  while (i < lines.length && !lines[i].trim()) i++;
  if (i < lines.length) cv.name = lines[i++].trim();
  for (let n = 0; n < 3 && i < lines.length && lines[i].trim() && !isHeading(lines[i].trim()) && !isProse(lines[i].trim()); n++, i++) {
    const line = lines[i].trim();
    if (!cv.title && !cv.contact.length && !isContactLine(line)) {
      cv.title = line;
      slot('title', i);
    } else cv.contact.push(line);
  }

  // Summary: under its heading or before the first heading. Editable only as one paragraph.
  while (i < lines.length && !lines[i].trim()) i++;
  if (i < lines.length) {
    const first = lines[i].trim();
    const headed = SUMMARY.test(first.replace(/:$/, ''));
    if (headed || !isHeading(first)) {
      if (headed) i++;
      const start = i;
      for (; i < lines.length && !isHeading(lines[i].trim()); i++);
      let end = i - 1;
      while (end >= start && !lines[end].trim()) end--;
      let from = start;
      while (from <= end && !lines[from].trim()) from++;
      const body = lines.slice(from, end + 1);
      cv.summary = body.map((l) => l.trim()).join(' ').trim();
      if (body.length && body.every((l) => l.trim() && !BULLET.test(l))) slot('summary', from, end);
    }
  }

  let section: TailorSection | null = null;
  let entry: TailorEntry | null = null;
  let afterGap = false;
  for (; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    if (!line) {
      afterGap = true;
      continue;
    }
    if (isHeading(line)) {
      const heading = line.replace(/:$/, '');
      section = { heading, kind: sectionKind(heading), lines: [], entries: [] };
      cv.sections.push(section);
      entry = null;
      afterGap = false;
      continue;
    }
    if (!section) continue;
    const s = cv.sections.length - 1;
    const editable = section.kind !== 'education';
    const bullet = BULLET.exec(raw);
    if (section.kind === 'skills') {
      const k = section.lines.push(line.replace(BULLET, '')) - 1;
      slot(`sections/${s}/lines/${k}`, i, i, bullet?.[0] ?? '');
      continue;
    }
    const current: TailorSection = section;
    const newEntry = (value: Partial<TailorEntry>): TailorEntry => {
      const created = { title: '', subtitle: '', dates: '', details: [], bullets: [], ...value };
      current.entries.push(created);
      return created;
    };
    const e = () => `sections/${s}/entries/${current.entries.length - 1}`;
    let last: TailorEntry | null = entry;
    if (bullet) {
      last ??= newEntry({});
      const k = last.bullets.push(raw.slice(bullet[0].length).trim()) - 1;
      if (editable) slot(`${e()}/bullets/${k}`, i, i, bullet[0]);
    } else {
      const dated = ENTRY.exec(line) ?? (CERTIFICATES.test(current.heading) || PROJECTS.test(current.heading) ? TRAILING_YEAR.exec(line) : null);
      if (dated && /\d/.test(dated[2])) last = newEntry({ title: dated[1].trim(), dates: dated[2].trim() });
      else if (!last || afterGap || last.bullets.length) last = newEntry({ title: line });
      else if (!last.subtitle && !last.details.length) last.subtitle = line;
      else {
        const k = last.details.push(line) - 1;
        if (editable) slot(`${e()}/details/${k}`, i);
      }
    }
    entry = last;
    afterGap = false;
  }
  return { cv, slots };
}

/**
 * The text with each change put in its own line(s): only the value changes, its bullet marker and
 * every other line stay exactly as they were. Changes without a known path are ignored.
 */
export function applyTailoring(text: string, structure: TailorStructure, changes: { path?: string; replacement: string }[]): string {
  const lines = text.split(/\r\n?|\n/);
  const seen = new Set<string>();
  const edits = changes
    .filter((c) => c.path && structure.slots[c.path] && !seen.has(c.path) && seen.add(c.path))
    .map((c) => ({ slot: structure.slots[c.path!], value: c.replacement.replace(/\s+/g, ' ').trim() }))
    .filter((edit) => edit.value)
    .sort((a, b) => b.slot.from - a.slot.from);
  for (const { slot, value } of edits) {
    const indent = slot.prefix ? '' : (lines[slot.from].match(/^\s*/)?.[0] ?? '');
    lines.splice(slot.from, slot.to - slot.from + 1, indent + slot.prefix + value);
  }
  return lines.join('\n');
}
