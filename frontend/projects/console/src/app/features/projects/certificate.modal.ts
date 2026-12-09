import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { AddressObservation, ApiService, CertificateState, DIALOG_DATA, DialogRef, Dialogs, Domain, Tooltip, apiErrorMessage } from '@acme/shared';
import { toneOf } from '@acme/shared';
import { certificateChip } from './domain-status';

/** What the TLS dot describes: the domain, and the state that coloured the dot. */
export interface CertificateModalData {
  domain: Domain;
  state: CertificateState;
}

/**
 * What we saw when we connected (design G7, G10).
 *
 * IT PRINTS NO RECORD, because there is nothing in DNS to fix. Everything else in this feature
 * ends in a line somebody publishes; this one ends in a certificate somebody deploys, and telling
 * them to add a record would be an instruction to the wrong system.
 *
 * THE DOT IS THE WORST ADDRESS; THIS IS EVERY ADDRESS (G10). They are listed in node order with
 * the families together within each node, so "renewed on IPv4 and not on IPv6" is one glance
 * rather than a comparison the reader has to construct — which is the failure that is invisible
 * to a dual-stack visitor, including the customer checking in their own browser.
 *
 * THE HOSTNAME IS NAMED IN EVERY STATE (task 8.7). A wildcard is observed under a test hostname
 * somebody chose, and a hostname that has gone stale shows red for a name nobody deployed. Naming
 * it at the top is what makes that dot explain itself the moment it is opened.
 */
@Component({
  selector: 'app-certificate-modal',
  imports: [DatePipe, Tooltip],
  template: `
    <p>{{ verdict().tooltip }}</p>
    <p class="kit-hint">
      Observed as <code>{{ data.state.serverName }}</code> on port 443 at your nodes’ addresses. A
      handshake only: we hold no certificate or key.
    </p>

    <h3>Addresses</h3>
    @for (o of addresses(); track o.nodeId + o.family) {
      <div class="address">
        <p class="head">
          <span class="kit-dot" [class]="'kit-dot ' + tone(band(o).colour)" [attr.aria-label]="band(o).label" role="img"></span>
          <strong>{{ o.nodeLabel || 'Unknown node' }}</strong>
          <span class="kit-mono">{{ o.address }}</span>
          <span class="kit-hint">{{ o.family }}</span>
          <span class="kit-hint stamp">{{ o.observedAt | date: 'medium' }}</span>
        </p>
        @if (o.outcome === 'observed') {
          <dl class="kit-dl">
            <dt>Expires</dt>
            <dd>{{ o.notAfter | date: 'medium' }} · {{ remaining(o) }}</dd>
            <dt>Issuer</dt>
            <dd>{{ o.issuer || 'not stated' }}</dd>
            <dt>Covers name</dt>
            <dd>{{ o.coversServerName ? 'yes' : 'no — every client refuses it for this name' }}</dd>
            <dt>Chain</dt>
            <!-- Recorded and shown, and it colours nothing (G12, task 12.5). We complete the
                 handshake without verifying, so that an expired or untrusted chain is a finding
                 rather than the same "could not look" a firewall drop produces — and an untrusted
                 chain is routine in a test deployment whose root nobody installed. -->
            <dd>{{ o.chainTrusted ? 'trusted by this machine' : 'not trusted by this machine' }}</dd>
          </dl>
        } @else {
          <!-- Our failure, never a verdict on the node: we cannot tell our own transit, a firewall
               dropping us or a listener not on 443 apart from a broken node. -->
          <p class="kit-hint">{{ failure(o) }} This says nothing about whether your node works.</p>
        }
      </div>
    } @empty {
      <p class="kit-hint">Not observed yet. The first pass runs within the observation interval.</p>
    }

    <h3>History</h3>
    @if (historyProblem(); as msg) {
      <!-- The service's own sentence, not a second copy of it kept here (task 8.8). A refusal
           this console restated would be the copy that goes stale the day the wording changes. -->
      <p class="kit-hint">{{ msg }}</p>
    } @else if (history() === null) {
      <p class="kit-hint">Loading…</p>
    } @else {
      <div class="kit-table-scroll">
        <table class="kit-table" style="--table-min: 28rem">
          <colgroup>
            <col style="width: 9rem" />
            <col />
            <col style="width: 7rem" />
            <col style="width: 6rem" />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">When</th>
              <th scope="col">Node</th>
              <th scope="col">Outcome</th>
              <th scope="col">Expires</th>
            </tr>
          </thead>
          <tbody>
            @for (o of history()!; track o.observedAt + o.nodeId + o.family) {
              <tr>
                <td class="kit-nowrap">{{ o.observedAt | date: 'short' }}</td>
                <td class="kit-clip-lines">
                  <span>{{ o.nodeLabel || '—' }}</span>
                  <span class="kit-mono kit-hint" [appTooltip]="o.address">{{ o.address }}</span>
                </td>
                <td class="kit-clip">{{ o.outcome }}</td>
                <td class="kit-nowrap">{{ o.notAfter ? (o.notAfter | date: 'shortDate') : '—' }}</td>
              </tr>
            } @empty {
              <tr><td class="kit-empty" colspan="4">Nothing recorded yet.</td></tr>
            }
          </tbody>
        </table>
      </div>
    }

    <footer class="kit-dialog-foot">
      <button type="button" class="primary" (click)="ref.close()">Close</button>
    </footer>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    p { margin: 0 0 var(--space-3); }
    h3 { margin: var(--space-5) 0 var(--space-2); font-size: var(--font-size-m); }
    .address { padding: var(--space-3) 0; border-top: 1px solid var(--color-border); }
    .head { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); margin-bottom: var(--space-2); }
    .stamp { margin-left: auto; }
    .kit-table th, .kit-table td { padding-inline: var(--space-2); }
  `,
})
export class CertificateModalComponent implements OnInit {
  readonly ref = inject(DialogRef<void>);
  readonly data = inject(DIALOG_DATA) as CertificateModalData;
  protected readonly tone = toneOf;
  private readonly api = inject(ApiService);

