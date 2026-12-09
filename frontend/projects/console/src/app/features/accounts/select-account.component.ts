import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Account, accountLabel, apiErrorMessage, Icon, PageHeaderComponent, SessionService } from '@acme/shared';
import { AccountsService } from './accounts.service';
import { accountIconName, filterAccounts } from './account-view';
import { InvitationsService } from '../invitations/invitations.service';
import { InvitationOffer } from '../invitations/invitations.models';

/**
 * The picker: which account do you want to work in (design P19, C1).
 *
 * This is the front door now. Sign-in no longer selects an account, so every session arrives
 * here once — the least-travelled path in the console became the most-travelled one — and it is
 * NEVER EMPTY: a user has a personal account because they are a user, materialized at their
 * first sign-in. "No account selected" therefore means "you have not yet said which" and never
 * "you have nothing", which is the distinction P19 refused to blur when it declined to answer
 * that state with an empty result.
 *
 * Every account is one card with the same rows — icon and name, then what is in it — so the two
 * kinds are told apart at a glance by the icon (a person, a group) rather than by prose. No kind pill:
 * on the personal card it repeated the title ("Personal" under "Personal"), and a pill on one card
 * only would be inconsistent; a pill appears only for a state that needs saying (Suspended). The
 * personal account comes first (C1): it is the one everybody has.
 *
 * A suspended account is listed and marked rather than omitted (task 6.1b). Its owner is the
 * only person who can restore it and this is how they reach it; a member who picks one is
 * refused by the service, with a sentence about the account rather than about their permissions
 * (task 6.7).
 */
