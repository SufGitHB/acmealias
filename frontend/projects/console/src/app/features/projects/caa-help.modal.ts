import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { CAAStatus, DIALOG_DATA, DialogRef, Dialogs, Domain, RecordCheck } from '@acme/shared';
import { CopyButton } from '@acme/shared';

/** What the CAA dot describes. `caa` is null until a check has answered for this domain. */
export interface CaaHelpData {
  domain: Domain;
  caa: RecordCheck<CAAStatus> | null;
}

/**
 * The prescription behind the CAA dot (design D5, G7).
 *
 * Two rules this dialog exists to keep, both carried over from the single dialog it was split out
 * of:
 *
 *   - THE FIX OFFERED FOR A BLOCKING CAA IS A CAA RECORD, NEVER A DELEGATION ONE (task 8.5). A
 *     delegation record offered as the cure sends somebody to the wrong file with the wrong value
 *     while issuance goes on being refused — and this dialog cannot make that mistake by
 *     accident, because it is the CAA dialog and has no delegation section to reach for.
 *   - It never prints what a failed lookup found. `found` on `undetermined` is our resolver's
 *     error text, addressed to an operator (design D4). What a BLOCKING set names is the
 *     customer's own zone content and is safe to print, which is why that one case does.
 */
@Component({
  selector: 'app-caa-help-modal',
  imports: [CopyButton],
  template: `
    <p>{{ meaning() }}</p>

    @if (data.caa?.status === 'blocking' && data.caa?.found) {
      <!-- Which tag is the offender is not something we can work out for somebody — a set can
           authorise us for plain issuance and not for wildcards — so show what is published and
           let them read it against the lines below. -->
      <p class="kit-hint label">Published now</p>
      <code class="kit-code found">{{ data.caa?.found }}</code>
    }

    @if (lines(); as ls) {
      <p class="kit-hint label">{{ data.caa?.status === 'blocking' ? 'Add to the CAA set' : 'Entries we look for' }}{{ at() }}</p>
      @for (line of ls; track line) {
        <div class="kit-code"><span>{{ line }}</span><app-copy-button [value]="line" label="Copy entry" /></div>
      }
      <!-- issue alone is not the fix. A present issuewild governs WILDCARD issuance instead of
           issue, so a set naming us for issue and somebody else for issuewild blocks us for
           exactly the case this service exists for — and somebody who added only the issue line
           would have added a line that was already there and stayed blocked (G7). The owner-name
           note, the "leave the others alone" note and this one are one list now. -->
      <ul class="kit-hint notes">
        @if (!name()) {
          <li>They belong at the registrable name (<code>example.com</code> for <code>shop.example.com</code>).</li>
        }
        <li>Keep the existing entries: adding an issuer withdraws none.</li>
        <li>Both tags: a published <code>issuewild</code> governs wildcards <em>instead of</em>&ngsp;<code>issue</code>.</li>
      </ul>
    } @else {
      <p class="kit-hint">No issuer is configured on this deployment, so we cannot name one here.</p>
    }

    <footer class="kit-dialog-foot">
      <button type="button" class="primary" (click)="ref.close()">Close</button>
    </footer>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    p { margin: 0 0 var(--space-3); }
    .label { margin-bottom: var(--space-1); }
    .kit-code { margin-bottom: var(--space-2); }
    .found { color: var(--tone-bad); }
    .notes { margin: var(--space-3) 0 0; padding-left: var(--space-5); }
  `,
})
export class CaaHelpModalComponent {
  readonly ref = inject(DialogRef<void>);
  readonly data = inject(DIALOG_DATA) as CaaHelpData;

  /**
   * The registrable name these entries belong at, when we have been told it.
   *
   * It arrives with a CHECK and not with the domain, so a dialog opened before the verification
   * has answered knows the entries but not the owner name. That is worth saying rather than
   * guessing at: deriving a registrable name from a hostname needs the public suffix list, which
   * the console does not carry and must not approximate.
   */
  name(): string | null {
    return this.data.caa?.name ?? null;
  }

  at(): string {
    const n = this.name();
    return n ? ` at ${n}` : '';
  }

  /**
   * Both tags, for every configured issuer — from the DOMAIN, which carries them whether or not a
   * lookup ever ran (task 10.2).
   *
   * The tags are no longer built here. `expectedCaa` is rendered rdata — `0 issue "x"` — because
   * the service is the one that knows which issuers are configured and how a CAA entry is spelled,
   * and one renderer means the dialog and the check cannot disagree about what they are looking
   * for. All that is left to do is put the owner name in front of it.
   */
  lines(): string[] | null {
    const rdata = this.data.domain.expectedCaa;
    if (!rdata || rdata.length === 0) return null;
    const n = this.name();
    return rdata.map((r) => (n ? `${n}. IN CAA ${r}` : `IN CAA ${r}`));
  }

  meaning(): string {
    switch (this.data.caa?.status) {
      case 'correct':
        return 'The CAA set names our issuer. Nothing to do.';
      case 'not-published':
        return 'No CAA record, so any authority may issue. Nothing to do; you need not add one.';
      case 'blocking':
        return 'The CAA set does not name our issuer, so issuance is refused whatever the delegation. Fix it in CAA, not in the CNAME.';
      case 'undetermined':
        return 'The lookup failed on our side or the resolver’s. Not a finding about your DNS.';
      default:
        return 'Not checked yet.';
    }
  }
}

/** Opens the explanation. It returns nothing: every fix it describes happens elsewhere. */
export function openCaaHelpModal(dialogs: Dialogs, data: CaaHelpData): DialogRef<void> {
  return dialogs.open<CaaHelpModalComponent, CaaHelpData, void>(CaaHelpModalComponent, {
    title: `CAA for “${data.domain.name}”`,
    data,
    width: '40rem',
  });
}
