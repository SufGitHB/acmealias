import { ChangeDetectionStrategy, Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { tap } from 'rxjs';
import {
  API_ROOT, Icon, OffsetPaging, PageHeaderComponent, Pager, type SortChoice, SortButton, SortState, type StaffPeriod, StaffPeriodSeg,
  type StaffUser, StaffSortSelect, StaffUseCell, Tooltip, ago, apiErrorMessage, bindListToUrl, count, countOf, dots, exactTime, listFields,
  staffListWithHeaders, unfilteredCount,
} from '@acme/shared';

/**
 * Every person the service knows (staff-activity D11): how many accounts they are in and own, the
 * domains they added that still exist, how much they changed in the period — a bar per day, the
 * count, the change, as the Domains list's challenges — and when they were last active, signing in or
 * changing something (both times in its tooltip). A time never recorded reads "—", not a date.
 * Stacked, a row is a three-line card.
 */
@Component({
  selector: 'app-staff-people',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, Icon, PageHeaderComponent, Pager, SortButton, StaffPeriodSeg, StaffSortSelect, StaffUseCell, Tooltip],
  template: `
    <app-page-header title="People" [subtitle]="subtitle()" />
    <section class="kit-card flush">
      <div class="kit-toolbar">
        <label class="kit-search grow">
          <app-icon name="search" />
          <input type="search" name="q" aria-label="Filter people" placeholder="Filter" autocomplete="off"
            [ngModel]="q()" (ngModelChange)="typed($event)" />
        </label>
        <app-staff-sort-select [sort]="sort" [choices]="sortChoices" />
        <app-staff-period class="end" [days]="days()" (daysChange)="setDays($event)" />
      </div>
      @if (error(); as e) { <p class="kit-msg bad in-card" role="alert">{{ e }}</p> }
      <div class="kit-table-scroll" [attr.aria-busy]="paging.loading()">
        <table class="kit-table kit-table-stack" style="--table-min: 52rem">
          <colgroup>
            <col />
            <col style="width: 7rem" />
            <col style="width: 7.5rem" />
            <col style="width: 11.5rem" />
            <col style="width: 8.5rem" />
          </colgroup>
          <thead>
            <tr>
              <th scope="col" [attr.aria-sort]="sort.aria('name')"><app-sort [sort]="sort" key="name">Person</app-sort></th>
              <th scope="col" class="num">Accounts</th>
              <th scope="col" class="num" [attr.aria-sort]="sort.aria('domains')"><app-sort [sort]="sort" key="domains">Domains</app-sort></th>
              <th scope="col" class="num" [attr.aria-sort]="sort.aria('changes')"><app-sort [sort]="sort" key="changes">Changes</app-sort></th>
              <th scope="col" [attr.aria-sort]="sort.aria('active')"><app-sort [sort]="sort" key="active">Last active</app-sort></th>
            </tr>
          </thead>
          <tbody>
            @for (u of paging.items(); track u.id) {
              <tr>
                <td>
                  <div class="stack-card">
                    <span class="line"><a class="kit-row-link kit-clip strong" [routerLink]="['/people', u.id]" [appTooltip]="u.displayName">{{ u.displayName }}</a></span>
                    <span class="sub"><span class="clip" [appTooltip]="u.email ?? ''">{{ u.email ?? '—' }}</span></span>
                    <span class="sub m-only">{{ compact(u) }}</span>
                  </div>
                </td>
                <td class="num wide-only"><div class="cell">
                  <span class="line">{{ u.accounts }}</span>
                  <span class="kit-hint sub">owns {{ u.owns }}</span></div>
                </td>
                <td class="num wide-only" [class.kit-hint]="!u.domainsAdded">{{ u.domainsAdded || '—' }}</td>
                <td class="num wide-only">
                  <app-staff-use-cell [daily]="u.activity?.daily ?? []" [n]="u.activity?.changes ?? 0" [previous]="u.activity?.previous ?? 0" [days]="days()" unit="changes" />
                </td>
                <td class="wide-only"><span [class.kit-hint]="!u.lastActiveAt" [appTooltip]="activeHint(u)" [appTooltipTruncated]="false">{{ ago(u.lastActiveAt) }}</span></td>
              </tr>
            } @empty {
              <tr><td colspan="5" class="kit-empty">{{ paging.loading() ? '\u00a0' : (q().trim() ? 'No person matches.' : 'Nobody yet.') }}</td></tr>
            }
          </tbody>
        </table>
      </div>
      <div class="kit-table-foot"><app-pager [paging]="paging" /></div>
    </section>
  `,
  styles: `
    .in-card { margin: var(--space-3) var(--space-4) 0; }
    td { vertical-align: top; line-height: 1.5rem; }
    .cell > .line, .cell > .sub { display: block; }
    .cell > .line { line-height: 1.5rem; }
    .cell > .sub { line-height: 1.25rem; }
  `,
})
export class PeopleComponent implements OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly root = inject(API_ROOT);

  readonly q = signal('');
  readonly days = signal<StaffPeriod>(30);
  readonly unfiltered = signal<number | null>(null);
  protected readonly sortChoices: SortChoice[] = [
    { key: 'active', dir: 'desc', label: 'Active lately' },
    { key: 'changes', dir: 'desc', label: 'Most changes' },
    { key: 'domains', dir: 'desc', label: 'Most domains' },
    { key: 'name', dir: 'asc', label: 'Name A–Z' },
  ];
  readonly sort = new SortState({ active: 'desc', changes: 'desc', name: 'asc', domains: 'desc' }, 'active', () => void this.paging.reset());

  readonly paging = new OffsetPaging<StaffUser>((limit, offset) =>
    staffListWithHeaders<StaffUser>(this.http, this.root + '/users', {
      days: this.days(),
      ...this.sort.params(),
      limit,
      offset,
      ...(this.q().trim() ? { q: this.q().trim() } : {}),
    }).pipe(tap((page) => this.unfiltered.set(unfilteredCount(page.headers)))),
  );

  protected readonly subtitle = computed(
    () => `${countOf(this.paging.total(), this.unfiltered(), !!this.q().trim(), 'person', 'people')} · last ${this.days()} days`,
  );
  protected readonly error = computed(() => {
    const e = this.paging.error();
    return e ? apiErrorMessage(e) : null;
  });

  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    bindListToUrl([
      ...listFields(this.paging, this.sort, { key: 'active', dir: 'desc' }),
      { key: 'q', value: () => this.q(), read: (v) => this.q.set(v) },
      { key: 'days', value: () => this.days(), read: (v) => this.days.set(([7, 30, 90].includes(Number(v)) ? Number(v) : 30) as StaffPeriod), def: 30 },
    ]);
    void this.paging.load();
  }

  protected typed(v: string): void {
    this.q.set(v);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.paging.reset(), 300);
  }

  protected setDays(p: StaffPeriod): void {
    this.days.set(p);
    void this.paging.reset();
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
  }

  /** "Signed in 9 Dec 2026, 08:10 · changed 8 Dec 2026, 14:02". */
  protected activeHint(u: StaffUser): string {
    return dots(u.lastSignedInAt ? `Signed in ${exactTime(u.lastSignedInAt)}` : 'Never signed in', u.lastChangeAt ? `changed ${exactTime(u.lastChangeAt)}` : null);
  }

  /** The third line of a stacked card: "3 accounts · 1 domain · active 2 min ago". */
  protected compact(u: StaffUser): string {
    return dots(count(u.accounts, 'account'), count(u.domainsAdded, 'domain'), u.lastActiveAt ? `active ${ago(u.lastActiveAt)}` : 'never active');
  }

  protected readonly ago = (iso: string | null) => ago(iso);
}
