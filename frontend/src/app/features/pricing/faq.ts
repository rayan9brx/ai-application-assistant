import { Component, OnInit, inject, input, signal } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { LocalizePath } from '../../core/i18n';
import { Seo } from '../../core/seo';
import { FaqItem } from './pricing-config';

let nextId = 0;

/** Accordion of questions; each can be opened independently. */
@Component({
  selector: 'app-faq',
  imports: [LocalizePath, TranslocoPipe],
  templateUrl: './faq.html',
  styleUrl: './faq.scss',
})
export class Faq implements OnInit {
  private readonly seo = inject(Seo);
  private readonly transloco = inject(TranslocoService);
  readonly items = input.required<readonly FaqItem[]>();
  /** False when the items are already text in the page's language (the guide pages). */
  readonly translate = input(true);
  readonly open = signal<ReadonlySet<number>>(new Set());
  readonly idPrefix = `faq-${nextId++}`;

  /** Every FAQ block also becomes FAQPage structured data for its page. */
  ngOnInit(): void {
    const t = (text: string) => (this.translate() ? this.transloco.translate(text) : text);
    this.seo.addFaq(this.items().map((item) => ({ question: t(item.question), answer: t(item.answer) })));
  }

  toggle(index: number): void {
    this.open.update((current) => {
      const next = new Set(current);
      if (!next.delete(index)) next.add(index);
      return next;
    });
  }
}
