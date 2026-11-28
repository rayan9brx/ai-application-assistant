import { FaqItem } from '../pricing/pricing-config';

/**
 * The public guide pages (prerendered for search engines and AI crawlers). Each one opens with
 * a direct answer, keeps paragraphs short, ends with an FAQ and has one call to action.
 * No made-up numbers or reviews; comparisons state only verifiable facts.
 */
export type ContentPageId =
  | 'tailor-en'
  | 'ats-en'
  | 'vs-chatgpt'
  | 'tailor-de'
  | 'ats-de'
  | 'werkstudent-de';

export interface ContentSection {
  heading: string;
  paragraphs?: readonly string[];
  /** Shown as a numbered list. */
  steps?: readonly string[];
  /** Shown as a bulleted list. */
  bullets?: readonly string[];
  table?: { caption: string; headers: readonly string[]; rows: readonly (readonly string[])[] };
}

export interface ContentPageData {
  lang: 'en' | 'de';
  pill: string;
  title: string;
  /** The direct answer, two sentences at most. */
  answer: string;
  sections: readonly ContentSection[];
  faqTitle: string;
  faq: readonly FaqItem[];
  cta: { title: string; label: string; target: 'check' | 'tailor' };
}

export const CONTENT_PAGES: Record<ContentPageId, ContentPageData> = {
  'tailor-en': {
    lang: 'en',
    pill: 'Guide',
    title: 'Tailor your CV to a job description',
    answer:
      'To tailor your CV to a job description, match its wording, keywords and priorities to the job ad without adding anything that isn’t true. Rezumo does this with AI: paste the job ad, review each suggested change and download the tailored CV as a PDF.',
    sections: [
      {
        heading: 'Why tailoring matters',
        paragraphs: [
          'Recruiters and applicant tracking systems (ATS) compare your CV with the job ad. If the ad asks for “stakeholder management” and your CV says “worked with other teams”, the match is easy to miss.',
          'A tailored CV uses the employer’s words for skills you really have and puts the most relevant experience first.',
        ],
      },
      {
        heading: 'How tailoring works in Rezumo',
        steps: [
          'Upload your CV as PDF or Word, or paste the text.',
          'Paste the job ad. Rezumo shows a match score and the keywords that matter for this job.',
          'The AI suggests changes: it rephrases, reorders and emphasizes what is already in your CV.',
          'Accept or reject every change. Keywords you don’t have are listed separately, to add only if they are true.',
          'Download an ATS-friendly PDF. Your base CV stays unchanged; the tailored version is saved as a new CV.',
        ],
      },
      {
        heading: 'What tailoring should not do',
        paragraphs: [
          'Tailoring is not inventing experience. Rezumo never adds jobs, degrees or skills on its own, and you decide on every change.',
        ],
      },
    ],
    faqTitle: 'Questions about tailoring',
    faq: [
      {
        question: 'How do I tailor my CV to a job description?',
        answer:
          'Read the job ad for its key skills and wording, then reflect them in your summary, experience and skills sections where they are true. Rezumo automates this: paste the job ad and review the suggested changes.',
      },
      {
        question: 'Does Rezumo make up experience?',
        answer:
          'No. It only rephrases, reorders and emphasizes what is in your CV. Missing keywords are shown separately so you can add them only if they apply to you.',
      },
      {
        question: 'Will my original CV be changed?',
        answer: 'No. The tailored version is saved as a new CV, with the job ad attached, and your base CV stays as it was.',
      },
      {
        question: 'Is tailoring free?',
        answer: 'You can start for free. The Free plan includes a limited number of AI uses per month; Pro removes the limit.',
        link: { label: 'See pricing', href: '/pricing' },
      },
    ],
    cta: { title: 'Tailor your CV to your next job', label: 'Tailor my CV', target: 'tailor' },
  },

  'ats-en': {
    lang: 'en',
    pill: 'ATS CV checker',
    title: 'Free ATS CV checker',
    answer:
      'An ATS (applicant tracking system) is software employers use to collect applications and read CVs as text before a recruiter sees them. Rezumo’s free ATS check shows how readable your CV is, gives it a score and lists what to fix.',
    sections: [
      {
        heading: 'What is an ATS?',
        paragraphs: [
          'Many companies use an applicant tracking system to receive, store and filter applications. It extracts the text of your CV and sorts it into fields such as experience, education and skills.',
          'Recruiters then search and filter those fields. If the system can’t read your CV, or your CV lacks the words from the job ad, it is harder to find.',
        ],
      },
      {
        heading: 'What the free check looks at',
        bullets: [
          'Whether your CV can be read as text, with clear sections and headings.',
          'Contact details, dates and job titles in a form the system can pick up.',
          'Weak or vague bullet points, with suggestions to make them concrete.',
          'Keywords from a job ad, when you add one.',
        ],
      },
      {
        heading: 'How to make your CV ATS-friendly',
        bullets: [
          'Use a single-column or simple tabular layout with standard headings.',
          'Keep text as real text: no CV content inside images or text boxes.',
          'Use the job ad’s terms for skills you have.',
          'Export to PDF from a template built for ATS, such as Rezumo’s templates.',
        ],
      },
    ],
    faqTitle: 'Questions about ATS checks',
    faq: [
      {
        question: 'What does ATS stand for?',
        answer: 'Applicant tracking system: software that collects job applications and reads CVs as text so recruiters can search and filter them.',
      },
      {
        question: 'Is the ATS check free?',
        answer: 'Yes. You can check your CV and get an AI CV score on the Free plan, without a credit card.',
        link: { label: 'See pricing', href: '/pricing' },
      },
      {
        question: 'Which file types can I check?',
        answer: 'You can upload your CV as PDF or Word, or paste the text.',
      },
      {
        question: 'Does it work for German CVs?',
        answer: 'Yes. The checker works with German and English CVs, including the tabular German Lebenslauf.',
      },
    ],
    cta: { title: 'See how an ATS reads your CV', label: 'Check my CV for free', target: 'check' },
  },

  'vs-chatgpt': {
    lang: 'en',
    pill: 'Comparison',
    title: 'Rezumo vs ChatGPT for your CV',
    answer:
      'ChatGPT is a general-purpose AI assistant that can write and rewrite CV text from your prompts. Rezumo is a tool built only for CVs: it checks your CV like an ATS, tailors it to a job ad and exports a formatted PDF, without prompts.',
    sections: [
      {
        heading: 'Side by side',
        table: {
          caption: 'Rezumo and ChatGPT compared for writing a CV',
          headers: ['', 'Rezumo', 'ChatGPT'],
          rows: [
            ['What it is', 'AI CV builder and checker', 'General-purpose AI assistant by OpenAI'],
            ['How you use it', 'Upload your CV and a job ad; no prompts needed', 'You write the prompts and paste in your CV'],
            ['ATS check and score', 'Built in', 'Not a built-in feature; you can ask for feedback'],
            ['Tailoring to a job ad', 'Suggested changes you accept or reject one by one', 'Rewrites text based on your prompt'],
            ['CV templates and PDF export', 'ATS-friendly templates, PDF download', 'No CV templates; you format the result yourself'],
            ['German Lebenslauf layout', 'Tabular Lebenslauf template', 'Depends on your prompt and formatting'],
            ['Other tasks', 'CV and job application only', 'Wide range of tasks beyond CVs'],
            ['Where data is stored', 'Saved CVs stored in the EU', 'See OpenAI’s privacy policy'],
          ],
        },
      },
      {
        heading: 'When ChatGPT is a good fit',
        paragraphs: [
          'If you want to brainstorm, draft a cover letter in a particular tone or explore ideas in a conversation, a general assistant is flexible and handles many kinds of tasks.',
        ],
      },
      {
        heading: 'When Rezumo is a good fit',
        paragraphs: [
          'If you want a CV that reads well for an ATS, fits a specific job ad and is ready to send as a PDF, Rezumo does those steps in one place and shows every change before it is applied.',
        ],
      },
    ],
    faqTitle: 'Questions about Rezumo and ChatGPT',
    faq: [
      {
        question: 'Can I use ChatGPT to write my CV?',
        answer:
          'Yes. ChatGPT can draft and rewrite CV text. You write the prompts, check the result and put it into a CV layout yourself.',
      },
      {
        question: 'What does Rezumo do that a chat assistant doesn’t?',
        answer:
          'It is built around the CV: an ATS check with a score, tailoring to a job ad with changes you accept or reject, ATS-friendly templates and PDF export.',
      },
      {
        question: 'Does Rezumo use AI?',
        answer: 'Yes. Rezumo uses AI for the CV score, the suggested fixes and tailoring. You review every change before it is applied.',
      },
    ],
    cta: { title: 'Try Rezumo on your own CV', label: 'Get started for free', target: 'check' },
  },

  'tailor-de': {
    lang: 'de',
    pill: 'Ratgeber',
    title: 'Lebenslauf an die Stellenanzeige anpassen',
    answer:
      'Um deinen Lebenslauf an eine Stellenanzeige anzupassen, übernimmst du die wichtigsten Begriffe und Schwerpunkte der Anzeige, ohne etwas zu erfinden. Rezumo macht das mit KI: Stellenanzeige einfügen, jede vorgeschlagene Änderung prüfen und den angepassten Lebenslauf als PDF herunterladen.',
    sections: [
      {
        heading: 'Warum sich das Anpassen lohnt',
        paragraphs: [
          'Personalverantwortliche und Bewerbermanagementsysteme (ATS) vergleichen deinen Lebenslauf mit der Stellenanzeige. Steht dort „Projektmanagement“ und bei dir nur „Projekte betreut“, fällt die Übereinstimmung leicht unter den Tisch.',
          'Ein angepasster Lebenslauf verwendet die Begriffe des Arbeitgebers für Fähigkeiten, die du wirklich hast, und stellt die passendste Erfahrung nach vorne.',
        ],
      },
      {
        heading: 'So funktioniert es in Rezumo',
        steps: [
          'Lade deinen Lebenslauf als PDF oder Word hoch oder füge den Text ein.',
          'Füge die Stellenanzeige ein. Rezumo zeigt einen Match-Score und die wichtigen Keywords.',
          'Die KI schlägt Änderungen vor: Sie formuliert um, ordnet neu und hebt hervor, was schon in deinem Lebenslauf steht.',
          'Du nimmst jede Änderung an oder lehnst sie ab. Fehlende Keywords werden getrennt angezeigt; füge sie nur hinzu, wenn sie stimmen.',
          'Lade ein ATS-freundliches PDF herunter. Dein ursprünglicher Lebenslauf bleibt unverändert, die angepasste Version wird als neuer Lebenslauf gespeichert.',
        ],
      },
      {
        heading: 'Was Anpassen nicht heißt',
        paragraphs: [
          'Anpassen heißt nicht, Erfahrung zu erfinden. Rezumo fügt keine Stationen, Abschlüsse oder Fähigkeiten von sich aus hinzu, und du entscheidest über jede Änderung.',
        ],
      },
    ],
    faqTitle: 'Fragen zum Anpassen',
    faq: [
      {
        question: 'Wie passe ich meinen Lebenslauf an eine Stellenanzeige an?',
        answer:
          'Lies die Anzeige auf die wichtigsten Anforderungen und Begriffe hin und greife sie in Profil, Berufserfahrung und Kenntnissen auf, wo sie zutreffen. Mit Rezumo fügst du die Anzeige ein und prüfst die vorgeschlagenen Änderungen.',
      },
      {
        question: 'Erfindet Rezumo Inhalte?',
        answer:
          'Nein. Rezumo formuliert nur um, ordnet neu und hebt hervor, was in deinem Lebenslauf steht. Fehlende Keywords siehst du getrennt und fügst sie nur hinzu, wenn sie auf dich zutreffen.',
      },
      {
        question: 'Wird mein ursprünglicher Lebenslauf verändert?',
        answer: 'Nein. Die angepasste Version wird als neuer Lebenslauf mit der Stellenanzeige gespeichert.',
      },
      {
        question: 'Ist das kostenlos?',
        answer: 'Du kannst kostenlos starten. Im Free-Tarif ist die Zahl der KI-Nutzungen pro Monat begrenzt, mit Pro unbegrenzt.',
        link: { label: 'Preise ansehen', href: '/pricing' },
      },
    ],
    cta: { title: 'Passe deinen Lebenslauf an deinen nächsten Job an', label: 'Lebenslauf anpassen', target: 'tailor' },
  },

  'ats-de': {
    lang: 'de',
    pill: 'ATS-Check',
    title: 'Kostenloser ATS-Check für deinen Lebenslauf',
    answer:
      'Ein ATS (Applicant Tracking System, Bewerbermanagementsystem) ist Software, mit der Unternehmen Bewerbungen sammeln und Lebensläufe als Text auslesen, bevor ein Mensch sie sieht. Der kostenlose ATS-Check von Rezumo zeigt, wie gut dein Lebenslauf lesbar ist, gibt dir einen Score und listet, was du verbessern kannst.',
    sections: [
      {
        heading: 'Was ist ein ATS?',
        paragraphs: [
          'Viele Unternehmen nutzen ein Bewerbermanagementsystem, um Bewerbungen zu empfangen, zu speichern und zu filtern. Es liest den Text deines Lebenslaufs aus und ordnet ihn Feldern wie Berufserfahrung, Ausbildung und Kenntnissen zu.',
          'Recruiter durchsuchen und filtern dann diese Felder. Kann das System deinen Lebenslauf nicht lesen oder fehlen die Begriffe aus der Anzeige, wirst du schwerer gefunden.',
        ],
      },
      {
        heading: 'Was der kostenlose Check prüft',
        bullets: [
          'Ob dein Lebenslauf als Text lesbar ist, mit klaren Abschnitten und Überschriften.',
          'Kontaktdaten, Zeiträume und Jobtitel in einer Form, die das System erkennt.',
          'Schwache oder vage Stichpunkte, mit Vorschlägen für konkretere Formulierungen.',
          'Keywords aus einer Stellenanzeige, wenn du eine einfügst.',
        ],
      },
      {
        heading: 'So wird dein Lebenslauf ATS-freundlich',
        bullets: [
          'Nutze ein einspaltiges oder einfaches tabellarisches Layout mit üblichen Überschriften.',
          'Inhalte als echten Text: nichts in Bildern oder Textfeldern.',
          'Verwende die Begriffe der Anzeige für Fähigkeiten, die du hast.',
          'Exportiere als PDF aus einer ATS-geeigneten Vorlage, zum Beispiel aus Rezumo.',
        ],
      },
    ],
    faqTitle: 'Fragen zum ATS-Check',
    faq: [
      {
        question: 'Was bedeutet ATS?',
        answer:
          'Applicant Tracking System, auf Deutsch Bewerbermanagementsystem: Software, die Bewerbungen sammelt und Lebensläufe als Text ausliest, damit Recruiter sie durchsuchen und filtern können.',
      },
      {
        question: 'Ist der ATS-Check kostenlos?',
        answer: 'Ja. Im Free-Tarif prüfst du deinen Lebenslauf und bekommst einen KI-Score, ohne Kreditkarte.',
        link: { label: 'Preise ansehen', href: '/pricing' },
      },
      {
        question: 'Welche Dateiformate kann ich prüfen?',
        answer: 'Du kannst deinen Lebenslauf als PDF oder Word hochladen oder den Text einfügen.',
      },
      {
        question: 'Funktioniert der Check mit deutschen Lebensläufen?',
        answer: 'Ja. Der Check funktioniert mit deutschen und englischen Lebensläufen, auch mit dem tabellarischen Lebenslauf.',
      },
    ],
    cta: { title: 'So liest ein ATS deinen Lebenslauf', label: 'Lebenslauf kostenlos prüfen', target: 'check' },
  },

  'werkstudent-de': {
    lang: 'de',
    pill: 'Ratgeber',
    title: 'Lebenslauf für Werkstudentenjobs',
    answer:
      'Ein Lebenslauf für eine Werkstudentenstelle stellt dein Studium, relevante Praxiserfahrung und Kenntnisse in den Vordergrund und zeigt, wie viele Stunden pro Woche du verfügbar bist. Halte ihn tabellarisch, auf ein bis zwei Seiten, und passe ihn an jede Stellenanzeige an.',
    sections: [
      {
        heading: 'Was in den Lebenslauf gehört',
        bullets: [
          'Persönliche Daten und Kontakt: Name, Telefonnummer, E-Mail, Wohnort.',
          'Studium: Studiengang, Hochschule, voraussichtlicher Abschluss und, wenn passend, Schwerpunkte.',
          'Praxiserfahrung: Praktika, frühere Werkstudenten- oder Nebenjobs, Projekte aus dem Studium.',
          'Kenntnisse: Software, Programmiersprachen, Sprachen mit Niveau.',
          'Verfügbarkeit: ab wann und wie viele Stunden pro Woche.',
        ],
      },
      {
        heading: 'Aufbau und Form',
        paragraphs: [
          'In Deutschland ist der tabellarische Lebenslauf üblich, meist in umgekehrt chronologischer Reihenfolge. Für Studierende reichen in der Regel ein bis zwei Seiten.',
          'Achte auf ein Layout, das Bewerbermanagementsysteme lesen können: klare Überschriften, echter Text und keine Inhalte in Bildern.',
        ],
      },
      {
        heading: 'An die Stelle anpassen',
        paragraphs: [
          'Lies die Stellenanzeige genau und greife ihre Begriffe für Fähigkeiten auf, die du wirklich hast. Wenig Berufserfahrung ist normal; Projekte, Abschlussarbeiten und ehrenamtliche Tätigkeiten zeigen ebenfalls, was du kannst.',
          'Mit Rezumo fügst du die Stellenanzeige ein, prüfst die vorgeschlagenen Änderungen und lädst den Lebenslauf als ATS-freundliches PDF herunter.',
        ],
      },
    ],
    faqTitle: 'Fragen zum Werkstudenten-Lebenslauf',
    faq: [
      {
        question: 'Wie lang sollte ein Lebenslauf für einen Werkstudentenjob sein?',
        answer: 'In der Regel ein bis zwei Seiten. Wichtiger als die Länge ist, dass die Inhalte zur Stelle passen.',
      },
      {
        question: 'Was schreibe ich, wenn ich noch keine Berufserfahrung habe?',
        answer:
          'Nenne Praktika, Nebenjobs, Projekte aus dem Studium, Abschlussarbeiten oder Ehrenamt und beschreibe kurz, was du dort gemacht und gelernt hast.',
      },
      {
        question: 'Sollte ich meine Verfügbarkeit angeben?',
        answer: 'Ja. Gib an, ab wann und wie viele Stunden pro Woche du arbeiten kannst, damit der Arbeitgeber das gleich sieht.',
      },
      {
        question: 'Gibt es bei Rezumo eine passende Vorlage?',
        answer: 'Ja. Rezumo hat Vorlagen im tabellarischen Lebenslauf-Layout, die für ATS geeignet sind und als PDF exportiert werden.',
        link: { label: 'Vorlagen ansehen', href: '/templates' },
      },
    ],
    cta: { title: 'Erstelle deinen Werkstudenten-Lebenslauf', label: 'Kostenlos starten', target: 'check' },
  },
};
