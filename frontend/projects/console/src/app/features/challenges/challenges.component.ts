import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, ChallengeEntry, Icon, OffsetPaging, PageHeaderComponent, Pager, Tooltip, apiErrorMessage } from '@acme/shared';
/**
 * 19.5 — what is answerable right now. The screen that answers "is a renewal happening at this
 * moment", which is otherwise invisible (D11): alias, age and the key that published it.
 */
@Component({
  selector: 'app-challenges',
  imports: [DatePipe, FormsModule, PageHeaderComponent, Icon, Pager, Tooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header [crumbs]="[{ label: 'Live challenges' }]" title="Live challenges" [subtitle]="subtitle()" />

    @if (error(); as msg) {
      <p class="kit-msg bad">{{ msg }}</p>
    }

    <section class="kit-card flush">
      <div class="kit-toolbar">
        <label class="kit-search grow">
          <app-icon name="search" />
          <input
            type="search"
            name="q"
            aria-label="Filter live challenges"
            [(ngModel)]="query"
            (ngModelChange)="onQueryChange()"
            placeholder="Filter by alias, name or key"
            autocomplete="off"
          />
        </label>
        <button type="button" class="end" [disabled]="paging.loading()" (click)="load()">
          <app-icon name="reload" /> Refresh
        </button>
      </div>

      <div class="kit-table-scroll">
        <table class="kit-table" style="--table-min: 44rem" [attr.aria-busy]="paging.loading()">
          <colgroup><col /><col style="width: 14rem" /><col style="width: 10rem" /><col class="datetime" /></colgroup>
          <thead>
            <tr>
              <th scope="col">Challenge</th>
              <th scope="col">Value</th>
              <th scope="col">Published by</th>
              <th scope="col">Expires</th>
            </tr>
          </thead>
          <tbody>
            @for (c of paging.items(); track c.id) {
              <tr>
                <td>
                  <div class="kit-mono">{{ c.challengeName }}</div>
                  <div class="kit-hint kit-mono">{{ c.aliasLabel }}</div>
                </td>
                <td class="kit-mono kit-clip" [appTooltip]="c.value">{{ c.value }}</td>
                <td class="kit-clip" [appTooltip]="c.publishedBy">
                  @if (c.publishedBy) {
                    <span class="kit-mono">{{ c.publishedBy }}</span>
                  } @else {
                    <span class="kit-hint">unknown</span>
                  }
                </td>
                <td class="kit-clip-lines">
                  <span [title]="c.expiresAt | date: 'medium'">{{ c.expiresAt | date: 'short' }}</span>
                  <span class="kit-hint">published {{ c.ageSeconds }}s ago</span>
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
          } @else if (query.trim()) {
            No live challenge matches this filter.
          } @else {
            No challenge is live right now — no renewal in progress.
          }
        </p>
      }

      @if (paging.pages() > 1) {
        <div class="kit-table-foot"><app-pager [paging]="paging" /></div>
      }
    </section>
  `,
})
export class ChallengesComponent implements OnInit {
  private readonly api = inject(ApiService);

  query = '';
  private debounce?: ReturnType<typeof setTimeout>;

  /** One page of live challenges, limit/offset against X-Total-Count (design D5). */
  readonly paging = new OffsetPaging<ChallengeEntry>((limit, offset) => {
    const params: Record<string, string | number> = { limit, offset };
    if (this.query.trim()) params['q'] = this.query.trim();
    return this.api.list<ChallengeEntry>('/challenges', params);
  });

  readonly error = computed(() => {
    const err = this.paging.error();
    return err ? apiErrorMessage(err) : null;
  });

  readonly subtitle = () => {
    const n = this.paging.total();
    return n === 1 ? '1 challenge answerable right now' : `${n} challenges answerable right now`;
  };

  /** False until the first answer: only then may the empty row say "Loading…" (later loads keep the rows). */
  readonly loaded = signal(false);

  ngOnInit(): void {
    void this.paging.load().then(() => this.loaded.set(true));
  }

  /** Typing filters after a pause, and a new filter starts at page one. */
  onQueryChange(): void {
    clearTimeout(this.debounce);
    this.debounce = setTimeout(() => void this.paging.reset(), 250);
  }

  /** Reads the current page again (the Refresh button). */
  load(): void {
    void this.paging.load();
  }
}
