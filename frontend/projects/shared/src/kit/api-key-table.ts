import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { KeyRestrictions, KeyRestrictionsLike, KeyStatus, KeyStatusLike } from './api-key-cells';
import { Icon } from './icon';
import { Tooltip } from './tooltip';
import { roleLabel } from './role-label';

/** The part of an API key a row of the key table reads. Structural, so the kit does not import the models. */
export interface ApiKeyRowLike extends KeyStatusLike, KeyRestrictionsLike {
  id: string;
  identifier: string;
  note: string;
  lastUsedAt: string | null;
  expiresAt: string | null;
  roleName?: string | null;
  grants?: { summary?: string }[];
}

/**
 * <app-api-key-table [keys]="ks" (rotate)="…" (revoke)="…" />: the key list, one table for both kinds
 * (a project's keys and the account's system keys), so the two read the same.
 *
 * Revoked keys are history, not inventory: they sit last, collapsed under "Revoked (N)" below the
 * live ones, with no actions (a revoked key has nothing to revoke, and rotating one would mint a new
 * ACTIVE key from a credential somebody turned off). Both tables share one colgroup, so opening the
 * revoked list moves no column.
 */
@Component({
  selector: 'app-api-key-table',
  imports: [DatePipe, NgTemplateOutlet, Icon, KeyRestrictions, KeyStatus, Tooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-template #cols>
      <colgroup>
        <col />
        @if (showRole()) {
          <col style="width: 10rem" />
        }
        <col style="width: 13rem" />
        <col style="width: 13rem" />
        <col class="actions" />
      </colgroup>
    </ng-template>

    <ng-template #head>
      <thead>
        <tr>
          <th scope="col">Key</th>
          @if (showRole()) {
            <th scope="col">Role</th>
          }
          <th scope="col">Restrictions</th>
          <th scope="col">Status</th>
          <th scope="col"><span class="visually-hidden">Actions</span></th>
        </tr>
      </thead>
    </ng-template>

    <ng-template #row let-k>
      <tr [class.inactive]="!k.active">
        <!-- The identifier, the one PUBLIC value a client needs (its HTTP Basic username); never a
             fragment of the secret. The note is what a person recognises a key by. -->
        <td class="kit-clip">
          <span [appTooltip]="k.note">{{ k.note || 'No note' }}</span>
          <span class="kit-mono kit-hint" [appTooltip]="k.identifier">{{ k.identifier }}</span>
        </td>
        @if (showRole()) {
          <td data-label="Role">
            @if (k.roleName) {
              <span class="kit-pill role-pill" [appTooltip]="k.roleName">{{ roleLabel(k.roleName) }}</span>
            } @else if (k.grants?.length) {
              <!-- A key made before there were two kinds, holding its own grants. It still works and
                   is shown as it is. -->
              <span class="kit-hint" [appTooltip]="grantSummary(k)">Own grants</span>
            } @else {
              <span class="kit-hint">None</span>
            }
          </td>
        }
        <td data-label="Restrictions"><app-key-restrictions [key]="k" /></td>
        <td data-label="Status">
          <span class="kit-clip-lines">
            <span><app-key-status [key]="k" /></span>
            <!-- When it was last used, and for a key still in force when it stops. A revoked key says
                 when it was revoked: its expiry is moot, and "Never used" is not what it is now. -->
            @if (k.disabledAt) {
              <span class="kit-hint" [appTooltip]="'Revoked ' + (k.disabledAt | date: 'medium') + (k.lastUsedAt ? ' · last used ' + (k.lastUsedAt | date: 'medium') : '')">{{ k.disabledAt | date: 'MMM d' }}</span>
            } @else {
              <span class="kit-hint" [appTooltip]="k.lastUsedAt ? 'Last used ' + (k.lastUsedAt | date: 'medium') : null">
                {{ k.lastUsedAt ? 'Used ' + (k.lastUsedAt | date: 'MMM d') : 'Never used' }} · expires {{ k.expiresAt ? (k.expiresAt | date: 'MMM d, y') : 'never' }}
              </span>
            }
          </span>
        </td>
        <!-- Icons, with the words in the tooltip and the aria-label. Nothing on a revoked key. -->
        <td class="row-actions">
          @if (!k.disabledAt) {
            <button type="button" class="icon-btn" [disabled]="!canWrite()"
              [appTooltip]="canWrite() ? 'Rotate' : disabledReason()" [attr.aria-label]="'Rotate key ' + k.identifier" (click)="rotate.emit(k)">
              <app-icon name="rotate-key" />
            </button>
            <button type="button" class="icon-btn danger" [disabled]="!canWrite()"
              [appTooltip]="canWrite() ? 'Revoke' : disabledReason()" [attr.aria-label]="'Revoke key ' + k.identifier" (click)="revoke.emit(k)">
              <app-icon name="delete" />
            </button>
          }
        </td>
      </tr>
    </ng-template>

    <div class="kit-table-scroll">
      <table class="kit-table kit-table-stack stack-actions-top" [style.--table-min]="showRole() ? '44rem' : '36rem'">
        <ng-container *ngTemplateOutlet="cols" />
        <ng-container *ngTemplateOutlet="head" />
        <tbody>
          @for (k of live(); track k.id) {
            <ng-container *ngTemplateOutlet="row; context: { $implicit: k }" />
          } @empty {
            <tr><td class="kit-empty" [attr.colspan]="colCount()">{{ revoked().length ? 'No active keys.' : empty() }}</td></tr>
          }
        </tbody>
      </table>
    </div>

    @if (revoked().length) {
      <details class="kit-details revoked">
        <summary>Revoked ({{ revoked().length }})</summary>
        <div class="kit-table-scroll">
          <table class="kit-table kit-table-stack stack-actions-top" [style.--table-min]="showRole() ? '44rem' : '36rem'">
            <ng-container *ngTemplateOutlet="cols" />
            <ng-container *ngTemplateOutlet="head" />
            <tbody>
              @for (k of revoked(); track k.id) {
                <ng-container *ngTemplateOutlet="row; context: { $implicit: k }" />
              }
            </tbody>
          </table>
        </div>
      </details>
    }
  `,
  styles: `
    :host { display: block; }
    .kit-clip-lines { display: block; min-width: 0; }
    .role-pill { display: inline-block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; vertical-align: middle; }
    tr.inactive td:not(.row-actions) { opacity: 0.6; }
    /* The revoked list is the card's last band: edge to edge, its summary aligned with the cells. */
    details.revoked { border: 0; border-top: 1px solid var(--color-border); border-radius: 0; background: var(--color-surface-sunken); }
    details.revoked > summary { padding: var(--space-2) var(--space-4); font-size: var(--font-size-s); color: var(--color-text-muted); }
    details.revoked > :not(summary) { padding: 0; }
    details.revoked thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    details.revoked table { background: var(--color-surface); }
  `,
})
export class ApiKeyTable {
  readonly keys = input.required<ApiKeyRowLike[]>();
  /** System keys hold a role; project keys do not. */
  readonly showRole = input(false);
  readonly canWrite = input(true);
  /** The tooltip of a disabled action. */
  readonly disabledReason = input('');
  readonly empty = input('No keys yet.');

  readonly rotate = output<ApiKeyRowLike>();
  readonly revoke = output<ApiKeyRowLike>();

  protected readonly roleLabel = roleLabel;
  protected readonly colCount = computed(() => (this.showRole() ? 5 : 4));
  /** Active first, then expired; each group keeps the service's order. */
  protected readonly live = computed(() => {
    const ks = this.keys().filter((k) => !k.disabledAt);
    return [...ks.filter((k) => k.active), ...ks.filter((k) => !k.active)];
  });
  protected readonly revoked = computed(() => this.keys().filter((k) => !!k.disabledAt));

  protected grantSummary(k: ApiKeyRowLike): string {
    return (k.grants ?? []).map((g) => g.summary ?? '').filter(Boolean).join('; ');
  }
}
