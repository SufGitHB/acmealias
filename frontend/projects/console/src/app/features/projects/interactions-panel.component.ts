import { ChangeDetectionStrategy, Component, computed, inject, input, OnChanges, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { apiErrorMessage, ApiService, HelpHintComponent, Icon, Interaction, OffsetPaging, Pager, Toggle, Tooltip } from '@acme/shared';
import type { Tone } from '@acme/shared';
/**
 * Recent interactions: every challenge this project published, who published it and from where, and
 * whether the CA ever came to look.
 *
 * This is the panel that answers the question the rest of the console cannot. A renewal that
 * never happened leaves no trace in the live challenge view — nothing is live — and only a thin
 * one in the audit trail, because nobody changed any inventory. It shows up here as a
 * publication with a query count of zero, which almost always means the customer's
 * `_acme-challenge` CNAME is missing or points somewhere else. Hence the "never queried" filter:
 * it turns "renewals are failing somewhere" into a list of domains to go and fix.
 */
@Component({
  selector: 'app-interactions-panel',
  imports: [DatePipe, FormsModule, HelpHintComponent, Icon, Pager, Toggle, Tooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="kit-card flush">
      <header class="kit-section-head">
        <div>
          <h2>
            Recent interactions
            <app-help-hint
              heading="Recent interactions"
              [paragraphs]="[
                'One row per publication: an ACME client asked us to answer a challenge. Look here first when a certificate did not renew — it says whether the client reached us at all, with which key and from where.',
                'Outcome: pending is published and not yet asked for; live is being served; validated means the certificate authority queried it; unqueried means nobody did, which usually means the CNAME is missing.',
                'Under the address, how the client named us: our alias name, your _acme-challenge name, or acme-dns (no withdrawal, so those expire instead).',
                'Never queried only: the publications nobody came to look at — the list of CNAMEs to go and fix.'
              ]"
            />
          </h2>
        </div>
        <div class="kit-actions">
          <button type="button" [disabled]="paging.loading()" (click)="load()"><app-icon name="reload" /> Refresh</button>
        </div>
      </header>

      <div class="kit-toolbar">
        <label class="kit-search grow">
          <app-icon name="search" />
          <input
            type="search"
            name="q"
            aria-label="Filter interactions"
            [(ngModel)]="query"
            (ngModelChange)="onQueryChange()"
            placeholder="Domain, alias, key or address"
            autocomplete="off"
          />
        </label>
        <app-toggle name="unqueried" [(ngModel)]="onlyUnqueried" (ngModelChange)="reload()">Never queried only</app-toggle>
      </div>

      @if (error(); as msg) {
        <p class="kit-msg bad">{{ msg }}</p>
      }

      <div class="kit-table-scroll">
        <table class="kit-table kit-table-stack interactions" [attr.aria-busy]="paging.loading()">
          <colgroup><col class="datetime" /><col /><col style="width: 13rem" /><col style="width: 11rem" /></colgroup>
          <thead>
            <tr>
              <th scope="col">When</th>
              <th scope="col">Domains</th>
              <th scope="col">Source</th>
              <th scope="col">Outcome</th>
            </tr>
          </thead>
          <tbody>
            @for (i of paging.items(); track i.id) {
              <tr>
                <!-- Labelled cells hold ONE child: stacked on a phone (kit-table-stack) each becomes a
                     label/value grid, and a second child would fall into the label column. -->
                <td data-label="When">
                  <div class="kit-clip-lines">
                    <span [title]="i.publishedAt | date: 'medium'">{{ i.publishedAt | date: 'short' }}</span>
                    <span class="kit-hint">{{ lifetime(i) }}</span>
                  </div>
                </td>
                <td>
                  @for (d of i.domainNames; track d) {
                    <div>{{ d }}</div>
                  } @empty {
                    <span class="kit-hint">no domains recorded</span>
                  }
                  <div class="kit-hint kit-mono">{{ i.aliasLabel }}</div>
                </td>
                <!-- Who published, from where, and how they named us: one source, one cell. -->
                <td data-label="Source">
                  <div class="kit-clip-lines">
                    <span class="kit-mono" [appTooltip]="i.clientIp">{{ i.clientIp ?? '—' }}</span>
                    <span class="kit-hint">
                      <span class="kit-mono" [appTooltip]="'Key ' + (i.keyId ?? 'unknown')">{{ i.keyId ?? 'no key' }}</span>
                      · <span [appTooltip]="formHint(i)" tabindex="0">{{ i.fqdnForm }}</span>
                    </span>
                  </div>
                </td>
                <!-- The verdict, and the queries it rests on. -->
                <td data-label="Outcome">
                  <div class="kit-clip-lines">
                    <span><span class="kit-pill" [class]="outcomeTone(i.outcome)" [appTooltip]="outcomeHint(i.outcome)" tabindex="0">{{ i.outcome }}</span></span>
                    <span class="kit-hint">
                      @if (i.queryCount) {
                        {{ i.queryCount }}× · first {{ i.firstQueriedAt | date: 'shortTime' }}
                      } @else {
                        never queried
                      }
                    </span>
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <!-- The empty line sits under the table rather than in a row of it: the table may be wider than
           a phone, and a message centred across it would start off-screen. -->
      @if (!paging.items().length) {
        <p class="kit-empty">
          @if (!loaded()) {
            Loading…
          } @else if (onlyUnqueried) {
            Every publication was queried — no missing CNAME.
          } @else if (query.trim()) {
            No publication matches this filter.
          } @else {
            No challenges yet.
          }
        </p>
      }

      @if (paging.pages() > 1) {
        <div class="kit-table-foot"><app-pager [paging]="paging" /></div>
      }
    </section>
  `,
  styles: `
    /* The table's min width as a class, not an inline style: an inline --table-min would beat the
       kit's narrow-screen reset (kit-table-stack sets it to 0), and the stacked rows would stay wide.
       (A bare class, so the kit's table.kit-table.kit-table-stack outranks it.) Stacked cells hold one child, which may shrink below its content (min-width: 0) so it wraps. */
    .interactions { --table-min: 44rem; }
    table.interactions td > div { min-width: 0; }
    .kit-section-head h2 { display: flex; align-items: center; }
    .kit-msg { margin: var(--space-3) var(--space-4) 0; }
  `,
})
export class InteractionsPanelComponent implements OnChanges {
  private readonly api = inject(ApiService);

  readonly projectId = input.required<string>();

  query = '';
  onlyUnqueried = false;
  private debounce?: ReturnType<typeof setTimeout>;

  /** One page of publications, limit/offset against X-Total-Count (design D5). */
  readonly paging = new OffsetPaging<Interaction>((limit, offset) => {
    const params: Record<string, string | number> = { limit, offset };
    if (this.query.trim()) params['q'] = this.query.trim();
    if (this.onlyUnqueried) params['unqueried'] = 'true';
    return this.api.list<Interaction>(`/projects/${this.projectId()}/interactions`, params);
  });

  readonly error = computed(() => {
    const err = this.paging.error();
    return err ? apiErrorMessage(err) : null;
  });

  /** False until the first answer: only then may the empty row say "Loading…" (later loads keep the rows). */
  readonly loaded = signal(false);

  ngOnChanges(): void {
    void this.paging.load().then(() => this.loaded.set(true));
  }

  onQueryChange(): void {
    clearTimeout(this.debounce);
    this.debounce = setTimeout(() => this.reload(), 250);
  }

  /** A filter changed: back to page one. */
  reload(): void {
    void this.paging.reset();
  }

  /** Reads the current page again (the Refresh button). */
  load(): void {
    void this.paging.load();
  }

  /** How long the value stayed published — the shape of a healthy validation is seconds. */
  lifetime(i: Interaction): string {
    if (!i.withdrawnAt) return 'still published';
    const ms = new Date(i.withdrawnAt).getTime() - new Date(i.publishedAt).getTime();
    if (ms < 1000) return 'withdrawn immediately';
    const s = Math.round(ms / 1000);
    return s < 90 ? `withdrawn after ${s}s` : `withdrawn after ${Math.round(s / 60)}m`;
  }

  formHint(i: Interaction): string {
    switch (i.fqdnForm) {
      case 'alias':
        return 'The client followed your CNAME and sent our alias name.';
      case 'acme-dns':
        // Worth spelling out, because the row will end differently from the others and somebody
        // reading the column should know why before they go looking for a bug.
        return 'acme-dns protocol: no withdrawal, so this value expires on its own.';
      default:
        return 'The client sent your own _acme-challenge name.';
    }
  }

  outcomeTone(outcome: Interaction['outcome']): Tone {
    switch (outcome) {
      case 'validated':
        return 'ok';
      case 'unqueried':
        return 'bad';
      case 'live':
        return 'info';
      default:
        return 'warn';
    }
  }

  outcomeHint(outcome: Interaction['outcome']): string {
    switch (outcome) {
      case 'validated':
        // An acme-dns client withdraws nothing, so for those it means the value expired after
        // being queried, which is the same good ending.
        return 'Queried by the CA, then withdrawn or expired: a normal validation.';
      case 'unqueried':
        return 'Never queried. Check the _acme-challenge CNAME first.';
      case 'live':
        return 'Published and queried: a validation in progress.';
      default:
        return 'Published, not queried yet.';
    }
  }
}
