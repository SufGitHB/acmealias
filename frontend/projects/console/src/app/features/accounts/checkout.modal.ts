import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Account, DIALOG_DATA, DerivedSlug, DialogRef, Dialogs, Field, MARKETING_SITE, SessionService, apiErrorMessage,
} from '@acme/shared';
import { AccountsService } from './accounts.service';

/**
 * Which of the two checkouts this is.
 *
 * `buy` creates a team account and funds it in one act; `credit` adds to one that exists. They
 * are one dialog because they are one flow with one step's difference — the same amounts, the
 * same refusals, the same balance afterwards — and because the second is what the first becomes
 * on the day the account lapses.
 */
export interface CheckoutData {
  mode: 'buy' | 'credit';
  /** The account being credited. Absent in `buy`, where it does not exist yet. */
  account?: Account;
}

/**
 * Checkout: choose an amount, pay, come back with the balance (task 6.8).
 *
 * The POST happens HERE rather than in the screen behind it, which is the pattern every dialog
 * in this console follows for one reason: the failures that actually happen — a slug already
 * taken, a deployment with account creation switched off, an account somebody else has since
 * transferred away — have to land next to the fields, with what was typed still in place.
 *
 * There is no "no payment will be taken" banner and that is deliberate (task 5.5). What makes
 * this safe is that there is no processor behind it, not a notice that would have to be deleted
 * the day there is one — and a screen carrying such a notice is not the screen that ships.
 *
 * The amounts are fetched rather than written here, from the same list the service validates
 * against (design C8), so this cannot offer a button the API refuses.
 */
@Component({
  selector: 'app-checkout-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, Field],
  template: `
    <!--
      ABOVE the form, not beside the button: the credit is real and no money moves, and somebody
      has to know that BEFORE they fill in the form, not after. It links out rather than explaining
      here. And it exists only where there is something to warn about: a deployment that asks for
      no money has no such form, and a notice that nothing is charged, on a screen that mentions no
      price, raises the question it answers.
    -->
    @if (monetized()) {
      <p class="kit-msg warn">
        <strong>Payment is not live.</strong> Nothing is charged; the credit is real.
        <a [href]="about" target="_blank" rel="noopener">Other ways to support this</a>.
      </p>
    }

    <form class="kit-form" (ngSubmit)="save()">
      @if (data.mode === 'buy') {
        <!--
          Name first and the slug derived from it, the same way New project does it: somebody
          creating a team account knows what the team is called; the URL-safe spelling is a
          consequence. DerivedSlug and not NameSlugModalComponent itself: this dialog also carries an
          amount, and it POSTs to /accounts with it, which the shared modal has no concept of.
        -->
        <app-field label="Name">
          <input name="name" [ngModel]="pair.name" (ngModelChange)="pair.setName($event)" required autocomplete="off" />
        </app-field>
        <app-field label="Slug" hint="Lower case, digits and hyphens." [error]="error()">
          <input
            name="slug"
            class="kit-mono"
            [ngModel]="pair.slug"
            (ngModelChange)="pair.setSlug($event)"
            required
            pattern="[a-z0-9-]+"
            autocomplete="off"
          />
        </app-field>
      } @else {
        <p>{{ data.account?.name }} has {{ data.account?.credits }} {{ currency() }}. Credit takes effect immediately.</p>
      }

      @if (monetized()) {
        <div class="kit-seg" role="radiogroup" aria-label="Amount">
          @for (a of amounts(); track a) {
            <label><input type="radio" name="amount" [value]="a" [(ngModel)]="amount" /> {{ a }} {{ currency() }}</label>
          }
        </div>
      }

      <!-- In buy mode the service's refusal sits on the slug field; here it has no field to sit on. -->
      @if (data.mode !== 'buy' && error(); as msg) {
        <p class="kit-msg bad">{{ msg }}</p>
      }

      <!-- Submit lives in the form so Enter works. -->
      <footer class="kit-dialog-foot">
        <button type="button" (click)="ref.close()">Cancel</button>
        <button type="submit" class="primary" [disabled]="!ready() || saving()">
          {{ saving() ? 'Working…' : okLabel() }}
        </button>
      </footer>
    </form>
  `,
  styles: [
    `
      .kit-form {
        max-width: none;
      }
      .kit-dialog-foot {
        margin-top: var(--space-2);
      }
    `,
  ],
})
export class CheckoutModalComponent implements OnInit {
  /** The site explains what "not live" means; a modal is not the place for three paragraphs. */
  protected readonly about = MARKETING_SITE + '/about';

