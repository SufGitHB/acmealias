import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Account, Dialogs, Icon } from '@acme/shared';
import { AccountsService } from './accounts.service';
import { openCheckout } from './checkout.modal';

/**
 * A suspended team account: the balance, and the way to fix it. Nothing else (tasks 6.6, 6.7,
 * design C5).
 *
 * Not the console in read-only. A read-only console has to answer, screen by screen, what
 * read-only means for every control — a second permission model running beside the real one, in
 * a state nobody exercises. And the screen has one job: an owner arriving here wants to know
 * what it costs to make the account work again, and everything else on the page is in the way of
 * that.
 *
 * A member sees a different sentence from the owner, and neither of them is "you do not have
 * permission" (task 6.7, design C11). The account is what is broken; nobody's rights are.
 * A member cannot normally get here at all — the service refuses to select a suspended account
 * for anyone but the owner — so this branch is what a stale tab renders after a balance runs out
 * underneath it.
 *
 * The two suspensions read differently on purpose (C6): paying lifts one of them and not the
 * other, so the reason comes from the service rather than being inferred from the balance.
 */
@Component({
  selector: 'app-suspended',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    @if (account(); as a) {
      <section class="kit-card susp">
        <span class="kit-pill warn">Suspended</span>
        <h1>{{ a.name }}</h1>
        <p class="kit-hint">{{ a.suspendedReason || 'This account is not usable.' }}</p>

        <p class="balance">{{ a.credits }} <span class="kit-hint">EUR</span></p>

        @if (a.owner) {
          <button type="button" class="primary" (click)="addCredit(a)"><app-icon name="wallet" />Add credit</button>
          <p class="kit-hint">Nothing was deleted. It works again once the balance is above zero.</p>
        } @else {
          <!-- Not "you do not have permission" (task 6.7): the account is what is broken. -->
          <p class="kit-hint">Only the account's owner can restore it, by adding credit.</p>
        }
      </section>
    }
  `,
  styles: [
    `
      .susp {
        max-width: 30rem;
        margin: var(--space-7) auto;
        text-align: center;
      }
      h1 {
        margin: var(--space-3) 0 var(--space-1);
      }
      .balance {
        margin: var(--space-5) 0;
        font-size: 2rem;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .kit-hint:last-child {
        margin-top: var(--space-3);
      }
    `,
  ],
})
export class SuspendedComponent {
  private readonly accounts = inject(AccountsService);
  private readonly dialogs = inject(Dialogs);
  private readonly router = inject(Router);

  protected readonly account = computed(() => this.accounts.current());

  protected addCredit(account: Account): void {
    void openCheckout(this.dialogs, { mode: 'credit', account }).closed.then((after) => {
      // Usable again without a new session (task 4.6): the list has been reloaded by the time
      // this fires, so the shell's navigation is already back and this screen has nothing left
      // to say.
      if (after && !after.suspended) void this.router.navigateByUrl('/projects');
    });
  }
}
