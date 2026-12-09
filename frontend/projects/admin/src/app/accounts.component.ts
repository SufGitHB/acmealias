import { ChangeDetectionStrategy, Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { tap } from 'rxjs';
import {
  API_ROOT, Icon, OffsetPaging, PageHeaderComponent, Pager, type SortChoice, SortButton, SortState, type StaffAccount, type StaffPeriod,
  StaffPeriodSeg, StaffSortSelect, StaffUseCell, Tooltip, ago, apiErrorMessage, bindListToUrl, count, countOf, day, dots, exactTime,
  listFields, staffListWithHeaders, unfilteredCount,
} from '@acme/shared';

/**
 * Every account (staff-activity D11): who owns it, how many people and domains it holds, how much it
 * was used and whether any of its domains needs a look. An account is described by its kind and, when
 * stopped, `suspended` — never by anything about payment (staff-console, "shows no price or plan").
 *
 * The owner is the account cell's second line, not a column of its own: name and owner are read
 * together. A personal account is named after its owner, so its second line is only the address, and
 * its generated slug (`personal-01a2…`) is never shown. Domains counts challenge names, the rows of
 * the Domains list. Challenges is the Domains list's cell: a bar per day, the count, the change, and
 * under it a warn pill for domains not resolving or with an unqueried challenge — the same unusual
 * the Domains list flags, so it is visible one level up. Stacked, a row is a three-line card.
 */
@Component({
  selector: 'app-staff-accounts',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, Icon, PageHeaderComponent, Pager, SortButton, StaffPeriodSeg, StaffSortSelect, StaffUseCell, Tooltip],
  template: `
    <app-page-header title="Accounts" [subtitle]="subtitle()" />
    <section class="kit-card flush">
      <div class="kit-toolbar">
        <label class="kit-search grow">
          <app-icon name="search" />
          <input type="search" name="q" aria-label="Filter accounts" placeholder="Filter" autocomplete="off"
            [ngModel]="q()" (ngModelChange)="typed($event)" />
        </label>
        <app-staff-sort-select [sort]="sort" [choices]="sortChoices" />
        <app-staff-period class="end" [days]="days()" (daysChange)="setDays($event)" />
      </div>
      @if (error(); as e) { <p class="kit-msg bad in-card" role="alert">{{ e }}</p> }
      <div class="kit-table-scroll" [attr.aria-busy]="paging.loading()">
        <table class="kit-table kit-table-stack" style="--table-min: 56rem">
          <colgroup>
            <col />
            <col style="width: 7rem" />
            <col style="width: 7.5rem" />
            <col style="width: 11.5rem" />
            <col style="width: 7.5rem" />
            <col style="width: 7.5rem" />
          </colgroup>
          <thead>
            <tr>
              <th scope="col" [attr.aria-sort]="sort.aria('name')"><app-sort [sort]="sort" key="name">Account</app-sort></th>
              <th scope="col" class="num" [attr.aria-sort]="sort.aria('members')"><app-sort [sort]="sort" key="members">People</app-sort></th>
              <th scope="col" class="num" [attr.aria-sort]="sort.aria('domains')"><app-sort [sort]="sort" key="domains">Domains</app-sort></th>
              <th scope="col" class="num" [attr.aria-sort]="sort.aria('use')"><app-sort [sort]="sort" key="use">Challenges</app-sort></th>
              <th scope="col" [attr.aria-sort]="sort.aria('last')"><app-sort [sort]="sort" key="last">Last use</app-sort></th>
              <th scope="col" [attr.aria-sort]="sort.aria('created')"><app-sort [sort]="sort" key="created">Since</app-sort></th>
            </tr>
          </thead>
          <tbody>
            @for (a of paging.items(); track a.id) {
              <tr>
                <td>
                  <div class="stack-card">
                    <span class="line">
                      <a class="kit-row-link kit-clip strong" [routerLink]="['/accounts', a.id]" [appTooltip]="a.kind === 'team' ? a.name + ' · ' + a.slug : a.name">{{ a.name }}</a>
                      <span class="kit-pill">{{ a.kind }}</span>
                      @if (a.suspended) { <span class="kit-pill bad">suspended</span> }
                      @if (flag(a); as f) { <span class="end m-only"><span class="kit-pill warn">{{ f }}</span></span> }
                    </span>
                    <span class="sub"><a class="clip owner" [routerLink]="['/people', a.owner.id]" [appTooltip]="ownerLine(a)">{{ ownerLine(a) }}</a></span>
                    <span class="sub m-only">{{ compact(a) }}</span>
                  </div>
                </td>
                <td class="num wide-only">{{ a.members }}</td>
                <td class="num wide-only" [class.kit-hint]="!a.domains">{{ a.domains || '—' }}</td>
                <td class="num wide-only">
                  <app-staff-use-cell [daily]="a.use.daily ?? []" [n]="a.use.challenges" [previous]="a.use.previous ?? 0" [days]="a.use.days">
                    @if (a.domainStates?.notResolving; as n) { <span class="kit-pill warn" appTooltip="Domains whose last check failed" [appTooltipTruncated]="false">{{ n }} not resolving</span> }
                    @if (a.domainStates?.unqueried; as n) { <span class="kit-pill warn" appTooltip="Domains with a challenge the certificate authority never asked for" [appTooltipTruncated]="false">{{ n }} unqueried</span> }
                  </app-staff-use-cell>
                </td>
                <td class="wide-only"><span [class.kit-hint]="!a.use.lastPublishedAt" [appTooltip]="exact(a.use.lastPublishedAt)" [appTooltipTruncated]="false">{{ ago(a.use.lastPublishedAt) }}</span></td>
                <td class="wide-only"><span [appTooltip]="exact(a.createdAt)" [appTooltipTruncated]="false">{{ day(a.createdAt) }}</span></td>
              </tr>
            } @empty {
              <tr><td colspan="6" class="kit-empty">{{ paging.loading() ? '\u00a0' : (q().trim() ? 'No account matches.' : 'No accounts yet.') }}</td></tr>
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
    a.owner { color: var(--color-text-muted); text-decoration: none; position: relative; z-index: 1; }
    a.owner:hover { color: var(--color-primary-text); text-decoration: underline; }
  `,
})
export class AccountsComponent implements OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly root = inject(API_ROOT);
  protected readonly sortChoices: SortChoice[] = [
    { key: 'use', dir: 'desc', label: 'Most used' },
    { key: 'last', dir: 'desc', label: 'Recently used' },
    { key: 'domains', dir: 'desc', label: 'Most domains' },
    { key: 'members', dir: 'desc', label: 'Most people' },
    { key: 'name', dir: 'asc', label: 'Name A–Z' },
    { key: 'created', dir: 'desc', label: 'Newest' },
  ];

  readonly q = signal('');
  readonly days = signal<StaffPeriod>(30);
  readonly unfiltered = signal<number | null>(null);
  readonly sort = new SortState({ use: 'desc', last: 'desc', name: 'asc', created: 'desc', domains: 'desc', members: 'desc' }, 'use', () => void this.paging.reset());

  readonly paging = new OffsetPaging<StaffAccount>((limit, offset) =>
    staffListWithHeaders<StaffAccount>(this.http, this.root + '/accounts', {
      days: this.days(),
      ...this.sort.params(),
      limit,
      offset,
      ...(this.q().trim() ? { q: this.q().trim() } : {}),
    }).pipe(tap((page) => this.unfiltered.set(unfilteredCount(page.headers)))),
  );

  protected readonly subtitle = computed(
    () => `${countOf(this.paging.total(), this.unfiltered(), !!this.q().trim(), 'account')} · last ${this.days()} days`,
  );
  protected readonly error = computed(() => {
    const e = this.paging.error();
    return e ? apiErrorMessage(e) : null;
  });

  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    bindListToUrl([
      ...listFields(this.paging, this.sort, { key: 'use', dir: 'desc' }),
      { key: 'q', value: () => this.q(), read: (v) => this.q.set(v) },
      { key: 'days', value: () => this.days(), read: (v) => this.days.set(([7, 30, 90].includes(Number(v)) ? Number(v) : 30) as StaffPeriod), def: 30 },
    ]);
    void this.paging.load();
  }

  /** After a pause: each request is a recorded staff read (D8). */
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

  /** "Ada Lovelace · ada@example.com"; a personal account bears its owner's name already. */
  protected ownerLine(a: StaffAccount): string {
    const email = a.owner.email ?? '';
    if (a.kind === 'personal' && a.owner.displayName === a.name) return email || a.owner.displayName;
    return [a.owner.displayName, email].filter(Boolean).join(' · ');
  }

  /** Stacked, the one warn pill a card has room for: what most needs a look. */
  protected flag(a: StaffAccount): string | null {
    const s = a.domainStates;
    if (s?.notResolving) return `${s.notResolving} not resolving`;
    if (s?.unqueried) return `${s.unqueried} unqueried`;
    return null;
  }

  /** The third line of a stacked card: "12 domains · 3 challenges · 1 h ago". */
  protected compact(a: StaffAccount): string {
    return dots(count(a.domains, 'domain'), a.use.challenges ? count(a.use.challenges, 'challenge') : null, a.use.lastPublishedAt ? ago(a.use.lastPublishedAt) : 'never used');
  }

  protected readonly ago = (iso: string | null) => ago(iso);
  protected readonly exact = exactTime;
  protected readonly day = day;
}
