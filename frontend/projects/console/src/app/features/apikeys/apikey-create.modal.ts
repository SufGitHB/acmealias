import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiKeyCreated, ApiService, DIALOG_DATA, DialogRef, Dialogs, Field, HelpHintComponent, Icon, LBNode, Toggle, apiErrorMessage, roleLabel } from '@acme/shared';
import { Role } from '../roles/roles.models';

export interface ApiKeyCreateData {
  /** The project a project key is bound to. Absent: a system key, which holds a role instead. */
  projectId?: string;
  /**
   * The project's nodes — and this modal now uses them only to SAY what the switch below would
   * permit. It does not copy them anywhere.
   */
  nodes?: LBNode[];
  /** The roles a system key may hold (design K6: a system key holds a role, not grants). */
  roles?: Role[];
}

/**
 * "New project key", as a modal.
 *
 * The key it creates is bound to the project and dies with it, and its authority is that
 * project's challenge answering. There is nothing to compose: the grant grammar is still there
 * for the expert case, and it is not what almost every key is for.
 *
 * THE ADDRESS LIMIT IS A SWITCH, AND THAT IS THE CHANGE. It used to copy the node addresses into
 * the CIDR list, which is the obvious implementation and reintroduces the exact problem the
 * feature exists to remove: the copy is right until somebody adds a node, and then the new node
 * publishes, is refused for its address, and the symptom is a renewal that silently does not
 * happen — surfacing weeks later as an expired certificate nobody connects to the node added
 * last month. On means "only from this project's nodes", resolved when a request arrives.
 *
 * The hand-typed CIDR list stays, for the cases the switch cannot express: a NAT gateway, an
 * egress range, a bastion. It is a different thing from the switch and is not mixed with it.
 *
 * THE SAME DIALOG MAKES A SYSTEM KEY, so the two kinds are made the same way: without a project it
 * asks for a role (required: a key needs one before it can exist) and drops the node switch, which
 * has no project to follow.
 */
