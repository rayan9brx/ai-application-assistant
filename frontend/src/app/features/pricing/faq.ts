import { Component, OnInit, inject, input, signal } from '@angular/core';
import { Seo } from '../../core/seo';
import { FaqItem } from './pricing-config';

let nextId = 0;

/** Accordion of questions; each can be opened independently. */
@Component({
  selector: 'app-faq',
  templateUrl: './faq.html',
  styleUrl: './faq.scss',
})
export class Faq implements OnInit {
  private readonly seo = inject(Seo);
  readonly items = input.required<readonly FaqItem[]>();
  readonly open = signal<ReadonlySet<number>>(new Set());
  readonly idPrefix = `faq-${nextId++}`;

  /** Every FAQ block also becomes FAQPage structured data for its page. */
  ngOnInit(): void {
    this.seo.addFaq(this.items());
  }

  toggle(index: number): void {
    this.open.update((current) => {
      const next = new Set(current);
      if (!next.delete(index)) next.add(index);
      return next;
    });
  }
}
