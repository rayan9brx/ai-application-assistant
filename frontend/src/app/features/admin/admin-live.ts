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
import { AdminApi, KeyCount, LivePlace, LiveSnapshot, countryName, flag } from './admin-api';

const REFRESH_MS = 10_000;
/** "Top countries today" comes from the stats query, which is heavier: refresh it every minute. */
const COUNTRIES_EVERY = 6;
const EMPTY: LiveSnapshot = { online: 0, places: [], visitors: [] };

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** "rgba(r, g, b, a)" from a resolved #rgb / #rrggbb token, for WebGL colours that fade. */
function withAlpha(color: string, alpha: number): string {
  const hex = color.replace('#', '');
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
  if (!/^[0-9a-f]{6}$/i.test(full)) return color;
  const n = parseInt(full, 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** 35s, 4m 12s, 1h 5m. */
export function duration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

/**
 * Live tab: visitors seen in the last 2 minutes (kept in server memory only), as glowing dots on
 * a 3D globe sized by visitor count, a table of who is on which page, and today's top countries.
 * Refreshes every 10s while the tab is open. globe.gl (and three.js) load only when this tab opens.
 */
@Component({
  selector: 'app-admin-live',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="live">
      <div class="main">
        <div class="card globe-card">
          <div #globe class="globe" role="img" [attr.aria-label]="globeLabel()"></div>
          @if (globeError()) { <p class="globe-note">{{ globeError() }}</p> }
        </div>

        <div class="below">
          <section class="card" aria-labelledby="live-visitors-title">
            <h2 id="live-visitors-title">Visitors right now</h2>
            @if (data().visitors.length) {
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr><th scope="col">City</th><th scope="col">Country</th><th scope="col">Current page</th><th scope="col" class="num">Time on site</th></tr>
                  </thead>
                  <tbody>
                    @for (v of data().visitors; track $index) {
                      <tr>
                        <td>{{ v.city ?? 'Unknown' }}</td>
                        <td><span aria-hidden="true">{{ flag(v.country) }}</span> {{ v.country ? countryName(v.country) : 'Unknown' }}</td>
                        <td><code>{{ v.path }}</code></td>
                        <td class="num">{{ duration(v.secondsOnSite) }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            } @else {
              <p class="empty">Nobody online right now.</p>
            }
          </section>

          <section class="card" aria-labelledby="live-countries-title">
            <h2 id="live-countries-title">Top countries today</h2>
            @if (countries().length) {
              <ol class="countries" role="list">
                @for (c of countries(); track c.key) {
                  <li>
                    <span><span aria-hidden="true">{{ flag(c.key) }}</span> {{ countryName(c.key) }}</span>
                    <strong>{{ c.count }}</strong>
                  </li>
                }
              </ol>
            } @else {
              <p class="empty">No visitors yet today.</p>
            }
          </section>
        </div>
      </div>

      <aside class="card side">
        <p class="online"><span class="dot" aria-hidden="true"></span><strong>{{ loaded() ? data().online : '…' }}</strong> online now</p>
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
        <p class="note">Approximate locations; refreshes every 10 seconds. Visitors drop off 2 minutes after their last ping.</p>
        <p class="attribution"><a href="https://db-ip.com" target="_blank" rel="noopener">IP geolocation by DB-IP</a></p>
      </aside>
    </div>
  `,
  styles: `
    :host { display: block; }
    .live { display: grid; grid-template-columns: minmax(0, 1fr) 280px; gap: var(--space-5); align-items: start; }
    .main { display: grid; gap: var(--space-5); min-width: 0; }
    .card { padding: 20px; border: 1px solid var(--border); border-radius: 18px; background: var(--surface); }
    .card h2 { margin: 0 0 var(--space-3); color: var(--text); font-size: 1rem; }
    .globe-card { position: relative; padding: 0; overflow: hidden; }
    .globe { width: 100%; height: 340px; }
    .globe-note { position: absolute; inset: auto 0 16px; color: var(--text-muted); font-size: var(--text-sm); text-align: center; }
    .below { display: grid; grid-template-columns: minmax(0, 1fr) 260px; gap: var(--space-5); align-items: start; }
    .table-wrap { max-height: 320px; overflow: auto; scrollbar-width: thin; }
    table { width: 100%; border-collapse: collapse; font-size: var(--text-sm); }
    th { position: sticky; top: 0; padding: 0 12px 8px 0; background: var(--surface); color: var(--text-muted); font-size: 12px; font-weight: 600; text-align: left; }
    td { padding: 8px 12px 8px 0; border-top: 1px solid var(--border); color: var(--text); vertical-align: top; }
    td code { color: var(--text-secondary); font-size: 12px; overflow-wrap: anywhere; }
    .num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
    th.num, td.num { padding-right: 0; }
    .countries { display: grid; gap: 2px; margin: 0; padding: 0; list-style: none; }
    .countries li { display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; border-top: 1px solid var(--border); font-size: var(--text-sm); }
    .countries li:first-child { border-top: 0; }
    .countries strong { color: var(--text); font-variant-numeric: tabular-nums; }
    .side { display: grid; gap: var(--space-3); position: sticky; top: 88px; }
    .online { display: flex; align-items: center; gap: 10px; margin: 0; color: var(--text-secondary); }
    .online strong { color: var(--text); font-size: 1.6rem; font-variant-numeric: tabular-nums; }
    .dot { width: 10px; height: 10px; border-radius: 50%; background: var(--success); box-shadow: 0 0 0 4px var(--success-bg); }
    .empty, .note { margin: 0; color: var(--text-muted); font-size: var(--text-sm); }
    .attribution { margin: 0; font-size: 12px; }
    .attribution a { color: var(--text-secondary); }
    .error { margin: 0; padding: 10px 12px; border-radius: var(--radius-sm); background: var(--danger-bg); color: var(--danger-text); font-size: var(--text-sm); }
    @media (max-width: 1200px) { .below { grid-template-columns: 1fr; } }
    @media (max-width: 960px) {
      .live { grid-template-columns: 1fr; }
      .side { position: static; order: -1; }
      .globe { height: 280px; }
    }
  `,
})
export class AdminLive {
  /** Whether the Live tab is showing; polling pauses while another tab is open. */
  readonly active = input(true);

  private readonly api = inject(AdminApi);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly globeEl = viewChild.required<ElementRef<HTMLDivElement>>('globe');
  readonly data = signal<LiveSnapshot>(EMPTY);
  readonly loaded = signal(false);
  readonly countries = signal<KeyCount[]>([]);
  readonly error = signal('');
  readonly globeError = signal('');
  readonly flag = flag;
  readonly countryName = countryName;
  readonly duration = duration;
  private globe: GlobeInstance | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private ticks = 0;
  private destroyed = false;

  constructor() {
    const destroyRef = inject(DestroyRef);
    let resize: ResizeObserver | null = null;
    afterNextRender(() => {
      void this.createGlobe();
      resize = new ResizeObserver(() => this.fit());
      resize.observe(this.globeEl().nativeElement);
    });
    effect(() => {
      if (this.active()) this.startPolling();
      else this.stopPolling();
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
    const places = this.data().places;
    if (!places.length) return 'Globe with no live visitors';
    return `Globe showing visitors in ${places.map((p) => p.city ?? p.country ?? 'unknown').join(', ')}`;
  }

  private startPolling(): void {
    if (this.timer) return;
    this.ticks = 0;
    this.tick();
    this.timer = setInterval(() => this.tick(), REFRESH_MS);
  }

  private stopPolling(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private tick(): void {
    void this.load();
    if (this.ticks++ % COUNTRIES_EVERY === 0) void this.loadCountries();
  }

  private async load(): Promise<void> {
    try {
      const snapshot = await this.api.live();
      this.data.set({ online: snapshot?.online ?? 0, places: snapshot?.places ?? [], visitors: snapshot?.visitors ?? [] });
      this.loaded.set(true);
      this.error.set('');
    } catch {
      // Keep the last good data; one failed poll isn't worth more than a short note.
      this.error.set('Live visitors couldn’t be refreshed. Retrying…');
      return;
    }
    this.showPlaces();
  }

  private async loadCountries(): Promise<void> {
    try {
      this.countries.set((await this.api.stats('today')).topCountries.slice(0, 8));
    } catch {
      // The list just keeps its last value.
    }
  }

  /** Globe errors (WebGL) must never be reported as a loading error. */
  private showPlaces(): void {
    if (!this.globe) return;
    try {
      const places = this.data().places;
      this.globe.pointsData(places).ringsData(places);
    } catch {
      this.globeError.set('The globe couldn’t be updated.');
    }
  }

  private async createGlobe(): Promise<void> {
    try {
      const { default: Globe } = await import('globe.gl');
      if (this.destroyed) return;
      // Colours come from the theme tokens, resolved to real values for WebGL.
      const css = getComputedStyle(this.host.nativeElement);
      const purple = css.getPropertyValue('--primary-600').trim();
      const haze = css.getPropertyValue('--primary-100').trim();
      const size = (p: object) => Math.sqrt((p as LivePlace).visitors);
      const globe = new Globe(this.globeEl().nativeElement, { animateIn: true })
        .globeImageUrl('/globe/earth-blue-marble.jpg')
        .backgroundColor('rgba(0,0,0,0)')
        .showAtmosphere(true)
        .atmosphereColor(haze)
        .atmosphereAltitude(0.22)
        // Dots: primary purple, flat on the surface, sized by visitors.
        .pointLat((p) => (p as LivePlace).latitude)
        .pointLng((p) => (p as LivePlace).longitude)
        .pointColor(() => purple)
        .pointAltitude(0.012)
        .pointRadius((p) => 0.45 + size(p) * 0.35)
        .pointLabel((p) => {
          const place = p as LivePlace;
          const name = [place.city, place.country ? countryName(place.country) : null].filter(Boolean).join(', ');
          return escapeHtml(`${name || 'Unknown'}: ${place.visitors} online`);
        })
        // Soft glow: a fading purple ring pulsing out of each dot.
        .ringLat((p) => (p as LivePlace).latitude)
        .ringLng((p) => (p as LivePlace).longitude)
        .ringColor(() => (t: number) => withAlpha(purple, 0.55 * (1 - t)))
        .ringMaxRadius((p) => 2.2 + size(p) * 1.4)
        .ringPropagationSpeed(1.6)
        .ringRepeatPeriod(1400);
      // Brighter lighting than the default, so the day side and country borders read clearly.
      globe.lights().forEach((light) => {
        if ('intensity' in light) (light as { intensity: number }).intensity *= 1.6;
      });
      globe.controls().autoRotate = true;
      globe.controls().autoRotateSpeed = 0.4;
      globe.pointOfView({ lat: 35, lng: 10, altitude: 2.1 });
      this.globe = globe;
      this.fit();
      this.showPlaces();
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
