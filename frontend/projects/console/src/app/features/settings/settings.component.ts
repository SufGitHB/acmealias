import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { ApiService, Icon, PageHeaderComponent } from '@acme/shared';
import { Member } from '../roles/roles.models';
import { AccountsService } from '../accounts/accounts.service';
import { RolesComponent } from '../roles/roles.component';
import { SystemKeysPanelComponent } from '../apikeys/system-keys-panel.component';

/**
 * Settings: what administers the ACCOUNT, as opposed to the inventory it holds (task 6.5).
 *
 * Two things live here — the account itself, and who is in it with which role — and they are
 * together because they answer one question that Projects does not: what is this
 * account and who runs it. The roles and members screen used to be a top-level entry beside
 * Projects; it is a section here now (task 6.5a), which is why it renders no heading of its own.
 *
 * A personal account gets the Account tab only: it has no members and no roles because there is
 * nobody to give one to (design C9), and the service refuses the roster routes there with a 409
 * saying so.
 */
@Component({
  selector: 'app-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, Icon, PageHeaderComponent, RolesComponent, SystemKeysPanelComponent],
  template: `
    @if (account(); as a) {
      <app-page-header title="Settings" [subtitle]="a.name" [tabs]="tabs().length > 1">
        <!-- Four tabs instead of one long page: each is one subject, and the tab row says where
             you are. The choice is in the query string, so a tab can be linked and survives reload. -->
        <nav pageTabs class="kit-tabs" aria-label="Settings">
          @for (t of tabs(); track t.id) {
            <a [routerLink]="[]" [queryParams]="{ tab: t.id === 'account' ? null : t.id }"
              [class.active]="current() === t.id" [attr.aria-current]="current() === t.id ? 'page' : null">{{ t.label }}</a>
          }
        </nav>
      </app-page-header>

      @switch (current()) {
      @case ('account') {
      <section class="cols">
        <div class="kit-card">
          <h2>Account</h2>
          <dl class="kit-dl">
            <dt>Name</dt>
            <dd>{{ a.name }}</dd>
            <dt>Slug</dt>
            <dd><code>{{ a.slug }}</code></dd>
            <dt>Created</dt>
            <dd>{{ a.createdAt | date: 'MMM d, y, HH:mm' }}</dd>
            <dt>Owner</dt>
            <!-- The owner's name, from the roster (any member may read it); "You" when it is the reader. -->
            <dd>{{ a.owner ? 'You' : (ownerName() ?? '—') }}</dd>
          </dl>
        </div>

        @if (a.kind === 'personal') {
          <!-- What a team account adds, said once, here (redesign-ui-idp-kit: "A personal account's
               settings say what a team account adds"). Collaboration, not a step up. -->
          <div class="kit-card team">
            <h2>Working with others</h2>
            <p class="kit-hint">A team account holds people, each in a role you define. It is separate; this one stays as it is.</p>
            <a class="button" routerLink="/accounts/new"><app-icon name="team" /> Add a team account</a>
          </div>
        }
      </section>

      <!-- Its own two headings, Roles and Members, carry this part; a third above them would
           only name the pair. -->
      }
      @case ('members') { <app-roles part="people" /> }
      @case ('roles') { <app-roles part="roles" /> }
      @case ('keys') {

      <!--
        And the members that are not people (design K8). It sits after the roster rather than with
        the inventory because that is what it is: a system key holds a role, so it belongs beside
        the roles it can hold. A key for one project's challenge answering is made on that
        project's page, dies with the project, and is deliberately not offered here.
      -->
      <app-system-keys-panel />
      }
      }
    }
  `,
  styles: [
    `
      .cols {
        display: grid;
        gap: var(--space-5);
        grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr));
        align-items: start;
      }
      h2 {
        font-size: var(--font-size-l);
        margin: 0 0 var(--space-3);
      }
      .team p {
        margin: 0 0 var(--space-4);
      }
    `,
  ],
})
export class SettingsComponent {
  private readonly accounts = inject(AccountsService);
  private readonly api = inject(ApiService);

  /**
   * Who owns a team account the reader does not own. The account row says only whether the READER
   * is the owner; the roster marks the one member who is, so the name comes from there.
   */
  protected readonly ownerName = signal<string | null>(null);

  constructor() {
    effect(() => {
      const a = this.account();
      this.ownerName.set(null);
      if (!a || a.owner || a.kind !== 'team') return;
      this.api.get<Member[]>('/members').subscribe({
        next: (ms) => this.ownerName.set(ms.find((m) => m.owner)?.displayName ?? null),
        error: () => undefined,
      });
    });
  }

  protected readonly account = computed(() => this.accounts.current());

  /** The tab, from `?tab=` (router component-input binding); absent is the Account tab. */
  readonly tab = input<string | undefined>();
  protected readonly TABS = [
    { id: 'account', label: 'Account' },
    { id: 'members', label: 'Members' },
    { id: 'roles', label: 'Roles' },
    { id: 'keys', label: 'System keys' },
  ] as const;
  /** A personal account has only the Account tab: members, roles and system keys are a team's. */
  protected readonly tabs = computed(() => (this.account()?.kind === 'team' ? this.TABS : this.TABS.slice(0, 1)));
  protected readonly current = computed(() => this.tabs().find((t) => t.id === this.tab())?.id ?? 'account');
}
