import { parseClassic } from './classic-cv';
import { applyTailoring, tailorStructure } from './tailor-structure';

/** A German CV with experience, projects, education, certificates and skills. */
const CV = [
  'Max Mustermann',
  'Softwareentwickler',
  'max@example.com · +49 170 1234567 · Berlin · linkedin.com/in/max · github.com/max',
  '',
  'Profil',
  'Informatikstudent mit Erfahrung in Java und Angular,',
  'der gerne an Webanwendungen arbeitet.',
  '',
  'Berufserfahrung',
  'Werkstudent|Beispiel GmbH   03/2023 – heute',
  '- Entwicklung von REST-APIs mit Spring Boot',
  '•Wartung der Angular-Oberfläche',
  '',
  'Praktikant | Muster AG   2022',
  '- Tests mit JUnit geschrieben',
  '',
  'Hochschulprojekte',
  'Lernplattform | Angular, Spring   2024',
  '- Login und Rollen umgesetzt',
  '- Datenbank mit PostgreSQL entworfen',
  '',
  'Bildung',
  'B.Sc. Informatik, TU Berlin   2021 – 2025',
  '- Schwerpunkt Softwaretechnik',
  '',
  'Zertifikate',
  'Oracle Java SE 17 Developer 2023',
  '',
  'Kenntnisse',
  'Programmierung: Java, TypeScript, SQL',
  'Sprachen: Deutsch (Muttersprache), Englisch (C1)',
].join('\n');

/** Headings, entry titles and bullet counts as the Classic template draws them. */
function shape(text: string) {
  const cv = parseClassic(text);
  const out: string[] = [`summary:${cv.summaryHeading}:${cv.summary.length}`];
  for (const block of cv.blocks) {
    if (block.kind === 'heading') out.push(`# ${block.text}`);
    else if (block.kind === 'entry') out.push(`entry ${block.title.map((r) => r.text).join('')}`);
    else if (block.kind === 'bullet') out.push('•');
    else if (block.kind === 'text') out.push(`text ${block.runs.map((r) => r.text).join('')}`);
  }
  return { name: cv.name, title: cv.title, contact: cv.contact.map((c) => c.text), blocks: out };
}

describe('tailorStructure', () => {
  const structure = tailorStructure(CV);

  it('reads the CV as contact, summary, sections → entries → bullets', () => {
    const { cv } = structure;
    expect(cv.name).toBe('Max Mustermann');
    expect(cv.title).toBe('Softwareentwickler');
    expect(cv.contact).toHaveLength(1);
    expect(cv.summary).toBe('Informatikstudent mit Erfahrung in Java und Angular, der gerne an Webanwendungen arbeitet.');
    expect(cv.sections.map((s) => [s.heading, s.kind])).toEqual([
      ['Berufserfahrung', 'experience'],
      ['Hochschulprojekte', 'projects'],
      ['Bildung', 'education'],
      ['Zertifikate', 'certifications'],
      ['Kenntnisse', 'skills'],
    ]);
    expect(cv.sections[0].entries.map((e) => [e.title, e.dates, e.bullets.length])).toEqual([
      ['Werkstudent|Beispiel GmbH', '03/2023 – heute', 2],
      ['Praktikant | Muster AG', '2022', 1],
    ]);
    expect(cv.sections[1].entries[0].bullets).toHaveLength(2);
    expect(cv.sections[3].entries.map((e) => e.title)).toEqual(['Oracle Java SE 17 Developer']);
    expect(cv.sections[4].lines).toHaveLength(2);
  });

  it('never offers education, contact, headings or entry titles for rewording', () => {
    const paths = Object.keys(structure.slots);
    expect(paths.some((p) => p.startsWith('sections/2/'))).toBe(false);
    expect(paths).toContain('summary');
    expect(paths).toContain('sections/0/entries/0/bullets/1');
    expect(paths).toContain('sections/4/lines/0');
  });

  it('keeps exactly the same sections and bullet structure after tailoring', () => {
    const tailored = applyTailoring(CV, structure, [
      { path: 'title', replacement: 'Java-Entwickler' },
      { path: 'summary', replacement: 'Informatikstudent mit Praxis in Java, Spring Boot und Angular.' },
      { path: 'sections/0/entries/0/bullets/0', replacement: '- REST-APIs mit Spring Boot entwickelt\nund getestet' },
      { path: 'sections/0/entries/0/bullets/1', replacement: 'Angular-Oberfläche gewartet und erweitert' },
      { path: 'sections/1/entries/0/bullets/1', replacement: 'PostgreSQL-Datenbank entworfen' },
      { path: 'sections/4/lines/0', replacement: 'Programmierung: Java, SQL, TypeScript' },
      // Not editable: ignored.
      { path: 'sections/2/entries/0/bullets/0', replacement: 'Erfunden' },
    ]);
    const before = shape(CV);
    const after = shape(tailored);
    expect(after.blocks.filter((b) => !b.startsWith('text Programmierung'))).toEqual(
      before.blocks.filter((b) => !b.startsWith('text Programmierung')),
    );
    expect(after.contact).toEqual(before.contact);
    expect(after.title).toBe('Java-Entwickler');
    expect(tailored).toContain('- REST-APIs mit Spring Boot entwickelt und getestet');
    expect(tailored).toContain('•Angular-Oberfläche gewartet und erweitert');
    expect(tailored).toContain('- Schwerpunkt Softwaretechnik');
    expect(tailored.split('\n').length).toBe(CV.split('\n').length - 1);
  });
});

describe('Classic template', () => {
  const cv = parseClassic(CV);

  it('shows every section heading, the summary heading included', () => {
    expect(cv.summaryHeading).toBe('Profil');
    expect(cv.blocks.filter((b) => b.kind === 'heading').map((b) => (b as { text: string }).text)).toEqual([
      'Berufserfahrung',
      'Hochschulprojekte',
      'Bildung',
      'Zertifikate',
      'Kenntnisse',
    ]);
  });

  it('reads "•Text" as a bullet and puts spaces around "|"', () => {
    expect(cv.blocks.filter((b) => b.kind === 'bullet')).toHaveLength(6);
    const titles = cv.blocks.flatMap((b) => (b.kind === 'entry' ? [b.title.map((r) => r.text).join('')] : []));
    expect(titles[0]).toBe('Werkstudent | Beispiel GmbH');
  });
});