@Component({
  selector: 'app-apikey-create-modal',
  imports: [FormsModule, Field, HelpHintComponent, Icon, Toggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="kit-form" (ngSubmit)="save()">
      <app-field label="Note">
        <input name="note" [(ngModel)]="note" placeholder="e.g. gateway renewals" autocomplete="off" />
      </app-field>

      @if (system) {
        <app-field label="Role">
          <select name="roleId" [(ngModel)]="roleId" required>
            <option [ngValue]="null" disabled>Choose a role</option>
            @for (r of data.roles ?? []; track r.id) {
              <option [ngValue]="r.id">{{ roleLabel(r.name) }}</option>
            }
          </select>
        </app-field>
      }

      <!-- A short list instead of a typed duration: the service still takes Go durations, and these
           are the ones people pick. -->
      <app-field label="Expires">
        <select name="expiresIn" [(ngModel)]="expiresIn">
          @for (o of expiryOptions; track o.value) {
            <option [ngValue]="o.value">{{ o.label }}</option>
          }
        </select>
      </app-field>

      @if (!system) {
      <div>
        @if (nodeAddresses().length) {
          <div class="pin">
            <app-toggle name="restrictToNodes" [(ngModel)]="restrictToNodes">Only from this project's nodes</app-toggle>
            <app-help-hint
              heading="Only from this project's nodes"
              [paragraphs]="[
                'Now: ' + nodeAddresses().join(', '),
                'It follows the project: add a node and the new node works, with no change here. A leaked secret is useless from anywhere else.',
                'The address compared is the one the request arrives from. Behind NAT, a CDN or an egress gateway that is not the address on the node, and every request is refused; the key’s row then shows the address actually seen.'
              ]"
            />
          </div>
        } @else {
          <!--
            Design K4: the switch is not offered as an inert control here. "Only from my nodes"
            with no nodes means "from nowhere", which is the correct reading and a trap if it is
            only correct — somebody's first act on a new project may well be to make a key before
            adding a node, and they would meet a refusal that reads as a broken key.
          -->
          <p class="kit-hint pin-hint">Add a node to limit the key to node addresses.</p>
        }
      </div>
      }

      <app-field label="Allowed networks" [optional]="true">
        @if (networks().length) {
          <div class="chips">
            @for (n of networks(); track n; let i = $index) {
              <span class="kit-pill kit-mono">
                {{ n }}
                <button type="button" class="chip-x" [attr.aria-label]="'Remove ' + n" (click)="removeNetwork(i)"><app-icon name="x" /></button>
              </span>
            }
          </div>
        }
        <div class="cidr-row">
          <input
            name="cidr"
            class="kit-mono"
            [(ngModel)]="cidrInput"
            placeholder="203.0.113.0/24"
            autocomplete="off"
            (keydown.enter)="$event.preventDefault(); addNetworkFromInput()"
          />
          <button type="button" (click)="addNetworkFromInput()">Add</button>
          <app-help-hint heading="Allowed networks" [paragraphs]="['CIDR ranges, for a NAT gateway or an egress range. None: any address.']" />
        </div>
      </app-field>

      @if (error(); as msg) {
        <p class="kit-msg bad">{{ msg }}</p>
      }

      <footer class="kit-dialog-foot">
        <button type="button" (click)="ref.close()">Cancel</button>
        <button class="primary" type="submit" [disabled]="saving() || (system && !roleId)">Create key</button>
      </footer>
    </form>
  `,
  styles: `
    .kit-form { max-width: none; }
    select { width: 100%; }
    .kit-dialog-foot { margin-top: var(--space-2); }
    .pin { display: flex; align-items: center; }
    .pin-hint { margin: var(--space-1) 0 0; }
    .chips { display: flex; flex-wrap: wrap; gap: var(--space-1); margin-bottom: var(--space-2); }
    .chip-x { min-height: 0; padding: 0; border: 0; background: none; color: inherit; cursor: pointer; }
    .cidr-row { display: flex; align-items: center; gap: var(--space-2); }
  `,
})
export class ApiKeyCreateModalComponent {
  private readonly api = inject(ApiService);
  readonly ref = inject(DialogRef<ApiKeyCreated>);
  readonly data = inject(DIALOG_DATA) as ApiKeyCreateData;

  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly networks = signal<string[]>([]);

  /** No project: a system key. */
  readonly system = !this.data.projectId;
  protected readonly roleLabel = roleLabel;
  roleId: string | null = null;

  note = '';
  /** A Go duration as the service takes it; '' is never. */
  expiresIn = '';
  protected readonly expiryOptions = [
    { value: '', label: 'Never' },
    { value: '720h', label: '30 days' },
    { value: '2160h', label: '90 days' },
    { value: '8760h', label: '1 year' },
  ];
  cidrInput = '';
  /**
   * The common case, as one boolean sent to the service. Nothing is copied out of `nodes` — that
   * list is read only to say what the switch would permit today.
   */
  restrictToNodes = false;

  /**
   * What the switch permits AT THIS MOMENT, for the sentence under it. Bare addresses rather than
   * /32 and /128, because the switch compares addresses and not prefixes — writing a mask here
   * would suggest a list that could be edited, which is the thing this replaced.
   */
  readonly nodeAddresses = computed(() => {
    const addrs: string[] = [];
    for (const n of this.data.nodes ?? []) {
      if (n.ipv4) addrs.push(n.ipv4);
      if (n.ipv6) addrs.push(n.ipv6);
    }
    return addrs;
  });

  addNetwork(cidr: string): void {
    if (!this.networks().includes(cidr)) this.networks.update((ns) => [...ns, cidr]);
  }

  addNetworkFromInput(): void {
    const v = this.cidrInput.trim();
    if (!v) return;
    this.addNetwork(v);
    this.cidrInput = '';
  }

  removeNetwork(i: number): void {
    this.networks.update((ns) => ns.filter((_, idx) => idx !== i));
  }

  save(): void {
    if (this.saving() || (this.system && !this.roleId)) return;
    this.saving.set(true);
    this.error.set(null);
    const req = this.system
      ? this.api.post<ApiKeyCreated>('/keys', {
          note: this.note,
          roleId: this.roleId,
          expiresIn: this.expiresIn,
          networks: this.networks(),
        })
      : this.api.post<ApiKeyCreated>(`/projects/${this.data.projectId}/keys`, {
          note: this.note,
          expiresIn: this.expiresIn,
          restrictToNodes: this.restrictToNodes,
          networks: this.networks(),
        });
    req
      .subscribe({
        next: (created) => this.ref.close(created),
        error: (err) => {
          this.saving.set(false);
          this.error.set(apiErrorMessage(err));
        },
      });
  }
}

export function openApiKeyCreateModal(dialogs: Dialogs, data: ApiKeyCreateData) {
  return dialogs.open<ApiKeyCreateModalComponent, ApiKeyCreateData, ApiKeyCreated>(ApiKeyCreateModalComponent, {
    title: data.projectId ? 'New project key' : 'New system key',
    data,
    width: '32rem',
  });
}
