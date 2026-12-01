import { Component, input } from '@angular/core';

export interface CvBullet {
  text: string;
  /** Highlighted as a weak or problematic line. */
  flagged?: boolean;
  /** Short reason shown in the page margin next to a flagged line. */
  note?: string;
}

export interface CvRole {
  title: string;
  org: string;
  dates: string;
  bullets: readonly CvBullet[];
}

export interface CvData {
  name: string;
  title: string;
  contact: string;
  summary: string;
  roles: readonly CvRole[];
  education: { degree: string; school: string; dates: string };
  skills: string;
  skillsFlagged?: boolean;
}

/** Renders a CV as a white paper sheet. Place it on an `<article>` and label it. */
@Component({
  selector: 'article[app-cv-preview]',
  // A CV page stays a white sheet, also inside dark sections.
  host: { class: 'theme-light' },
  templateUrl: './cv-preview.html',
  styleUrl: './cv-preview.scss',
})
export class CvPreview {
  readonly cv = input.required<CvData>();
  readonly caption = input('');
}
