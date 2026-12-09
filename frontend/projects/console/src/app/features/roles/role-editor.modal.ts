import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ApiService, DIALOG_DATA, DialogRef, Dialogs, Field, HelpHintComponent, apiErrorMessage, roleLabel } from '@acme/shared';
import { GrantComposerComponent } from './grant-composer.component';
import { Grant, Role } from './roles.models';

interface RoleEditorData {
  /** The role being edited, or null to create one. */
  role: Role | null;
  /** The actions the acting user holds, so the composer offers no more than that. */
  held: string[];
}

/**
 * Creating and editing a role, in a dialog with room to work in.
 *
 * It is a modal rather than a form under the table because composing grants is not filling in two
 * fields — it is deciding what a set of people will be able to do, one row at a time, against a
 * list of what you hold yourself. That deserves the width and the undivided attention, and it keeps
 * the table above readable while you do it.
 *
 * Grants are replaced wholesale on save, which is the contract the screen shows: "these are the
 * grants", not "these are some more grants". A merge would need a stable identity per grant and an
 * intent for the rows the caller did not mention, and neither is obvious enough to guess.
 */
@Component({
  selector: 'app-role-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, Field, HelpHintComponent, GrantComposerComponent],
  template: `
    <!-- Its own form, not wrapping the composer: the composer is a form too (Enter adds a grant),
         and forms do not nest. The save button reaches this one through its form attribute. -->
    <form id="role-editor-form" class="fields" (ngSubmit)="save()">
      <app-field label="Name" hint="Unique in this account; shown in the audit log.">
        <input name="name" [(ngModel)]="name" placeholder="operators" required autocomplete="off" />
      </app-field>
      <app-field label="Description" [optional]="true">
        <input name="description" [(ngModel)]="description" placeholder="Manage inventory in staging" autocomplete="off" />
      </app-field>
    </form>

    <h3>
      Grants
      <app-help-hint
        heading="Grants"
        [paragraphs]="[
          'Each row is one permission: what it applies to, which object, and what may be done. A grant that reaches contained objects covers everything beneath the one it names: a project grant reaches that project’s load balancers, nodes and domains.',
          'You can only grant what you hold yourself, and only from a single grant of your own: holding two load balancers separately does not let you grant the project containing them, because tomorrow that project may contain a third.'
        ]"
      />
    </h3>

    <app-grant-composer [(grants)]="grants" [held]="data.held" />

    @if (error(); as e) {
      <p class="kit-msg bad" role="alert">{{ e }}</p>
    }

    <footer class="kit-dialog-foot">
      <button type="button" (click)="close()">Cancel</button>
      <button type="submit" form="role-editor-form" class="primary" [disabled]="!name() || saving()">
        {{ saving() ? 'Saving…' : data.role ? 'Save role' : 'Create role' }}
      </button>
    </footer>
  `,
  styles: [
    `
      .fields {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
        gap: var(--space-4);
      }
      h3 {
        font-size: var(--font-size-m);
        margin: var(--space-5) 0 var(--space-2);
      }
      .kit-msg {
        margin-top: var(--space-3);
      }
    `,
  ],
})
export class RoleEditorModalComponent {
  protected readonly data = inject(DIALOG_DATA) as RoleEditorData;
  private readonly ref = inject(DialogRef<boolean>);
  private readonly api = inject(ApiService);

  protected readonly name = signal(this.data.role?.name ?? '');
  protected readonly description = signal(this.data.role?.description ?? '');
  protected readonly grants = signal<Grant[]>([...(this.data.role?.grants ?? [])]);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly editing = computed(() => this.data.role !== null);

  protected close(): void {
    this.ref.close(false);
  }

  protected async save(): Promise<void> {
    if (!this.name() || this.saving()) return;
    this.saving.set(true);
    this.error.set(null);
    const body = { name: this.name(), description: this.description(), grants: this.grants() };
    try {
      if (this.data.role) {
        await firstValueFrom(this.api.put<Role>(`/roles/${this.data.role.id}`, body));
      } else {
        await firstValueFrom(this.api.post<Role>('/roles', body));
      }
      this.ref.close(true);
    } catch (err) {
      // The dialog stays open on a refusal: the message names the grant that was
      // not covered, and closing would take the composed grants away with it.
      this.error.set(apiErrorMessage(err));
    } finally {
      this.saving.set(false);
    }
  }
}

/** Opens the editor. `closed` resolves true when a role was written. */
export function openRoleEditor(dialogs: Dialogs, data: RoleEditorData): DialogRef<boolean> {
  return dialogs.open<RoleEditorModalComponent, RoleEditorData, boolean>(RoleEditorModalComponent, {
    title: data.role ? `Edit ${roleLabel(data.role.name)}` : 'New role',
    data,
    // Wide, because a grant is five fields across and reading a list of them
    // wrapped over two lines each is how a permission gets misread.
    width: '56rem',
  });
}
