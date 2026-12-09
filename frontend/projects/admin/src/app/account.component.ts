import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  ApiService, type Crumb, Icon, OffsetPaging, PageHeaderComponent, Pager, type StaffAccount, StaffDomainsTable, type StaffMember,
  Tooltip, ago, apiErrorMessage, bindListToUrl, day, dots, exactTime, listFields, roleLabel,
} from '@acme/shared';
import { StaffChangesComponent } from './changes-table.component';

type Tab = 'domains' | 'people' | 'changes';

/**
 * One account (staff-activity D11): its name with its kind and suspension as pills, its owner and age
 * on the line under (the owner linked), and three tabs — its domains (the shared table, fixed to this
 * account), its people, its changes. Only the open tab asks for anything, so every look is one recorded
 * read about this account (D8); the staff log shows a look and its tabs as one entry.
 */
@Component({
  selector: 'app-staff-account',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, RouterLink, Icon, PageHeaderComponent, Pager, StaffDomainsTable, StaffChangesComponent, Tooltip],
  template: `
    <app-page-header [crumbs]="crumbs()" [title]="account()?.name ?? '\u00a0'" [tabs]="true">
      @if (account(); as a) {
        <ng-container pageBadges>
          <span class="kit-pill">{{ a.kind }}</span>
          @if (a.suspended) { <span class="kit-pill bad">suspended</span> }
        </ng-container>
      }
      @if (account(); as a) {
        <!-- The count first and the owner last: on a narrow screen the line clips at its end. -->
        <span pageSubtitle>{{ projects(a) }} · owner <a [routerLink]="['/people', a.owner.id]">{{ a.owner.displayName }}</a></span>
      }
      <a pageActions class="icon-btn" [routerLink]="['/log']" [queryParams]="{ account: id() }" aria-label="Staff reads about this account" appTooltip="Staff reads about this account"><app-icon name="eye" /></a>
      <nav pageTabs class="kit-tabs" aria-label="Account">
        @for (t of tabs; track t.id) {
          <a [routerLink]="[]" [queryParams]="{ tab: t.id === 'domains' ? null : t.id }" [attr.aria-current]="current() === t.id ? 'page' : null">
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
        @case ('people') {
          <section class="kit-card flush">
            <div class="kit-table-scroll" [attr.aria-busy]="members.loading()">
              <table class="kit-table kit-table-stack" style="--table-min: 40rem">
                <colgroup>
                  <col />
                  <col style="width: 12rem" />
                  <col style="width: 8.5rem" />
                  <col style="width: 8.5rem" />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col">Person</th>
                    <th scope="col">Role</th>
                    <th scope="col">Joined</th>
                    <th scope="col">Last sign-in</th>
                  </tr>
                </thead>
                <tbody>
                  @for (m of members.items(); track m.user.id) {
                    <tr>
                      <td>
                        <div class="stack-card">
                          <span class="line">
                            <a class="kit-row-link kit-clip strong" [routerLink]="['/people', m.user.id]" [appTooltip]="m.user.displayName">{{ m.user.displayName }}</a>
                            <span class="end m-only"><ng-container *ngTemplateOutlet="rolePills; context: { $implicit: m }" /></span>
                          </span>
                          <span class="sub"><span class="clip">{{ m.user.email ?? '—' }}</span></span>
                          <span class="sub m-only">{{ dots('joined ' + day(m.joinedAt), m.lastSignedInAt ? 'signed in ' + ago(m.lastSignedInAt) : 'never signed in') }}</span>
                        </div>
                      </td>
                      <td class="wide-only"><ng-container *ngTemplateOutlet="rolePills; context: { $implicit: m }" /></td>
                      <td class="wide-only"><span [appTooltip]="exact(m.joinedAt)" [appTooltipTruncated]="false">{{ day(m.joinedAt) }}</span></td>
                      <td class="wide-only"><span [appTooltip]="exact(m.lastSignedInAt)" [appTooltipTruncated]="false">{{ ago(m.lastSignedInAt) }}</span></td>
                    </tr>
                  } @empty {
                    <tr><td colspan="4" class="kit-empty">{{ members.loading() ? '\u00a0' : 'No members.' }}</td></tr>
                  }
                </tbody>
              </table>
            </div>
            <div class="kit-table-foot"><app-pager [paging]="members" /></div>
          </section>
        }
        @case ('changes') {
          <app-staff-changes [account]="id()" />
        }
        @default {
          <app-staff-domains-table [account]="id()" />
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
    td { vertical-align: top; }
    .pills { display: flex; flex-wrap: wrap; gap: var(--space-1); }
    .kit-tabs .kit-pill { font-weight: 500; }
  `,
})
export class AccountComponent {
  private readonly api = inject(ApiService);

  /** The path's `:id` and the `?tab=` query parameter (router component-input binding). */
  readonly id = input.required<string>();
  readonly tab = input<string | undefined>();

  protected readonly tabs: { id: Tab; label: string; icon: 'globe' | 'team' | 'history' }[] = [
    { id: 'domains', label: 'Domains', icon: 'globe' },
    { id: 'people', label: 'People', icon: 'team' },
    { id: 'changes', label: 'Changes', icon: 'history' },
  ];
  protected readonly current = computed<Tab>(() => (this.tab() === 'people' || this.tab() === 'changes' ? this.tab() as Tab : 'domains'));

  protected readonly account = signal<StaffAccount | null>(null);
  protected readonly error = signal<string | null>(null);

  readonly members = new OffsetPaging<StaffMember>((limit, offset) =>
    this.api.rootList<StaffMember>(`/accounts/${this.id()}/members`, { limit, offset }),
  );

  protected readonly crumbs = computed<Crumb[]>(() => [
    { label: 'Accounts', link: '/accounts' },
    { label: this.account()?.name ?? '…' },
  ]);

  protected projects(a: StaffAccount): string {
    return `${a.projects} ${a.projects === 1 ? 'project' : 'projects'}`;
  }

  /** Every tab with a count shows it, zero included; Changes has none to show. Boxed so 0 renders. */
  protected count(t: Tab): { n: number } | null {
    const a = this.account();
    if (!a) return null;
    if (t === 'people') return { n: a.members };
    if (t === 'domains') return { n: a.domains };
    return null;
  }

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => void this.load(id));
    });
    // The People tab's page is in the query string, like every staff list's — while that tab is open.
    const url = bindListToUrl(listFields(this.members), () => this.current() === 'people');
    let first = true;
    effect(() => {
      if (this.current() === 'people') {
        this.id();
        untracked(() => {
          if (first) url.restore();
          void (first ? this.members.load() : this.members.reset());
          first = false;
        });
      }
    });
  }

  private async load(id: string): Promise<void> {
    this.error.set(null);
    try {
      const a = await firstValueFrom(this.api.rootGet<StaffAccount>(`/accounts/${id}`));
      if (id === this.id()) this.account.set(a);
    } catch (err) {
      if (id === this.id()) {
        this.account.set(null);
        this.error.set(apiErrorMessage(err));
      }
    }
  }

  protected readonly role = roleLabel;
  protected readonly dots = dots;
  protected readonly ago = (iso: string | null) => ago(iso);
  protected readonly exact = exactTime;
  protected readonly day = day;
}
