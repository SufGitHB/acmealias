import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Tooltip } from './tooltip';

/** The part of an API key the status pill reads. Structural, so the kit does not import the models. */
export interface KeyStatusLike {
  disabledAt: string | null;
  active: boolean;
}

/**
 * <app-key-status [key]="k" />: a key's state as a tone pill. Revoked wins over expired: a revoked
 * key is one somebody turned off, which matters more than that its date has also passed. Revoked is
 * neutral, not an alarm: it was done on purpose, and there is nothing left to fix.
 */
@Component({
  selector: 'app-key-status',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="kit-pill" [class.ok]="state() === 'active'">{{ state() }}</span>`,
})
export class KeyStatus {
  readonly key = input.required<KeyStatusLike>();
  protected readonly state = computed(() => {
    const k = this.key();
    return k.disabledAt ? 'revoked' : k.active ? 'active' : 'expired';
  });
}

/** The part of an API key the restrictions cell reads. */
export interface KeyRestrictionsLike {
  restrictToNodes?: boolean;
  networks: string[];
  lastRefusedIp?: string | null;
  lastRefusedAt?: string | null;
}

/**
 * <app-key-restrictions [key]="k" />: where a key may be used from, as small neutral pills ("Nodes"
 * for the project-nodes switch, one per CIDR), or "Any address".
 *
 * The address we last REFUSED is shown under them when there is one. Behind NAT or an egress gateway
 * it is not the address configured on the node, and without it the operator has a key that looks
 * correctly configured and refuses everything (design K5). A key never refused says nothing.
 */
@Component({
  selector: 'app-key-restrictions',
  imports: [DatePipe, Tooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="pills">
      @if (key().restrictToNodes) {
        <span class="kit-pill" appTooltip="Only from this project's node addresses, including nodes added later">Nodes</span>
      }
      @for (n of key().networks; track n) {
        <span class="kit-pill kit-mono">{{ n }}</span>
      }
      @if (!key().restrictToNodes && !key().networks.length) {
        <span class="kit-hint">Any address</span>
      }
    </span>
    @if (key().lastRefusedIp) {
      <span class="refused" appTooltip="The address the request arrived from, which is not always the one on the node">
        Refused from <span class="kit-mono">{{ key().lastRefusedIp }}</span>
        @if (key().lastRefusedAt) {
          · {{ key().lastRefusedAt | date: 'medium' }}
        }
      </span>
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: var(--space-1); }
    .pills { display: flex; flex-wrap: wrap; gap: var(--space-1); }
    .refused { font-size: var(--font-size-xs); color: var(--tone-warn); }
  `,
})
export class KeyRestrictions {
  readonly key = input.required<KeyRestrictionsLike>();
}
