import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ApiService, DIALOG_DATA, DialogRef, Dialogs, DomainCreateRequest, DomainCreated, Field, HelpHintComponent, WILDCARD_NOTES,
  apiErrorMessage, wildcardOf, domainNameProblem, normalizeDomain,
} from '@acme/shared';

export interface DomainCreateData {
  projectId: string;
}

/**
 * 19.3 — the domain editor, as a modal.
 *
 * Client-side validation (`domainNameProblem`) mirrors the server's syntax rules and gives
 * as-you-type feedback; the server remains the authority (spec "Server remains the authority")
 * for the one rule the client cannot check — a wildcard sitting at a public suffix such as
 * `*.co.uk` — and for the "already covered by a wildcard" warning. Both are surfaced verbatim.
 *
 * The warnings are why this modal does not close on success: a domain can be created AND come
 * back with something the operator needs to read. Closing on 201 would throw that away, so the
 * dialog switches to a result state and the operator dismisses it themselves.
 */
@Component({
  selector: 'app-domain-editor',
  imports: [FormsModule, Field, HelpHintComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="kit-form" (ngSubmit)="submit()">
      <app-field label="Domain name" [error]="clientProblem()">
        <input
          [ngModel]="name"
          (ngModelChange)="onName($event)"
          name="name"
          placeholder="shop.example.com"
          autocomplete="off"
          required
        />
      </app-field>

      <div>
        <div class="wild">
          <label class="kit-check">
            <input type="checkbox" name="includeWildcard" [(ngModel)]="includeWildcard" />
            {{ wildcardLabel() }}
          </label>
          <!-- The reference text about what a wildcard covers, as a hint rather than three lines
               under the box. -->
          <app-help-hint heading="Wildcards" [paragraphs]="wildcardHelp" />
        </div>
        @if (absorbed()) {
          <p class="kit-hint absorbed">Your * moved to this box. The name and its wildcard share one delegation.</p>
        }
      </div>

      @if (serverError(); as msg) {
        <p class="kit-msg bad">{{ msg }}</p>
      }

      @if (warnings().length) {
        <div class="kit-msg warn">
          <ul class="warnings">
            @for (w of warnings(); track w) {
              <li>{{ w }}</li>
            }
          </ul>
        </div>
      }

      <footer class="kit-dialog-foot">
        @if (done()) {
          <button class="primary" type="button" (click)="ref.close(true)">Close</button>
        } @else {
          <button type="button" (click)="ref.close(false)">Cancel</button>
          <button class="primary" type="submit" [disabled]="submitting() || !name.trim() || !!clientProblem()">
            {{ submitting() ? 'Adding…' : 'Add domain' }}
          </button>
        }
      </footer>
    </form>
  `,
  styles: `
    .kit-form { max-width: none; }
    .kit-dialog-foot { margin-top: var(--space-2); }
    .wild { display: flex; align-items: center; }
    .absorbed { margin: var(--space-1) 0 0; }
    .kit-msg { margin: 0; }
    .warnings { margin: 0; padding-left: 1.1rem; }
  `,
})
export class DomainEditorComponent {
  private readonly api = inject(ApiService);
  readonly ref = inject(DialogRef<boolean>);
  readonly data = inject(DIALOG_DATA) as DomainCreateData;

  readonly wildcardHelp = [
    'A wildcard covers every host exactly one label under the domain, and needs its own address records in the DNS plan.',
    ...WILDCARD_NOTES,
  ];
  readonly submitting = signal(false);
  readonly serverError = signal<string | null>(null);
  readonly warnings = signal<string[]>([]);
  /** True once the domain exists — the form is then a result to read, not a form to fill. */
  readonly done = signal(false);

  name = '';
  /**
   * Off every time the dialog opens, and never remembered between openings (design B4): the
   * counterpart carries a wildcard address record over the customer's whole zone and a
   * certificate covering every host beneath the domain, and a pre-ticked box is not evidence
   * that anyone decided that.
   */
  includeWildcard = false;

  /** True when a pasted `*.` was moved into the checkbox, so the page can say it happened. */
  readonly absorbed = signal(false);

  /** Recomputed on every render off the live value — cheap, and never stale. */
  clientProblem(): string | null {
    return this.name.trim() ? domainNameProblem(this.name) : null;
  }

  /**
   * A pasted wildcard is ABSORBED, not refused.
   *
   * The field used to accept either form, and the checkbox added "the counterpart" — the wildcard
   * of a plain name, the apex of a wildcard. That is four inputs for three outcomes, because
   * `example.com` + checkbox and `*.example.com` + checkbox are the same request written two ways,
   * and the checkbox had to rename itself depending on what was typed to stay honest.
   *
   * So the field takes a plain name and the box means one thing. But refusing `*.example.com` would
   * be worst of all: it is exactly what somebody has in their certificate configuration and will
   * paste, and rejecting it teaches them the field is fussy at the moment they are trying to give
   * us the right answer. It is absorbed instead — the star moves to the checkbox, which ticks — and
   * `absorbed` makes the page SAY so, because silently rewriting what somebody typed is worse than
   * refusing it.
   *
   * WILDCARD-ONLY is what this gives up, and it is deliberate. The API still accepts a bare
   * `*.example.com`, so the CLI and a program can still ask for one; the console cannot, because
   * offering a third arrangement to save one `domains` row costs every customer a decision they do
   * not have the context to make. The two names share one alias and one CNAME, so the row is the
   * whole of what is saved.
   */
  onName(value: string): void {
    const normalized = normalizeDomain(value);
    if (normalized.startsWith('*.')) {
      this.name = value.replace(/^\s*\*\./, '');
      this.includeWildcard = true;
      this.absorbed.set(true);
      return;
    }
    this.name = value;
    if (!normalized) this.absorbed.set(false);
  }

  /** Names the exact name the box would add, so nobody has to work the option's effect out. */
  wildcardLabel(): string {
    const typed = normalizeDomain(this.name);
    if (!typed) return 'Also add the wildcard for this name';
    return `Also add the wildcard ${wildcardOf(typed)}`;
  }

  submit(): void {
    if (this.done() || this.submitting()) return;
    const problem = this.clientProblem();
    if (problem || !this.name.trim()) return;
    this.submitting.set(true);
    this.serverError.set(null);
    this.warnings.set([]);
    // Only the name and, when it is asked for, the flag: the service assigns the alias label,
    // and a request carrying anything else is refused as an unknown field.
    const body: DomainCreateRequest = { name: this.name.trim() };
    if (this.includeWildcard) body.includeWildcard = true;
    this.api
      .post<DomainCreated>(`/projects/${this.data.projectId}/domains`, body)
      .subscribe({
        next: (d) => {
          this.submitting.set(false);
          this.warnings.set(d.warnings ?? []);
          this.done.set(true);
          // Nothing to read? Then there is nothing to keep the dialog open for.
          if (!this.warnings().length) this.ref.close(true);
        },
        error: (err) => {
          this.submitting.set(false);
          this.serverError.set(apiErrorMessage(err));
        },
      });
  }
}

/** Opens the editor; `closed` resolves true when a domain was created. */
export function openDomainEditor(dialogs: Dialogs, projectId: string) {
  return dialogs.open<DomainEditorComponent, DomainCreateData, boolean>(DomainEditorComponent, {
    title: 'Add domain',
    data: { projectId },
    width: '32rem',
  });
}
