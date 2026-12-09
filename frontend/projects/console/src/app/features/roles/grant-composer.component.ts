import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Icon, Tooltip } from '@acme/shared';
import { ACTIONS, ANY, Grant, OBJECT_TYPES } from './roles.models';

/**
 * Composes the grants a role or a key holds (task 9.3).
 *
 * It offers only what the acting user holds. That is a convenience, not a control: the service
 * refuses a grant the writer does not hold whatever this renders, one grant at a time against a
 * single held grant. Offering less than the service would accept is safe; offering more would
 * produce a form that submits and is refused, which teaches people to distrust the form.
 *
 * The coverage test the service applies is deliberately an under-approximation — it will not
 * assemble two held grants to cover one proposed grant — so this mirrors that by comparing
 * against each held grant separately rather than against their union.
 */
@Component({
  selector: 'app-grant-composer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, Icon, Tooltip],
  template: `
    <div class="kit-table-scroll">
      <table class="kit-table" style="--table-min: 28rem">
        <colgroup>
          <col style="width: 14rem" />
          <col />
          <col class="actions-1" />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">Applies to</th>
            <th scope="col">Action</th>
            <th scope="col"><span class="visually-hidden">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          @for (g of grants(); track $index) {
            <tr>
              <!-- The scope in one column: the type and the object on one line, and under it whether it reaches
                   what that object contains (moot for the whole account). -->
              <td class="kit-clip-lines">
                <span [appTooltip]="label(g.type) + (g.objectId ? ' ' + g.objectId : '')">
                  {{ label(g.type) }}
                  @if (g.objectId) { <span class="kit-mono">{{ g.objectId }}</span> } @else if (g.type !== '*') { <span class="kit-hint">any</span> }
                </span>
                @if (g.type !== '*') {
                  <span class="kit-hint">{{ g.inheritable ? 'and what it contains' : 'only itself' }}</span>
                }
              </td>
              <td class="kit-clip" [appTooltip]="actionLabel(g.action)">{{ actionLabel(g.action) }}</td>
              <td class="row-actions">
                <button type="button" class="icon-btn danger" aria-label="Remove grant" appTooltip="Remove grant" (click)="remove($index)">
                  <app-icon name="delete" />
                </button>
              </td>
            </tr>
          } @empty {
            <!-- A role with no grants confers nothing, which is a valid thing to save: it is how a
                 role is parked without deleting it. -->
            <tr><td colspan="3" class="kit-empty">No grants: this role confers nothing.</td></tr>
          }
        </tbody>
      </table>
    </div>

    <form class="add" (ngSubmit)="add()">
      <select [(ngModel)]="draftType" name="type" aria-label="Applies to">
        @for (t of types; track t.value) {
          <option [ngValue]="t.value">{{ t.label }}</option>
        }
      </select>
      <input name="objectId" [(ngModel)]="draftObjectId" placeholder="Object id (blank = any)" aria-label="Object id" autocomplete="off" />
      <select [(ngModel)]="draftAction" name="action" aria-label="Action">
        <option [ngValue]="''" disabled>Action…</option>
        @for (a of offeredActions(); track a.value) {
          <option [ngValue]="a.value">{{ a.label }}</option>
        }
      </select>
      <label class="kit-check">
        <input type="checkbox" name="inheritable" [(ngModel)]="draftInheritable" />
        Reaches contained
      </label>
      <button type="submit" [disabled]="!draftType() || !draftAction()">
        <app-icon name="plus" />
        Add grant
      </button>
    </form>
  `,
  styles: [
    `
      .add {
        display: grid;
        grid-template-columns: minmax(9rem, 1fr) minmax(9rem, 1fr) minmax(11rem, 1.4fr) auto auto;
        align-items: center;
        gap: var(--space-2);
        margin-top: var(--space-3);
        padding: var(--space-3);
        background: var(--color-surface-sunken);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-m);
      }
      .add select { width: 100%; }
      @media (max-width: 48rem) {
        .add { grid-template-columns: 1fr; }
      }
    `,
  ],
})
export class GrantComposerComponent {
  /** The grants being composed. Two-way, so the parent saves what is on screen. */
  readonly grants = model.required<Grant[]>();

  /**
   * What the acting user holds, so the composer offers no more than that. Empty means "offer
   * everything" — which is right for an unrestricted writer, who holds everything in the account.
   */
  readonly held = input<string[]>([]);

  protected readonly types = OBJECT_TYPES;

  protected readonly draftType = model<string>(ANY);
  protected readonly draftObjectId = model<string>('');
  protected readonly draftAction = model<string>('');
  protected readonly draftInheritable = model<boolean>(true);

  /**
   * The actions on offer: those the writer holds, or all of them for a writer who holds
   * everything. A writer holding a wildcard action is offered the wildcard.
   */
  protected readonly offeredActions = computed(() => {
    const held = this.held();
    if (held.length === 0 || held.includes(ANY)) return ACTIONS;
    return ACTIONS.filter((a) => a.value === ANY || held.includes(a.value));
  });

  protected label(type: string): string {
    return OBJECT_TYPES.find((t) => t.value === type)?.label ?? type;
  }

  protected actionLabel(action: string): string {
    return ACTIONS.find((a) => a.value === action)?.label ?? action;
  }

  protected add(): void {
    const id = this.draftObjectId().trim();
    this.grants.update((gs) => [
      ...gs,
      {
        type: this.draftType(),
        objectId: id === '' ? null : id,
        action: this.draftAction(),
        inheritable: this.draftInheritable(),
      },
    ]);
    this.draftObjectId.set('');
    this.draftAction.set('');
  }

  protected remove(i: number): void {
    this.grants.update((gs) => gs.filter((_, n) => n !== i));
  }
}
