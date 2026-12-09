import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** One crumb in the trail. A null `link` is the current page: text, never a link. */
export interface Crumb {
  label: string;
  link?: string | unknown[] | null;
}

/**
 * The top of every screen: four rows of fixed height (redesign-ui-idp-kit, design D7), so the first
 * row of real content starts at the same height on every page, and moving between Projects and the
 * audit log does not shift what the operator is about to click.
 *
 *   breadcrumb    1.5rem    <nav aria-label="Breadcrumb"><ol>
 *   headline      2.5rem    the h1, [pageBadges] (state pills) beside it, and [pageActions] at its end
 *   subheadline   1.5rem    reserved even when empty; `subtitle`, or [pageSubtitle] when it holds a link
 *   tabs          2.5rem    [pageTabs]; reserved only when the screen has tabs (`tabs`)
 *
 * Below 37.5rem the tabs drop their icons and close up, so three tabs with counts fit 360px instead of
 * the last one clipping ("Chan…"); a row that still does not fit scrolls sideways (the kit's .kit-tabs).
 */
@Component({
  selector: 'app-page-header',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="page-head">
      <nav class="crumbs" aria-label="Breadcrumb">
        <ol>
          <!-- A trail of one would repeat the headline under it: the row stays, empty. -->
          @for (c of crumbs().length > 1 ? crumbs() : []; track $index; let last = $last) {
            <li>
              @if (c.link && !last) {
                <a [routerLink]="c.link">{{ c.label }}</a>
              } @else {
                <span [attr.aria-current]="last ? 'page' : null">{{ c.label }}</span>
              }
            </li>
          }
        </ol>
      </nav>
      <div class="head-row">
        <h1>{{ title() }}</h1>
        <span class="badges"><ng-content select="[pageBadges]" /></span>
        <div class="actions"><ng-content select="[pageActions]" /></div>
      </div>
      <p class="subtitle">{{ subtitle() }}<ng-content select="[pageSubtitle]" /></p>
      @if (tabs()) {
        <div class="tabs"><ng-content select="[pageTabs]" /></div>
      }
    </header>
  `,
  styles: `
    .page-head { margin-bottom: var(--space-5); }
    .crumbs { height: 1.5rem; font-size: var(--font-size-s); color: var(--color-text-muted); }
    .crumbs ol { display: flex; align-items: center; gap: var(--space-2); margin: 0; padding: 0; list-style: none; height: 100%; }
    .crumbs li { display: inline-flex; align-items: center; gap: var(--space-2); white-space: nowrap; }
    .crumbs li + li::before { content: '›'; color: var(--color-text-muted); }
    .crumbs a { color: inherit; text-decoration: none; }
    .crumbs a:hover { color: var(--color-text); text-decoration: underline; }
    .head-row { display: flex; align-items: center; gap: var(--space-3); height: 2.5rem; min-width: 0; }
    h1 { margin: 0; font-size: 1.625rem; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .badges { display: inline-flex; flex: none; gap: var(--space-1); }
    .badges:empty { display: none; }
    .actions { display: flex; gap: var(--space-2); margin-left: auto; flex: none; }
    .actions:empty { display: none; }
    .subtitle { height: 1.5rem; margin: 0; color: var(--color-text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .tabs { height: 2.5rem; margin-top: var(--space-3); }
    .tabs ::ng-deep .kit-tabs { margin-bottom: 0; }
    .subtitle ::ng-deep a { color: inherit; text-decoration: none; }
    .subtitle ::ng-deep a:hover { color: var(--color-text); text-decoration: underline; }
    @media (max-width: 37.5rem) {
      .tabs ::ng-deep .kit-tabs > a { padding-inline: var(--space-2); gap: var(--space-1); }
      .tabs ::ng-deep .kit-tabs > a > app-icon { display: none; }
    }
  `,
})
export class PageHeaderComponent {
  readonly crumbs = input<Crumb[]>([]);
  readonly title = input.required<string>();
  readonly subtitle = input<string | null>(null);
  /** Whether the screen has a row of tabs under the subheadline. */
  readonly tabs = input(false);
}