  private readonly accounts = inject(AccountsService);
  private readonly session = inject(SessionService);
  readonly ref = inject(DialogRef<Account>);
  readonly data = inject(DIALOG_DATA) as CheckoutData;

  protected readonly amounts = signal<number[]>([]);
  protected readonly currency = signal('EUR');
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly pair = new DerivedSlug();
  protected amount: number | null = null;

  async ngOnInit(): Promise<void> {
    try {
      const offer = await this.accounts.offer();
      this.amounts.set(offer.amounts);
      this.currency.set(offer.currency);
      // Preselected rather than left blank: every amount is a valid answer and the smallest is
      // the one a person choosing nothing in particular means.
      this.amount = offer.amounts[0] ?? null;
    } catch (err) {
      this.error.set(apiErrorMessage(err));
    }
  }

  /**
   * Whether this deployment charges for anything, from /me.
   *
   * The dialog keeps BOTH shapes rather than losing the paid one: the credit machinery underneath
   * is intact, and this is the screen a deployment that turns the switch on gets back.
   */
  protected readonly monetized = computed(() => this.session.me()?.monetized ?? false);

  /**
   * What the primary button says.
   *
   * `Create` and not `Buy now` where nothing is charged, and the distinction is not decoration: a
   * button that says Buy is a promise about what happens next, and on this deployment what happens
   * next is that an account exists.
   */
  protected readonly okLabel = computed(() => {
    if (this.data.mode === 'credit') return 'Add credit';
    return this.monetized() ? 'Buy now' : 'Create';
  });

  protected ready(): boolean {
    // The amount is only a requirement where it is a question. Unmonetized, the service ignores
    // whatever is sent (createAccount zeroes it), so demanding one here would be the console
    // enforcing a rule the service has stopped having.
    if (this.monetized() && this.amount === null) return false;
    return this.data.mode === 'credit' || this.pair.complete;
  }

  protected async save(): Promise<void> {
    if (!this.ready() || this.saving()) return;
    this.saving.set(true);
    this.error.set(null);
    try {
      const account =
        this.data.mode === 'buy'
          ? await this.accounts.buy(this.pair.slug, this.pair.name, this.amount as number)
          : await this.accounts.checkout(this.data.account!.id, this.amount as number);
      // The account comes back through `closed` so the caller can show the new balance without
      // reloading the page — the balance is the one thing the person was here for.
      this.ref.close(account);
    } catch (err) {
      this.saving.set(false);
      this.error.set(apiErrorMessage(err));
    }
  }
}

/**
 * Opens checkout. `closed` settles with the funded account, or undefined if it was cancelled.
 *
 * `monetized` is a PARAMETER and not read from the session here: the title is set when the dialog
 * is opened, from outside any component, and the caller that opens a `buy` dialog — the team-account
 * screen — has the answer in hand because its own button is labelled from it. Defaulted to false so
 * the `credit` callers, whose title does not depend on it, say nothing about money they do not mean.
 *
 * It was `nzMaskClosable: false`. The kit's dialog is dismissible as a whole or not at all, and a
 * checkout must stay cancellable, so a click outside now cancels too.
 */
export function openCheckout(dialogs: Dialogs, data: CheckoutData, monetized = false): DialogRef<Account> {
  return dialogs.open<CheckoutModalComponent, CheckoutData, Account>(CheckoutModalComponent, {
    // "Buy a team account" is a claim about what pressing the button does. Where nothing is
    // charged it does not buy anything, and the heading of the dialog is the first place somebody
    // reads what they are about to do.
    title: data.mode !== 'buy' ? 'Add credit' : monetized ? 'Buy a team account' : 'Create a team account',
    data,
    width: '30rem',
  });
}
