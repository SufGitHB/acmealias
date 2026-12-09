import { ChangeDetectionStrategy, Component, inject, input, OnChanges, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, HelpHintComponent, Tooltip, apiErrorMessage } from '@acme/shared';
import { DateRange } from '@acme/shared';
import { Outcome, UsageBucket, UsageResponse } from './reporting.models';
/**
 * Attempts over time for one project, by outcome.
 *
 * The chart is stacked bars drawn in CSS. No charting library was added: the project has none,
 * nothing in this build is fetched from a CDN, and a stacked bar over a few dozen buckets is a
 * flex row with percentage heights. Each bar carries an aria-label naming its period and its
 * counts, so the series is readable without being seen.
 *
 * Two measures, one chart, never mixed — the help hint says how they differ (it used to be a line
 * under the heading, prose on every visit for a distinction read once). Switching the selector
 * redraws the same buckets with the other number; it does not refetch, because the response
 * carries both.
 */
@Component({
  selector: 'app-project-usage-panel',
  imports: [DatePipe, FormsModule, HelpHintComponent, Tooltip, DateRange],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="kit-card flush">
      <header class="kit-section-head">
        <div>
          <h2>
            Attempts over time
            <app-help-hint
              heading="Attempts over time"
              [paragraphs]="[
                'Every challenge this project asked us to answer, over time. A healthy project is quiet and periodic: a small cluster per certificate, roughly every sixty days.',
                'Read the shape: a flat line where you expected a renewal means your client never asked us; a dense run means something is retrying.',
                'Issuance: overlapping publications at one name count once (example.com + *.example.com is one). Challenge: every published TXT value (those two are two).',
                'Not a count of certificates: those are finalized between your ACME client and the CA.',
                'Recording starts with the first published challenge; earlier history cannot be rebuilt.'
              ]"
            />
          </h2>
        </div>
      </header>

      <!-- The controls only once there is something to draw: a range and a measure over nothing
           are choices that change nothing (review round 5). -->
      @if (usage()?.recorded) {
        <div class="kit-toolbar">
          <app-date-range [(from)]="from" [(to)]="to" (changed)="load()" />
          <div class="kit-seg" role="radiogroup" aria-label="Count">
            <label><input type="radio" name="measure" value="issuance" [(ngModel)]="measure" /> Issuance</label>
            <label><input type="radio" name="measure" value="challenge" [(ngModel)]="measure" /> Challenge</label>
          </div>
          <div class="kit-seg" role="radiogroup" aria-label="Bucket">
            <label><input type="radio" name="bucket" value="day" [(ngModel)]="bucket" (ngModelChange)="load()" /> Daily</label>
            <label><input type="radio" name="bucket" value="month" [(ngModel)]="bucket" (ngModelChange)="load()" /> Monthly</label>
          </div>
        </div>
      }

      @if (error(); as msg) {
        <p class="kit-msg bad">{{ msg }}</p>
      }

      @if (!error() && !usage()) {
        <p class="kit-empty">Loading…</p>
      }

      <!-- A separate block rather than an @else if: Angular allows the "as" alias only on a
           primary @if. -->
      @if (!error() && usage(); as u) {
        @if (!u.recorded) {
          <!-- Not a zero, and deliberately not drawn as one: nothing has been recorded for this
               project, and history cannot be backfilled (the help hint says so). One muted line,
               like the interactions panel's empty state above. -->
          <p class="kit-empty">No attempts yet.</p>
        } @else {
          <div class="body">
            <div class="chart" role="group" [attr.aria-label]="'Attempts per ' + bucket + ', by outcome'">
              @for (b of u.buckets; track b.start) {
                <div class="col">
                  <div class="bar" role="img" [attr.aria-label]="barLabel(b)" [appTooltip]="barLabel(b)" [style.height.%]="heightPercent(b)">
                    @for (o of outcomes; track o) {
                      @if (count(b, o); as n) {
                        <span class="seg" [class]="'o-' + o" [style.flex]="n"></span>
                      }
                    }
                  </div>
                  <div class="tick">{{ b.start | date: tickFormat() }}</div>
                </div>
              }
            </div>

            <ul class="legend">
              @for (o of outcomes; track o) {
                <li><span class="swatch" [class]="'o-' + o"></span>{{ o }} <b>{{ totalFor(o) }}</b></li>
              }
            </ul>

            <p class="kit-hint total">{{ total() }} {{ measure }} attempts</p>
          </div>
        }
      }
    </section>
  `,
  styles: `
    h2 { display: flex; align-items: center; }
    .body { padding: var(--space-4) var(--section-padding); }
    .body > :last-child { margin-bottom: 0; }
    .kit-msg { margin: var(--space-3) var(--space-4); }
    .kit-empty { margin: 0; }
    .chart { display: flex; align-items: flex-end; gap: 2px; height: 10rem; overflow-x: auto; }
    .col { display: flex; flex: 1 0 1.25rem; flex-direction: column; justify-content: flex-end; height: 100%; min-width: 1.25rem; }
    .bar { display: flex; flex-direction: column-reverse; min-height: 2px; background: var(--color-surface-sunken); border-radius: 2px 2px 0 0; overflow: hidden; }
    .seg { display: block; min-height: 2px; }
    .tick { overflow: hidden; font-size: var(--font-size-xs); line-height: 1.4; text-align: center; white-space: nowrap; color: var(--color-text-muted); }
    .legend { display: flex; flex-wrap: wrap; gap: var(--space-1) var(--space-4); margin: var(--space-3) 0 var(--space-1); padding: 0; font-size: var(--font-size-s); list-style: none; }
    .legend li { display: flex; align-items: center; gap: var(--space-2); }
    .legend b { font-weight: 600; font-variant-numeric: tabular-nums; }
    .swatch { display: inline-block; width: 0.75rem; height: 0.75rem; border-radius: 2px; }
    .total { margin: var(--space-2) 0 0; }
    /* The same tones the interactions panel gives these outcomes, so one vocabulary reads the same
       on both screens. */
    .o-validated { background: var(--tone-ok); }
    .o-live { background: var(--tone-info); }
    .o-pending { background: var(--tone-warn); }
    .o-unqueried { background: var(--tone-bad); }
    .o-abandoned { background: var(--tone-neutral); }
  `,
})
export class ProjectUsagePanelComponent implements OnChanges {
  private readonly api = inject(ApiService);

  readonly projectId = input.required<string>();

  readonly outcomes: Outcome[] = ['validated', 'live', 'pending', 'unqueried', 'abandoned'];

  readonly usage = signal<UsageResponse | null>(null);
  readonly error = signal<string | null>(null);

  measure: 'issuance' | 'challenge' = 'issuance';
  bucket: 'day' | 'month' = 'day';
  /** Last 30 days: long enough to show a renewal pattern, short enough to read. */
  from = isoDate(new Date(Date.now() - 29 * 86_400_000));
  to = isoDate(new Date());

  ngOnChanges(): void {
    this.load();
  }

  count(b: UsageBucket, o: Outcome): number {
    const counts = this.measure === 'issuance' ? b.issuanceAttempts : b.challengeAttempts;
    return counts[o] ?? 0;
  }

  bucketTotal(b: UsageBucket): number {
    return this.measure === 'issuance' ? b.issuanceAttemptsTotal : b.challengeAttemptsTotal;
  }

  /**
   * A method rather than a `computed`: the scale depends on `measure`, which is a
   * template-driven field and not a signal, so a cached value would keep the previous
   * measure's scale after the selector changes.
   */
  private max(): number {
    return Math.max(1, ...(this.usage()?.buckets ?? []).map((b) => this.bucketTotal(b)));
  }

  heightPercent(b: UsageBucket): number {
    return (this.bucketTotal(b) / this.max()) * 100;
  }

  tickFormat(): string {
    return this.bucket === 'month' ? 'MMM yyyy' : 'd MMM';
  }

  barLabel(b: UsageBucket): string {
    const parts = this.outcomes.filter((o) => this.count(b, o) > 0).map((o) => `${this.count(b, o)} ${o}`);
    const noun = this.measure === 'issuance' ? 'issuance attempts' : 'challenge attempts';
    const when = new Date(b.start).toDateString();
    return parts.length ? `${when}: ${this.bucketTotal(b)} ${noun} — ${parts.join(', ')}` : `${when}: none`;
  }

  totalFor(o: Outcome): number {
    return (this.usage()?.buckets ?? []).reduce((sum, b) => sum + this.count(b, o), 0);
  }

  total(): number {
    return (this.usage()?.buckets ?? []).reduce((sum, b) => sum + this.bucketTotal(b), 0);
  }

  load(): void {
    // A date input can be cleared; the old picker could not. Half a range asks nothing.
    if (!this.from || !this.to) return;
    this.error.set(null);
    this.api
      .get<UsageResponse>(`/projects/${this.projectId()}/usage`, {
        from: this.from,
        to: this.to,
        bucket: this.bucket,
      })
      .subscribe({
        next: (u) => this.usage.set(u),
        error: (err) => this.error.set(apiErrorMessage(err)),
      });
  }
}

/**
 * The local calendar date, not `toISOString()` — which converts to UTC and would ask for the
 * previous day for anyone east of Greenwich after their local midnight.
 */
export function isoDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
