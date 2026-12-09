import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Sparkline } from '../../kit/sparkline';
import { Tooltip } from '../../kit/tooltip';

/*
 * Narrow screens (staff-activity, "Narrow screens"): a staff table stacked below 37.5rem would be a
 * grid of label/value lines, five or six per row — a staff log of 25 entries 4,500 px tall. Instead
 * every staff list's row becomes a compact card of two or three lines, and the pattern is one:
 *
 *     <td>                                    the row's first cell holds both layouts
 *       …the wide cell's own content, each element .wide-only…
 *       <div class="m-only stack-card">
 *         <span class="line">name, pills <span class="end">a state pill</span></span>
 *         <span class="sub">where it lives</span>
 *         <span class="sub">{{ dots(count(3, 'account'), …) }}</span>
 *       </div>
 *     </td>
 *     <td class="wide-only">…</td>            every other cell
 *
 * The classes are global (lib/staff/_staff-cards.scss, loaded by the staff console's styles), so each
 * screen writes its lines and none restyles them. Each layout shows only its own, so a screen reader
 * meets only the visible one. The words below make the lines.
 */

/** "12 domains", "1 domain". */
export function count(n: number, one: string, many = one + 's'): string {
  return `${n.toLocaleString()} ${n === 1 ? one : many}`;
}

/** The parts that are there, joined by " · ". */
export function dots(...parts: (string | null | undefined | false)[]): string {
  return parts.filter(Boolean).join(' · ');
}

/** "+3" / "−2" against the previous period, or "" when there is nothing to compare. */
export function trendOf(n: number, previous: number | null | undefined): string {
  const delta = n - (previous ?? 0);
  if (delta === 0 || (n === 0 && !previous)) return '';
  return delta > 0 ? `+${delta}` : `−${-delta}`;
}

/**
 * <app-staff-use-cell [daily]="d.use.daily" [n]="d.use.challenges" [previous]="d.use.previous"
 * [days]="30" unit="challenges">second line</app-staff-use-cell>: the "how often" cell every staff list
 * has — a bar per day of the period, the count, the change against the period before — with a second
 * line the list fills (queries, a warn pill). Zero is not data: a row with none in the period shows a
 * muted "—", so the rows that were used are the only ones with figures. Fixed size, so the column
 * never moves with the data.
 */
@Component({
  selector: 'app-staff-use-cell',
  imports: [Sparkline, Tooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cell' },
  template: `
    @if (n()) {
      <span class="line" [appTooltip]="hint()" [appTooltipTruncated]="false">
        <app-sparkline [values]="daily()" [label]="hint()" />
        <span class="count">{{ n() }}</span>
        <span class="kit-hint delta">{{ delta() }}</span>
      </span>
    } @else {
      <span class="line kit-hint" [appTooltip]="'No ' + unit() + ' in ' + days() + ' days'" [appTooltipTruncated]="false">—</span>
    }
    <span class="sub"><ng-content /></span>
  `,
  styles: `
    :host { display: block; }
    .line { display: flex; align-items: center; justify-content: flex-end; gap: var(--space-2); line-height: 1.5rem; }
    .count { font-weight: 500; min-width: 2.5ch; text-align: right; }
    .delta { min-width: 3ch; text-align: left; font-size: var(--font-size-xs); }
    .sub { display: flex; justify-content: flex-end; align-items: center; gap: var(--space-2); line-height: 1.25rem; min-height: 1.25rem; }
  `,
})
export class StaffUseCell {
  readonly daily = input.required<readonly number[]>();
  readonly n = input.required<number>();
  readonly previous = input<number>(0);
  readonly days = input.required<number>();
  /** The plural noun of what is counted: "challenges", "changes". */
  readonly unit = input('challenges');

  protected readonly delta = computed(() => trendOf(this.n(), this.previous()));
  /** The tooltip and what a screen reader hears for the cell. */
  protected readonly hint = computed(() => {
    const busiest = Math.max(0, ...(this.daily() ?? []));
    return `${this.n()} ${this.unit()} in ${this.days()} days, at most ${busiest} a day · ${this.previous() ?? 0} the ${this.days()} days before`;
  });
}
