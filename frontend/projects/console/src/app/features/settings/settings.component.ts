import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { Account, ApiService, Dialogs, Icon, LOW_BALANCE, PageHeaderComponent, SessionService, Tooltip } from '@acme/shared';
import { Member } from '../roles/roles.models';
import { AccountsService } from '../accounts/accounts.service';
import { openCheckout } from '../accounts/checkout.modal';
import { RolesComponent } from '../roles/roles.component';
import { SystemKeysPanelComponent } from '../apikeys/system-keys-panel.component';

/**
 * Settings: what administers the ACCOUNT, as opposed to the inventory it holds (task 6.5).
 *
 * Three things live here — the account itself, its balance, and who is in it with which role —
 * and they are together because they answer one question that Projects does not: what is this
 * account and who runs it. The roles and members screen used to be a top-level entry beside
 * Projects; it is a section here now (task 6.5a), which is why it renders no heading of its own.
 *
 * TEAM ACCOUNTS ONLY, and the guard on the route is what makes that true rather than an `@if`
 * here. A personal account has no members and no roles because there is nobody to give one to
 * (design C9), and the service refuses the roster routes there with a 409 saying so — this
 * screen would render two errors and a balance of zero. `Upgrade` carries that message once, in
 * the navigation, instead (C11).
 */
@Component({
  selector: 'app-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, Icon, Tooltip, PageHeaderComponent, RolesComponent, SystemKeysPanelComponent],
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

        <!--
          THE WHOLE CREDITS PANEL IS BEHIND THE SWITCH. Not the balance alone: a heading with a
          number and no way to change it is worse than no panel, and the low-balance warning below
          it describes a refusal that an unmonetized deployment never issues (store.Usable returns
          true whatever the balance). The panel returns intact the day the switch flips.
        -->
        @if (a.kind === 'personal') {
          <!-- What a team account adds, said once, here (redesign-ui-idp-kit: "A personal account's
               settings say what a team account adds"). Collaboration, not a step up. -->
          <div class="kit-card team">
            <h2>Working with others</h2>
            <p class="kit-hint">A team account holds people, each in a role you define. It is separate; this one stays as it is.</p>
            <a class="button" routerLink="/accounts/new"><app-icon name="team" /> Add a team account</a>
          </div>
        }
        @if (monetized()) {
        <div class="kit-card">
          <h2>Credits</h2>
          <p class="balance">
            <strong>{{ a.credits }}</strong> EUR
          </p>
          @if (low()) {
            <!--
              Warned before zero, not at it (task 6.10, design C4). The refusal when the balance
              runs out is soft — renewals stop and certificates already on the wire keep working
              for weeks — so the warning is the part that actually protects the customer.
            -->
            <p class="kit-msg warn">
              Below {{ LOW_BALANCE }} EUR. At zero this account stops and certificates stop renewing.
            </p>
          }
          <!--
            Disabled with a reason rather than hidden, and the reason is NOT "your permissions"
            (design C11): only the owner may pay, and that is a fact about the account rather than
            a grant anybody in it could be given.
          -->
          <!-- In a span, because a disabled button gets no pointer events and so no tooltip. -->
          <span [appTooltip]="a.owner ? null : NOT_THE_OWNER" [attr.tabindex]="a.owner ? null : 0">
            <button type="button" class="primary" [disabled]="!a.owner" (click)="addCredit(a)">
              <app-icon name="wallet" />
              Add credit
            </button>
          </span>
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
      .balance {
        font-size: 1.5rem;
        margin-block: var(--space-2) var(--space-4);
      }
    `,
  ],
})
export class SettingsComponent {
  private readonly accounts = inject(AccountsService);
  private readonly dialogs = inject(Dialogs);
  private readonly session = inject(SessionService);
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

  /** Whether this deployment charges for anything; the Credits panel exists only where it does. */
  protected readonly monetized = computed(() => this.session.me()?.monetized ?? false);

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
  protected readonly low = computed(() => {
    const a = this.account();
    return !!a && a.kind === 'team' && a.credits > 0 && a.credits <= LOW_BALANCE;
  });

  protected readonly LOW_BALANCE = LOW_BALANCE;
  /**
   * A different sentence from the generic one, because the remedy is different: nobody in this
   * account can be granted the right to pay for it. Transferring ownership is what moves it.
   */
  protected readonly NOT_THE_OWNER = 'Only the account owner can add credit.';

  protected addCredit(account: Account): void {
    // The dialog does the POST and reloads the list, so the balance above is current by the time
    // it closes — there is nothing to do here with the account it hands back.
    openCheckout(this.dialogs, { mode: 'credit', account });
  }
}
