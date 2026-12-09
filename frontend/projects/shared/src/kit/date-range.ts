import { ChangeDetectionStrategy, Component, model, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

/**
 * <app-date-range [(from)]="from" [(to)]="to" (changed)="reload()" />: two native date inputs, From and
 * To (replaces nz-range-picker). Values are local calendar dates as 'yyyy-mm-dd' — what a date input
 * holds, and what the list endpoints take — or '' when cleared. The labels are spelled out here, so no
 * locale can put another language in them. `changed` fires once per edit of either end.
 */
@Component({
  selector: 'app-date-range',
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label>From <input type="date" name="from" [ngModel]="from()" (ngModelChange)="from.set($event)" (change)="changed.emit()" [max]="to() || null" /></label>
    <label>To <input type="date" name="to" [ngModel]="to()" (ngModelChange)="to.set($event)" (change)="changed.emit()" [min]="from() || null" /></label>
  `,
  styles: `
    :host { display: inline-flex; flex-wrap: wrap; align-items: center; gap: var(--space-2) var(--space-3); }
    label { display: inline-flex; align-items: center; gap: var(--space-2); margin: 0; font-size: var(--font-size-s); color: var(--color-text-muted); white-space: nowrap; }
    input { width: auto; }
  `,
})
export class DateRange {
  readonly from = model('');
  readonly to = model('');
  readonly changed = output<void>();
}
