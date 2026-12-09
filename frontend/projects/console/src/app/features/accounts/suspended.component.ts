import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AccountsService } from './accounts.service';

/**
 * A suspended team account: a plain notice, and nothing else (tasks 6.6, 6.7).
 *
 * Not the console in read-only. A read-only console has to answer, screen by screen, what
 * read-only means for every control — a second permission model running beside the real one, in
 * a state nobody exercises.
 *
 * The sentence is not "you do not have permission" (task 6.7, design C11): the account is what is
 * stopped, and nobody's rights are short. Nothing a member does lifts a suspension — the operator
 * of the service set it — so there is no button, only the way back to the picker. The service
 * refuses to select a suspended account, so this is what a tab renders when the suspension lands
 * underneath it.
 */
@Component({
  selector: 'app-suspended',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    @if (account(); as a) {
      <section class="kit-card susp">
        <span class="kit-pill warn">Suspended</span>
        <h1>{{ a.name }}</h1>
        <p class="kit-hint">Suspended by the operator of this service.</p>
        <a routerLink="/accounts">Other accounts</a>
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
    `,
  ],
})
export class SuspendedComponent {
  private readonly accounts = inject(AccountsService);

  protected readonly account = computed(() => this.accounts.current());
}
