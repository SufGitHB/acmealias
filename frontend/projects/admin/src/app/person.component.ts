import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  ApiService, type Crumb, Icon, OffsetPaging, PageHeaderComponent, Pager, StaffDomainsTable, type StaffUser, type StaffUserAccount,
  Tooltip, ago, apiErrorMessage, bindListToUrl, day, exactTime, listFields, roleLabel,
} from '@acme/shared';
import { StaffChangesComponent } from './changes-table.component';

type Tab = 'accounts' | 'domains' | 'changes';

/**
 * One person (staff-activity D11): name, address and when they were last seen on the lines of the page
 * head, and three tabs — the accounts they are in (with their role, the one they own marked), the
 * domains they added (the shared table, fixed to them), and the changes they made, across accounts.
 */
@Component({
  selector: 'app-staff-person',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, RouterLink, Icon, PageHeaderComponent, Pager, StaffDomainsTable, StaffChangesComponent, Tooltip],
  template: `
    <app-page-header [crumbs]="crumbs()" [title]="user()?.displayName ?? '\u00a0'" [subtitle]="subtitle()" [tabs]="true">
      <a pageActions class="icon-btn" [routerLink]="['/log']" [queryParams]="{ user: id() }" aria-label="Staff reads about this person" appTooltip="Staff reads about this person"><app-icon name="eye" /></a>
      <nav pageTabs class="kit-tabs" aria-label="Person">
        @for (t of tabs; track t.id) {
          <a [routerLink]="[]" [queryParams]="{ tab: t.id === 'accounts' ? null : t.id }" [attr.aria-current]="current() === t.id ? 'page' : null">
            <app-icon [name]="t.icon" />{{ t.label }}
            @if (count(t.id); as c) { <span class="kit-pill">{{ c.n }}</span> }
          </a>
        }
      </nav>
    </app-page-header>

    @if (error(); as e) {
      <p class="kit-msg bad" role="alert">{{ e }}</p>
    } @else {
      @switch (current()) {
        @case ('domains') {
          <app-staff-domains-table [addedBy]="id()" />
        }
        @case ('changes') {
          <app-staff-changes [user]="id()" />
        }
        @default {
          <section class="kit-card flush">
            <div class="kit-table-scroll" [attr.aria-busy]="accounts.loading()">
              <table class="kit-table kit-table-stack" style="--table-min: 36rem">
                <colgroup>
                  <col />
                  <col style="width: 12rem" />
                  <col style="width: 8.5rem" />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col">Account</th>
                    <th scope="col">Role</th>
                    <th scope="col">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  @for (m of accounts.items(); track m.account.id) {
                    <tr>
                      <td>
                        <div class="stack-card">
                          <span class="line">
                            <a class="kit-row-link kit-clip strong" [routerLink]="['/accounts', m.account.id]" [appTooltip]="m.account.name">{{ m.account.name }}</a>
                            <span class="kit-pill">{{ m.account.kind }}</span>
                            @if (m.account.suspended) { <span class="kit-pill bad">suspended</span> }
                          </span>
                          <span class="sub m-only"><ng-container *ngTemplateOutlet="rolePills; context: { $implicit: m }" /><span>joined {{ day(m.joinedAt) }}</span></span>
                        </div>
                      </td>
                      <td class="wide-only"><ng-container *ngTemplateOutlet="rolePills; context: { $implicit: m }" /></td>
                      <td class="wide-only"><span [appTooltip]="exact(m.joinedAt)" [appTooltipTruncated]="false">{{ day(m.joinedAt) }}</span></td>
                    </tr>
                  } @empty {
                    <tr><td colspan="3" class="kit-empty">{{ accounts.loading() ? '\u00a0' : 'In no account.' }}</td></tr>
                  }
                </tbody>
              </table>
            </div>
            <div class="kit-table-foot"><app-pager [paging]="accounts" /></div>
          </section>
        }
      }
    }

    <ng-template #rolePills let-m>
      <span class="pills">
        @if (m.owner) { <span class="kit-pill info">owner</span> }
        @if (m.role && !(m.owner && m.role.toLowerCase() === 'owner')) { <span class="kit-pill" [appTooltip]="m.role" [appTooltipTruncated]="false">{{ role(m.role) }}</span> }
        @if (!m.owner && !m.role) { <span class="kit-hint">—</span> }
      </span>
    </ng-template>
  `,
  styles: `
    .pills { display: flex; flex-wrap: wrap; gap: var(--space-1); }
    .kit-tabs .kit-pill { font-weight: 500; }
  `,
})
export class PersonComponent {
  private readonly api = inject(ApiService);

  readonly id = input.required<string>();
  readonly tab = input<string | undefined>();

  protected readonly tabs: { id: Tab; label: string; icon: 'building' | 'globe' | 'history' }[] = [
    { id: 'accounts', label: 'Accounts', icon: 'building' },
    { id: 'domains', label: 'Domains', icon: 'globe' },
    { id: 'changes', label: 'Changes', icon: 'history' },
  ];
  protected readonly current = computed<Tab>(() => (this.tab() === 'domains' || this.tab() === 'changes' ? this.tab() as Tab : 'accounts'));

  protected readonly user = signal<StaffUser | null>(null);
  protected readonly error = signal<string | null>(null);

  readonly accounts = new OffsetPaging<StaffUserAccount>((limit, offset) =>
    this.api.rootList<StaffUserAccount>(`/users/${this.id()}/accounts`, { limit, offset }),
  );

  protected readonly crumbs = computed<Crumb[]>(() => [
    { label: 'People', link: '/people' },
    { label: this.user()?.displayName ?? '…' },
  ]);

  protected readonly subtitle = computed(() => {
    const u = this.user();
    if (!u) return '';
    return [u.email, `last sign-in ${ago(u.lastSignedInAt)}`].filter(Boolean).join(' · ');
  });

  /** Every tab with a count shows it, zero included; Changes has none to show. Boxed so 0 renders. */
  protected count(t: Tab): { n: number } | null {
    const u = this.user();
    if (!u) return null;
    if (t === 'accounts') return { n: u.accounts };
    if (t === 'domains') return { n: u.domainsAdded };
    return null;
  }

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => void this.load(id));
    });
    // The Accounts tab's page is in the query string while that tab is open (bindListToUrl).
    const url = bindListToUrl(listFields(this.accounts), () => this.current() === 'accounts');
    let first = true;
    effect(() => {
      if (this.current() === 'accounts') {
        this.id();
        untracked(() => {
          if (first) url.restore();
          void (first ? this.accounts.load() : this.accounts.reset());
          first = false;
        });
      }
    });
  }

  private async load(id: string): Promise<void> {
    this.error.set(null);
    try {
      const u = await firstValueFrom(this.api.rootGet<StaffUser>(`/users/${id}`));
      if (id === this.id()) this.user.set(u);
    } catch (err) {
      if (id === this.id()) {
        this.user.set(null);
        this.error.set(apiErrorMessage(err));
      }
    }
  }

  protected readonly role = roleLabel;
  protected readonly ago = (iso: string | null) => ago(iso);
  protected readonly exact = exactTime;
  protected readonly day = day;
}
