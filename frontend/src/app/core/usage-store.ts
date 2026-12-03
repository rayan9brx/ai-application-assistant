import { Injectable, computed, inject, signal } from '@angular/core';
import { CvApi, Profile, Usage } from './cv-api';
import { PLAN_LIMITS } from './plan-limits';

export interface UsageMeter {
  label: string;
  used: number;
  /** null: unlimited. */
  limit: number | null;
  /** 0–100, for the progress bar. */
  percent: number;
}

/** The sidebar's usage card: the plan from /api/me and the counts from /api/me/usage. */
@Injectable({ providedIn: 'root' })
export class UsageStore {
  private readonly api = inject(CvApi);
  readonly plan = signal<Profile['plan'] | null>(null);
  /** Admins have no limits. */
  readonly role = signal<Profile['role'] | null>(null);
  /** AI uses left this month; null while loading or when unlimited (paid plans, admins). */
  readonly aiUsesLeft = computed<number | null>(() => {
    const usage = this.usage();
    const plan = this.plan();
    const limit = plan ? (PLAN_LIMITS[plan] ?? PLAN_LIMITS.free).aiUsesPerMonth : null;
    if (!usage || this.role() === 'admin' || limit === null) return null;
    return Math.max(0, limit - usage.aiUsesThisMonth);
  });
  readonly usage = signal<Usage | null>(null);
  private pending: Promise<void> | null = null;
  /** Set when a CV changes while a refresh is running, so the newer count is fetched too. */
  private stale = false;

  constructor() {
    // Creating, duplicating or deleting a CV updates the CV count right away.
    this.api.cvsChanged.subscribe(() => {
      if (!this.usage()) return;
      if (this.pending) this.stale = true;
      else void this.refresh();
    });
  }

  readonly meters = computed<UsageMeter[]>(() => {
    const usage = this.usage();
    const plan = this.plan();
    if (!usage || !plan) return [];
    const limits = PLAN_LIMITS[plan] ?? PLAN_LIMITS.free;
    const meter = (label: string, used: number, limit: number | null): UsageMeter => ({
      label,
      used,
      limit,
      percent: limit ? Math.min(100, (used / limit) * 100) : 0,
    });
    return [
      meter('shell.meters.cvs', usage.cvs, limits.cvs),
      meter('shell.meters.aiUses', usage.aiUsesThisMonth, limits.aiUsesPerMonth),
    ];
  });

  /** Reloads both; overlapping calls share one request. Failures keep the last numbers. */
  refresh(): Promise<void> {
    this.pending ??= Promise.all([this.api.me(), this.api.usage()])
      .then(([profile, usage]) => {
        this.plan.set(profile.plan);
        this.role.set(profile.role);
        this.usage.set(usage);
      })
      .catch(() => undefined)
      .finally(() => {
        this.pending = null;
        if (this.stale) {
          this.stale = false;
          void this.refresh();
        }
      });
    return this.pending;
  }

  reset(): void {
    this.plan.set(null);
    this.role.set(null);
    this.usage.set(null);
  }
}
