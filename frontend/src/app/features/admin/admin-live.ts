import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import type { GlobeInstance } from 'globe.gl';
import { AdminApi, LivePlace, LiveSnapshot, countryName, flag } from './admin-api';

const REFRESH_MS = 10_000;

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/**
 * Live tab: visitors seen in the last 2 minutes (kept in server memory only), as dots on a 3D
 * globe sized by visitor count, plus the list of city, country and current page. Refreshes every
 * 10s while the tab is open. globe.gl (and three.js) load only when this tab is first opened.
 */
@Component({
  selector: 'app-admin-live',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="live">
      <div class="globe-wrap">
        <div #globe class="globe" role="img" [attr.aria-label]="globeLabel()"></div>
        @if (globeError()) { <p class="globe-note">{{ globeError() }}</p> }
      </div>
      <aside class="side">
        <p class="online"><span class="dot" aria-hidden="true"></span><strong>{{ data()?.online ?? '…' }}</strong> online now</p>
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
        @if (data(); as d) {
          @if (d.visitors.length) {
            <ul class="list" role="list">
              @for (v of d.visitors; track $index) {
                <li>
                  <span class="place">
                    <span aria-hidden="true">{{ flag(v.country) }}</span>
                    {{ v.city ?? 'Unknown city' }}, {{ v.country ? countryName(v.country) : 'Unknown country' }}
                  </span>
                  <code class="path">{{ v.path }}</code>
                </li>
              }
            </ul>
          } @else {
            <p class="empty">Nobody online right now.</p>
          }
        }
        <p class="note">Approximate locations; refreshes every 10 seconds. Visitors drop off 2 minutes after their last ping.</p>
        <p class="attribution"><a href="https://db-ip.com" target="_blank" rel="noopener">IP geolocation by DB-IP</a></p>
      </aside>
    </div>
  `,
  styles: `
    :host { display: block; }
    .live { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: var(--space-5); align-items: start; }
    .globe-wrap { position: relative; min-height: 420px; border: 1px solid var(--border); border-radius: 18px; background: var(--surface); overflow: hidden; }
    .globe { width: 100%; height: 520px; }
    .globe-note { position: absolute; inset: auto 0 16px; color: var(--text-muted); font-size: var(--text-sm); text-align: center; }
    .side { display: grid; gap: var(--space-3); padding: 20px; border: 1px solid var(--border); border-radius: 18px; background: var(--surface); }
    .online { display: flex; align-items: center; gap: 10px; margin: 0; color: var(--text-secondary); }
    .online strong { color: var(--text); font-size: 1.6rem; font-variant-numeric: tabular-nums; }
    .dot { width: 10px; height: 10px; border-radius: 50%; background: var(--success); box-shadow: 0 0 0 4px var(--success-bg); }
    .list { display: grid; gap: 2px; max-height: 360px; margin: 0; padding: 0; overflow-y: auto; list-style: none; }
    .list li { display: grid; gap: 2px; padding: 8px 0; border-bottom: 1px solid var(--border); font-size: var(--text-sm); }
    .list li:last-child { border-bottom: 0; }
    .place { color: var(--text); }
    .path { color: var(--text-muted); font-size: 12px; overflow-wrap: anywhere; }
    .empty, .note { margin: 0; color: var(--text-muted); font-size: var(--text-sm); }
    .attribution { margin: 0; font-size: 12px; }
    .attribution a { color: var(--text-secondary); }
    .error { margin: 0; padding: 10px 12px; border-radius: var(--radius-sm); background: var(--danger-bg); color: var(--danger-text); font-size: var(--text-sm); }
    @media (max-width: 960px) {
      .live { grid-template-columns: 1fr; }
      .globe { height: 360px; }
      .globe-wrap { min-height: 360px; }
    }
  `,
})
export class AdminLive {
  /** Whether the Live tab is showing; polling pauses while another tab is open. */
  readonly active = input(true);

  private readonly api = inject(AdminApi);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly globeEl = viewChild.required<ElementRef<HTMLDivElement>>('globe');
  readonly data = signal<LiveSnapshot | null>(null);
  readonly error = signal('');
  readonly globeError = signal('');
  readonly flag = flag;
  readonly countryName = countryName;
  private globe: GlobeInstance | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private destroyed = false;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => void this.createGlobe());
    effect(() => {
      if (this.active()) this.startPolling();
      else this.stopPolling();
    });
    let resize: ResizeObserver | null = null;
    afterNextRender(() => {
      resize = new ResizeObserver(() => this.fit());
      resize.observe(this.globeEl().nativeElement);
    });
    destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.stopPolling();
      resize?.disconnect();
      if (this.globe) {
        this.globe.pauseAnimation();
        this.globe.renderer().dispose();
      }
    });
  }

  globeLabel(): string {
    const places = this.data()?.places ?? [];
    if (!places.length) return 'Globe with no live visitors';
    return `Globe showing visitors in ${places.map((p) => p.city ?? p.country ?? 'unknown').join(', ')}`;
  }

  private startPolling(): void {
    if (this.timer) return;
    void this.load();
    this.timer = setInterval(() => void this.load(), REFRESH_MS);
  }

  private stopPolling(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private async load(): Promise<void> {
    try {
      const snapshot = await this.api.live();
      this.data.set(snapshot);
      this.error.set('');
      this.globe?.pointsData(snapshot.places);
    } catch {
      this.error.set('Live visitors couldn’t be loaded.');
    }
  }

  private async createGlobe(): Promise<void> {
    try {
      const { default: Globe } = await import('globe.gl');
      if (this.destroyed) return;
      // Colours come from the theme tokens, resolved to real values for WebGL.
      const css = getComputedStyle(this.host.nativeElement);
      const accent = css.getPropertyValue('--accent').trim();
      const success = css.getPropertyValue('--success').trim();
      const globe = new Globe(this.globeEl().nativeElement, { animateIn: true })
        .globeImageUrl('/globe/earth-dark.jpg')
        .backgroundColor('rgba(0,0,0,0)')
        .atmosphereColor(accent)
        .atmosphereAltitude(0.18)
        .pointLat((p) => (p as LivePlace).latitude)
        .pointLng((p) => (p as LivePlace).longitude)
        .pointColor(() => success)
        .pointAltitude((p) => 0.02 + Math.min((p as LivePlace).visitors, 50) * 0.01)
        .pointRadius((p) => 0.35 + Math.sqrt((p as LivePlace).visitors) * 0.35)
        .pointLabel((p) => {
          const place = p as LivePlace;
          const name = [place.city, place.country ? countryName(place.country) : null].filter(Boolean).join(', ');
          return escapeHtml(`${name || 'Unknown'}: ${place.visitors} online`);
        })
        .pointsData(this.data()?.places ?? []);
      globe.controls().autoRotate = true;
      globe.controls().autoRotateSpeed = 0.4;
      globe.pointOfView({ lat: 30, lng: 10, altitude: 2.2 });
      this.globe = globe;
      this.fit();
    } catch {
      this.globeError.set('The globe couldn’t be shown in this browser (it needs WebGL).');
    }
  }

  private fit(): void {
    const el = this.globeEl().nativeElement;
    if (!this.globe || !el.clientWidth) return;
    this.globe.width(el.clientWidth).height(el.clientHeight);
  }
}