@Component({
  selector: 'app-select-account',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, Icon, PageHeaderComponent],
  template: `
    <div class="picker">
      <app-page-header title="Choose an account" />

      <!--
        Invitations, above the accounts, because somebody who has one is here BECAUSE of it.
        The link in the mail is the path we advertise and it is the path that fails: the message
        lands in spam, a corporate gateway rewrites the URL and breaks it, somebody reads it on a
        phone and signs in on a laptop. Without this, arriving with no team account means an empty
        product and an instruction to go and find an email (design V11).

        It grants nothing the link grants. Both require being signed in as the invited address, and
        being signed in as it is stronger evidence than holding a message sent to it. The accept
        screen shows the same offer in the same card.
      -->
      @for (i of invitations.mine(); track i.accountId) {
        <section class="kit-card invite">
          <app-icon name="mail" class="invite-icon" />
          <div class="invite-text">
            <strong>Invitation to {{ i.account }}</strong>
            <span class="kit-hint">As {{ i.email }} · until {{ expiry(i) }}</span>
          </div>
          <div class="kit-actions">
            <button type="button" class="primary" [disabled]="busy()" (click)="join(i)">Join</button>
            <button type="button" [disabled]="busy()" (click)="refuse(i)">Decline</button>
          </div>
        </section>
      }

      @if (accounts.accounts().length > 0) {
        <!-- A filter rather than a scroll, once there are enough of them to scroll (C12). -->
        @if (accounts.accounts().length > 5) {
          <label class="kit-search filter">
            <app-icon name="search" />
            <input
              type="search"
              name="q"
              aria-label="Filter accounts"
              placeholder="Filter accounts"
              autocomplete="off"
              [ngModel]="query()"
              (ngModelChange)="query.set($event)"
            />
          </label>
        }

        <div class="cards">
          @for (a of shown(); track a.id) {
            <!--
              The whole card is the control: a button, so it is focusable and Enter/Space choose it.
              The icon and the word come from accountLabel/accountIcon in shared, the same pair the
              switcher renders.
            -->
            <button type="button" class="kit-card acct" [attr.title]="a.kind === 'team' ? a.slug : null" (click)="choose(a)">
              <span class="acct-icon"><app-icon [name]="icon(a)" /></span>
              <span class="acct-body">
                <span class="acct-name">
                  @if (a.kind === 'team') { <span class="visually-hidden">Team account </span> }{{ label(a) }}
                </span>
                <span class="acct-meta">
                  @if (a.suspended) {
                    <span class="kit-pill warn">Suspended</span>
                  }
                  <!--
                    What is in the account, so the cards tell accounts apart rather than just name
                    them. Rendered only when the service counted — the field is absent, not zero, on
                    the responses that do not count (see Account.projectCount).
                  -->
                  @if (summary(a); as s) {
                    <span class="kit-hint">{{ s }}</span>
                  }
                  @if (a.kind === 'team' && monetized() && !a.suspended) {
                    <span class="kit-hint">{{ a.credits }} EUR</span>
                  }
                </span>
                @if (a.suspended) {
                  <span class="kit-hint">{{ a.owner ? 'Add credit to restart it.' : 'Its owner can restore it.' }}</span>
                }
              </span>
              <app-icon name="chevron-right" class="acct-go" />
            </button>
          } @empty {
            <p class="kit-empty">No account matches “{{ query() }}”.</p>
          }
        </div>
      } @else {
        <!--
          This should not happen: a personal account is materialized at first sign-in, so every
          signed-in caller belongs to at least one. It is rendered honestly rather than papered
          over with an invitation to create something — the account the user is missing is one
          they cannot ask for.
        -->
        <p class="kit-msg bad">No account was found for you. Sign out and in again; if it is still missing, report it.</p>
      }

      @if (error(); as e) {
        <p class="kit-msg bad" role="alert">{{ e }}</p>
      }

      <a class="button" routerLink="/accounts/new"><app-icon name="plus" />Add a team account</a>
    </div>
  `,
  styles: [
    `
      .picker {
        max-width: 44rem;
        margin: 0 auto;
      }
      .filter {
        display: block;
        max-width: 20rem;
        margin-bottom: var(--space-3);
      }
      .filter input {
        width: 100%;
      }
      .cards {
        display: grid;
        gap: var(--space-3);
        grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
        margin-bottom: var(--space-5);
      }
      /* A card that is a button: the card's look, a button's behaviour. */
      .acct {
        display: flex;
        align-items: center;
        gap: var(--space-3);
        width: 100%;
        min-height: 0;
        padding: var(--space-4);
        color: var(--color-text);
        font: inherit;
        font-weight: 400;
        text-align: left;
        cursor: pointer;
        transition: border-color var(--transition-fast);
      }
      .acct:hover {
        border-color: var(--color-primary);
        background: var(--color-surface-raised);
      }
      .acct:hover .acct-go {
        color: var(--color-primary-text);
      }
      .acct-icon {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: 2.25rem;
        height: 2.25rem;
        border-radius: var(--radius-m);
        color: var(--color-primary-text);
        background: var(--color-primary-subtle);
      }
      .acct-body {
        display: flex;
        flex-direction: column;
        gap: var(--space-1);
        min-width: 0;
        flex: 1;
      }
      .acct-name {
        font-size: var(--font-size-l);
        font-weight: 600;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .acct-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--space-2);
        font-variant-numeric: tabular-nums;
      }
      .acct-go {
        flex: none;
        color: var(--color-text-muted);
      }
      .invite {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--space-3);
        margin-bottom: var(--space-4);
        border-left: 3px solid var(--tone-info);
      }
      .invite-icon {
        color: var(--tone-info);
      }
      .invite-text {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-width: 12rem;
      }
    `,
  ],
})
export class SelectAccountComponent implements OnInit {
  protected readonly accounts = inject(AccountsService);
  protected readonly invitations = inject(InvitationsService);
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);

  /** A balance is only worth a line where it decides something. */
  protected readonly monetized = computed(() => this.session.me()?.monetized ?? false);

  protected readonly query = signal('');
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal(false);

  ngOnInit(): void {
    // Unlike the account list — loaded before the first paint by app.config's initializer — this
    // is fetched on arrival, because it is the one thing on this screen that changes without the
    // person doing anything: somebody else issues it.
    void this.invitations.refreshMine();
  }

  protected expiry(i: InvitationOffer): string {
    return new Date(i.expiresAt).toLocaleDateString();
  }

  /**
   * Accepting from here rather than from the link.
   *
   * There is no token, and none is needed: the invitation is bound to the ADDRESS, and this
   * session is authenticated as it. The token only ever addressed the row.
   */
  protected async join(i: InvitationOffer): Promise<void> {
    this.error.set(null);
    this.busy.set(true);
    try {
      if (!i.id) return;
      const joined = await this.invitations.acceptById(i.id);
      // The service has already made the joined account this session's selection; `select`
      // re-posts it, points the API at it and reloads both the session and the account list, so
      // the screen after this one belongs to the account just joined.
      await this.accounts.select(joined.accountId);
      await this.invitations.refreshMine();
      await this.router.navigateByUrl('/projects');
    } catch (err) {
      this.error.set(apiErrorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }

  protected async refuse(i: InvitationOffer): Promise<void> {
    this.error.set(null);
    this.busy.set(true);
    try {
      if (!i.id) return;
      await this.invitations.declineById(i.id);
      await this.invitations.refreshMine();
    } catch (err) {
      this.error.set(apiErrorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }

  /** What each account is called and shown as, from the one rule both this and the switcher use. */
  protected readonly label = accountLabel;
  protected readonly icon = accountIconName;

  /**
   * What is in the account, as one line, or null when the service did not count.
   *
   * An EMPTY account says "No projects" rather than three zeroes. "0 projects · 0 nodes · 0
   * domains" is a row of noughts somebody has to read three times to learn one thing, and it is
   * the state a brand-new account is in — the commonest thing this card will ever show.
   *
   * Singulars are worth the two lines. "1 projects" is the detail that makes an interface feel
   * unfinished, and the picker is the first screen after signing in.
   */
  protected summary(a: Account): string | null {
    if (a.projectCount === undefined) return null;
    const p = a.projectCount;
    const n = a.nodeCount ?? 0;
    const d = a.domainCount ?? 0;
    if (p === 0 && n === 0 && d === 0) return 'No projects';
    const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;
    return [plural(p, 'project'), plural(n, 'node'), plural(d, 'domain')].join(' · ');
  }

  /** Personal first, filtered by the rule the switcher uses too. */
  protected readonly shown = computed(() => filterAccounts(this.accounts.accounts(), this.query()));

  // The list is loaded before the first render by app.config's initializer, so there is no
  // ngOnInit here: this screen and the shell's navigation read the same signal, and a second
  // fetch on arrival would only be a second chance for them to disagree.

  protected async choose(account: Account): Promise<void> {
    this.error.set(null);
    try {
      await this.accounts.select(account.id);
      // A suspended account has exactly one screen (C5), and its owner is the only person the
      // service let through to it.
      await this.router.navigateByUrl(account.suspended ? '/suspended' : '/projects');
    } catch (err) {
      this.error.set(apiErrorMessage(err));
    }
  }
}
