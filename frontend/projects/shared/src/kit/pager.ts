import { ChangeDetectionStrategy, Component, ElementRef, inject, input } from '@angular/core';
import { Icon } from './icon';
import { PAGE_SIZES, type OffsetPaging } from './paging';

/**
 * <app-pager [paging]="paging" />: under a paged table, in `.kit-table-foot`. The range ("26–50 of
 * 112"), the page size, previous, "Page 2 of 5", next. Every control keeps its place while paging, so
 * the next-button does not move under the pointer. Taken from the idp's pager, with a total to show
 * (the idp pages by cursor and has none).
 *
 * ‹ Page n of m › is one unit that never wraps apart; on a narrow screen the range and it share the
 * first line and the page size takes its own. An empty list (total 0) has nothing to page: the pager
 * hides but keeps its space, so the foot band does not change height when rows arrive. Paging with the
 * card's top scrolled away brings the card's top back into view — the new page starts at its first row,
 * not wherever the pointer was at the bottom of the old one.
 */
@Component({
  selector: 'app-pager',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'navigation', 'aria-label': 'Pages', '[class.empty]': 'p().total() === 0', '[attr.aria-hidden]': 'p().total() === 0 || null' },
  template: `
    <span class="range">{{ p().range() }}</span>
    <select class="size" aria-label="Rows per page" (change)="resize($event)">
      @for (n of sizes; track n) { <option [value]="n" [selected]="n === p().size()">{{ n }} / page</option> }
    </select>
    <span class="nav">
      <button type="button" class="icon-btn" aria-label="Previous page" [disabled]="!p().hasPrev() || p().loading()" (click)="go(-1)">
        <app-icon name="chevron-left" />
      </button>
      <span class="where" aria-current="page">Page {{ p().page() }} of {{ p().pages() }}</span>
      <button type="button" class="icon-btn" aria-label="Next page" [disabled]="!p().hasNext() || p().loading()" (click)="go(1)">
        <app-icon name="chevron-right" />
      </button>
    </span>
  `,
  styles: `
    :host { display: inline-flex; flex-wrap: wrap; align-items: center; gap: var(--space-1) var(--space-2); margin-left: auto; font-variant-numeric: tabular-nums; }
    :host(.empty) { visibility: hidden; }
    .range { margin-right: var(--space-2); }
    .size { width: auto; height: 2rem; font-size: var(--font-size-s); margin-right: var(--space-2); }
    .nav { display: inline-flex; flex: none; align-items: center; gap: var(--space-2); white-space: nowrap; }
    .where { min-width: 7.5em; text-align: center; color: var(--color-text); }
    @media (max-width: 37.5rem) {
      :host { display: grid; grid-template-columns: minmax(0, 1fr) auto; width: 100%; margin-left: 0; }
      .range { grid-row: 1; grid-column: 1; }
      .nav { grid-row: 1; grid-column: 2; }
      .size { grid-row: 2; grid-column: 1 / -1; justify-self: end; margin-right: 0; }
    }
  `,
})
export class Pager {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly paging = input.required<OffsetPaging<unknown>>();
  protected readonly p = this.paging;
  protected readonly sizes = PAGE_SIZES;

  protected resize(e: Event): void {
    void this.paging().resize(Number((e.target as HTMLSelectElement).value));
  }

  protected go(step: -1 | 1): void {
    this.reveal();
    void (step < 0 ? this.paging().prev() : this.paging().forward());
  }

  /** Brings the list's card (or the pager's parent) back into view when its top is above the screen. */
  private reveal(): void {
    const el = this.host.nativeElement;
    const top = el.closest<HTMLElement>('.kit-card') ?? el.parentElement;
    if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView?.({ block: 'start' });
  }
}
