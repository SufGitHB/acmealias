import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Icon, SessionService } from '@acme/shared';

/**
 * Signed in through the staff application, and not staff (staff-activity D11): who this is, the
 * groups the identity provider sent, the groups that are needed, and sign-out. Two rows of pills are
 * the whole diagnosis of a wrong groups claim — compare them — so there is no paragraph.
 */
@Component({
  selector: 'app-refusal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <section class="refusal" aria-labelledby="refusal-title">
      <app-icon name="shield" class="mark" />
      <h1 id="refusal-title">Not a staff account</h1>
      <dl>
        <dt>{{ name() }}</dt>
        <dd>
          @for (g of groups(); track g) { <span class="kit-pill">{{ g }}</span> } @empty { <span class="kit-hint">no groups</span> }
        </dd>
        <dt>Needs</dt>
        <dd>
          @for (g of needed(); track g) { <span class="kit-pill info">{{ g }}</span> } @empty { <span class="kit-hint">no admin group configured</span> }
        </dd>
      </dl>
      <button type="button" class="primary" (click)="session.signOut()"><app-icon name="logout" />Sign out</button>
    </section>
  `,
  styles: `
    .refusal { max-width: 34rem; margin: max(6vh, 2rem) auto; display: grid; justify-items: center; gap: var(--space-4); text-align: center; }
    .mark { font-size: 2.5rem; color: var(--color-primary-text); }
    h1 { margin: 0; font-size: 1.5rem; }
    dl { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: var(--space-2) var(--space-3); margin: 0; align-items: center; text-align: left; }
    dt { color: var(--color-text-muted); font-size: var(--font-size-s); text-align: right; }
    dd { margin: 0; display: flex; flex-wrap: wrap; gap: var(--space-1); }
  `,
})
export class RefusalComponent {
  protected readonly session = inject(SessionService);
  protected readonly name = computed(() => this.session.me()?.displayName ?? '');
  protected readonly groups = computed(() => this.session.me()?.groups ?? []);
  protected readonly needed = computed(() => this.session.me()?.adminGroups ?? []);
}
