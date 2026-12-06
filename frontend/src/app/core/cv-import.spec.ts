import { parseClassic } from './classic-cv';
import { fromCvText, normalizeContent, toCvText } from './cv-builder';

/**
 * The text /api/cv/extract returns for the same CV uploaded as .docx and as .pdf (the backend's
 * SameCvDocxPdfTests checks that both give exactly this), read into the builder's CV.
 */
const EXTRACTED = [
  'Max Mustermann',
  'max@example.com · +49 170 1234567 · Berlin · linkedin.com/in/max · github.com/max · max-mustermann.de',
  'Profil',
  'Informatikstudent mit Erfahrung in Java und Angular.',
  'Berufserfahrung',
  'Werkstudent | Beispiel GmbH   03/2023 – heute',
  '• Entwicklung von REST-APIs mit Spring Boot',
  '• Wartung der Angular-Oberfläche',
  'Hochschulprojekte',
  'Lernplattform | Angular, Spring   2024',
  '• Login und Rollen umgesetzt',
  'Bildung',
  'B.Sc. Informatik, TU Berlin   2021 – 2025',
  '• Schwerpunkt Softwaretechnik',
  'Zertifikate',
  'Oracle Java SE 17 Developer   2023',
  'Kenntnisse',
  'Programmierung: Java, TypeScript, SQL',
  'Sprachen',
  'Deutsch (Muttersprache), Englisch (C1)',
].join('\n');

describe('CV import (docx and pdf)', () => {
  const cv = fromCvText(EXTRACTED, 'classic');
  const section = (kind: string) => cv.sections.find((s) => s.kind === kind)!;

  it('puts every part in its section', () => {
    expect(section('summary').text).toBe('Informatikstudent mit Erfahrung in Java und Angular.');
    expect(section('experience').entries.map((e) => [e.title, e.org, e.start, e.end, e.present])).toEqual([
      ['Werkstudent', 'Beispiel GmbH', '03/2023', '', true],
    ]);
    expect(section('projects').entries.map((e) => [e.title, e.start])).toEqual([['Lernplattform | Angular, Spring', '2024']]);
    expect(section('education').entries.map((e) => e.title)).toEqual(['B.Sc. Informatik']);
    expect(section('certifications').entries.map((e) => [e.title, e.start])).toEqual([['Oracle Java SE 17 Developer', '2023']]);
    expect(section('skills').text).toBe('Programmierung: Java, TypeScript, SQL\nSprachen: Deutsch (Muttersprache), Englisch (C1)');
  });

  it('reads list items as bullets of their entry', () => {
    expect(section('experience').entries[0].bullets).toEqual([
      'Entwicklung von REST-APIs mit Spring Boot',
      'Wartung der Angular-Oberfläche',
    ]);
    expect(section('projects').entries[0].bullets).toEqual(['Login und Rollen umgesetzt']);
    expect(section('education').entries[0].bullets).toEqual(['Schwerpunkt Softwaretechnik']);
  });

  it('splits the contact line into fields and joins them with " · "', () => {
    expect(cv.contact).toEqual({
      name: 'Max Mustermann',
      email: 'max@example.com',
      phone: '+49 170 1234567',
      location: 'Berlin',
      linkedin: 'linkedin.com/in/max',
      github: 'github.com/max',
      website: 'max-mustermann.de',
      extraLinks: [],
    });
    const text = toCvText(cv);
    expect(text.split('\n')[1]).toBe(
      'max@example.com · +49 170 1234567 · Berlin · linkedin.com/in/max · github.com/max · max-mustermann.de',
    );
    expect(parseClassic(text).contact.map((c) => c.kind)).toEqual(['email', 'phone', 'location', 'linkedin', 'github', 'link']);
  });

  it('reads labels and separators without spaces', () => {
    const other = fromCvText('Max Mustermann\nTel.: +49 170 1234567|E-Mail: max@example.com|Berlin\n\nBildungsweg\nAbitur   2019', 'classic');
    expect([other.contact.phone, other.contact.email, other.contact.location]).toEqual(['+49 170 1234567', 'max@example.com', 'Berlin']);
    expect(other.sections.find((s) => s.kind === 'education')!.entries[0].title).toBe('Abitur');
    expect(other.sections.find((s) => s.kind === 'summary')!.text).toBe('');
  });

  it('recognizes German and English headings', () => {
    const headings: [string, string][] = [
      ['Bildung', 'education'], ['Bildungsweg', 'education'], ['Ausbildung', 'education'], ['Studium', 'education'], ['EDUCATION', 'education'],
      ['Berufserfahrung', 'experience'], ['Erfahrung', 'experience'], ['Praktika', 'experience'], ['Experience', 'experience'],
      ['Projekte', 'projects'], ['Hochschulprojekte', 'projects'], ['Projects', 'projects'],
      ['Zertifikate', 'certifications'], ['Weiterbildungen', 'certifications'], ['Certificates', 'certifications'],
      ['Kenntnisse', 'skills'], ['Skills', 'skills'], ['Fähigkeiten', 'skills'], ['Sprachen', 'skills'], ['Languages', 'skills'],
    ];
    for (const [heading, kind] of headings) {
      const parsed = fromCvText(`Max\n\n${heading}\nEintrag   2020`, 'classic');
      const found = parsed.sections.find((s) => s.entries.length || s.text.includes('Eintrag'));
      expect([heading, found?.kind]).toEqual([heading, kind]);
    }
    for (const heading of ['Profil', 'Über mich', 'Summary']) {
      expect(fromCvText(`Max\n\n${heading}\nText über mich.`, 'classic').sections.find((s) => s.kind === 'summary')!.text).toBe('Text über mich.');
    }
  });

  it('moves the old single links field into LinkedIn, GitHub and website', () => {
    const migrated = normalizeContent({ contact: { links: 'linkedin.com/in/max, github.com/max, max.dev' } }, 'classic')!;
    expect([migrated.contact.linkedin, migrated.contact.github, migrated.contact.website]).toEqual([
      'linkedin.com/in/max',
      'github.com/max',
      'max.dev',
    ]);
  });
});
