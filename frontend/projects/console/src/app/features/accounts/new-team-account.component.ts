import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { Dialogs, Icon, InfoBoxComponent, NOT_IN_PERSONAL_ACCOUNT, PageHeaderComponent, SessionService } from '@acme/shared';
import { openCheckout } from './checkout.modal';

/**
 * What a team account is, and a way to create one (tasks 6.1c, 6.2b, design C12).
 *
 * ONE room with several doors: "Add a team account" in the account switcher, on the picker, and in
 * a personal account's settings all arrive here.
 *
 * It is outside the account guard. Buying an account needs no account selected — it is one of
 * the things reachable from the picker (design P19), and it is how a user with only their
 * personal account gets a second one.
 *
 * It says what a team account is for before the button, in three rows rather than paragraphs: a
 * team account is not a bigger personal account, it is a different object with people in it (C1).
 * The two kinds differ in collaboration and in nothing else worth a sentence here.
 */
@Component({
  selector: 'app-new-team-account',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, PageHeaderComponent, InfoBoxComponent],
  template: `
    <app-page-header title="Add a team account" subtitle="Work on shared projects with other people." />

    <div class="up">
      @if (from()) {
        <!--
          Somebody followed a link to a screen a personal account does not have. The sentence is
          NOT the permissions one (design C11, task 6.4): being told your permissions are short
          would send the owner of an account of one looking for whoever can widen them, and there
          is nobody — the remedy is a different kind of account, which is the page they are on.
        -->
        <app-info-box key="team-only" [heading]="NOT_IN_PERSONAL_ACCOUNT" [body]="asked" />
        <ng-template #asked>
          <code>{{ from() }}</code> belongs to a team account.
        </ng-template>
      }

      <ul class="kit-card rows">
        <li><app-icon name="team" /><strong>People</strong><span class="kit-hint">Members you invite</span></li>
        <li><app-icon name="safety-certificate" /><strong>Roles</strong><span class="kit-hint">What each may do</span></li>
        <li><app-icon name="projects" /><strong>Projects</strong><span class="kit-hint">Owned by the team</span></li>
        <!--
          THE CREDITS ROW IS BEHIND THE SWITCH, not deleted. A deployment that charges has to
          explain the balance where somebody acquires one; a deployment that charges nobody must
          not describe a limit it does not apply.
        -->
        @if (monetized()) {
          <li><app-icon name="wallet" /><strong>Credits</strong><span class="kit-hint">Works while the balance is above zero</span></li>
        }
      </ul>

      <!--
        Creating IS the whole act (design C1): there is no unfunded team account to make first, so
        this button is the only way one comes into existence. It opens the dialog that asks for the
        name. No cart off the monetized path: a trolley promises that the next screen asks for
        money, and the next screen asks for a name.
      -->
      <button type="button" class="primary" (click)="buy()">
        @if (monetized()) {
          <app-icon name="shopping-cart" />Buy now
        } @else {
          Create team account
        }
      </button>
    </div>
  `,
  styles: [
    `
      .up {
        max-width: 36rem;
      }
      app-info-box {
        margin-block-end: var(--space-4);
      }
      .rows {
        display: grid;
        grid-template-columns: auto auto 1fr;
        align-items: center;
        gap: var(--space-3) var(--space-3);
        margin: 0 0 var(--space-5);
        list-style: none;
      }
      .rows li {
        display: contents;
      }
      .rows app-icon {
        color: var(--color-primary-text);
      }
      .rows strong {
        font-weight: 500;
      }
    `,
  ],
})
export class NewTeamAccountComponent {
  private readonly dialogs = inject(Dialogs);
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);

  /**
   * Whether this deployment charges for anything, from /me.
   *
   * Everything about money on this screen hangs off it — the Credits row, the word on the button,
   * the trolley. Not deleted, because the credit machinery
   * underneath is intact and this screen is what a deployment that turns the switch on needs to
   * have kept.
   *
   * It defaults to FALSE while /me is still loading, which is the safe direction: a screen that
   * flickers "Buy now" on a service that charges nobody is worse than one that says Create and
   * gains a price a moment later, because only the first one is a claim about money.
   */
  protected readonly monetized = computed(() => this.session.me()?.monetized ?? false);

  /**
   * The screen somebody asked for and did not get, when a guard sent them here. Bound from the
   * query string by the router's component-input binding; absent when they came by the
   * switcher or the picker, which is the ordinary way in.
   */
  readonly from = input<string | undefined>();

  protected readonly NOT_IN_PERSONAL_ACCOUNT = NOT_IN_PERSONAL_ACCOUNT;

  protected buy(): void {
    void openCheckout(this.dialogs, { mode: 'buy' }, this.monetized()).closed.then((created) => {
      // The service selects a freshly bought account for its owner, so the honest next screen is
      // the account itself rather than this one with a message on it.
      if (created) void this.router.navigateByUrl('/projects');
    });
  }
}