  readonly history = signal<AddressObservation[] | null>(null);
  readonly historyProblem = signal<string | null>(null);

  /**
   * The history, and the two ways it can fail to arrive.
   *
   * A PERSONAL ACCOUNT IS REFUSED BY THE SERVICE, not by this dialog hiding a section it received
   * (G15) — and the refusal's own message is what is rendered, so there is no second copy of the
   * sentence here to go stale.
   *
   * IT KEYS ON THE MESSAGE AND NEVER ON THE STATUS. The status is 418, chosen because nothing
   * else in anybody's client library means anything by it — but for that same reason some proxies
   * and libraries treat it as unknown, strip the reason phrase, or collapse it into a generic
   * error. A console branching on `status === 418` is a console that shows the wrong thing the
   * first time this runs behind something that rewrites it. Anything we do not recognise is
   * reported as a load that failed, which is what it is.
   */
  ngOnInit(): void {
    this.api.get<AddressObservation[]>(`/domains/${this.data.domain.id}/certificate/history`).subscribe({
      next: (rows) => this.history.set(rows ?? []),
      error: (err) => {
        const msg = apiErrorMessage(err);
        this.historyProblem.set(
          msg.includes('part of a team account')
            ? msg
            : 'The history could not be loaded.',
        );
      },
    });
  }

  verdict() {
    return certificateChip(this.data.state.band);
  }

  band(o: AddressObservation) {
    return certificateChip(o.band);
  }

  /**
   * Every address, in node order with the families together within each node (G10).
   *
   * Sorted by the LABEL rather than by the identifier the service happens to order by, because
   * the reader is comparing the machines they named, and a v7 uuid's ordering is creation time.
   */
  addresses(): AddressObservation[] {
    return [...this.data.state.addresses].sort(
      (a, b) => a.nodeLabel.localeCompare(b.nodeLabel) || a.family.localeCompare(b.family),
    );
  }

  /** How long is left, in the words somebody would use. The BAND is the service's; this is prose. */
  remaining(o: AddressObservation): string {
    if (!o.notAfter) return 'unknown';
    const days = Math.floor((Date.parse(o.notAfter) - Date.now()) / 86_400_000);
    if (days < 0) return `expired ${-days} ${-days === 1 ? 'day' : 'days'} ago`;
    if (days === 0) return 'expires today';
    return `${days} ${days === 1 ? 'day' : 'days'} left`;
  }

  /**
   * Our classification of a handshake that did not happen, in our words.
   *
   * Never the transport's error text (G11): it names our source address and our resolver, is
   * written for an operator, and reads as a verdict on the customer's machine when it is a
   * verdict on our attempt.
   */
  failure(o: AddressObservation): string {
    switch (o.outcome) {
      case 'refused':
        return 'Nothing accepted a connection on port 443 at this address.';
      case 'timed-out':
        return 'The connection was not answered before our timeout.';
      case 'rejected':
        return 'The connection was accepted and the TLS handshake was rejected.';
      case 'unreadable':
        return 'A certificate was served and we could not read it.';
      default:
        return 'We could not complete a handshake with this address.';
    }
  }
}

/** Opens the observation. It returns nothing: the fix, where there is one, is a deployment. */
export function openCertificateModal(dialogs: Dialogs, data: CertificateModalData): DialogRef<void> {
  return dialogs.open<CertificateModalComponent, CertificateModalData, void>(CertificateModalComponent, {
    title: `Certificate on “${data.domain.name}”`,
    data,
    width: '45rem',
  });
}
