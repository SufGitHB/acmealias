import {
  ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, computed, inject, input, signal,
} from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { BrandMark } from '../../kit/brand-mark';
import { Icon } from '../../kit/icon';
import type { IconName } from '../../kit/icons';
import { Toasts } from '../../kit/notices';

/** One destination in the navigation: a router link, what the person reads, and its icon. */
export interface NavItem {
  path: string;
  label: string;
  icon?: IconName;
}

/**
 * The frame both consoles wear (redesign-ui-idp-kit, design D7): a top bar across the window, a
 * sidebar with the navigation, and the page beside it, held to --page-max.
 *
 *     ┌──────────────────────────────────────────────────────────────┐
 *     │ ☰  ◆ AcmeAlias  [Staff]              [shellIdentity]          │  top bar
 *     ├──────────────────────────────────────────────────────────────┤
 *     │ [shellBanner]                                                 │
 *     ├──────────┬───────────────────────────────────────────────────┤
 *     │ nav      │ page (the router outlet)                           │
 *     └──────────┴───────────────────────────────────────────────────┘
 *
 * The bar keeps what belongs to the session (the mark, the account, the person); the sidebar what
 * belongs to the page. Below 48rem the sidebar is a drawer behind the ☰, with a scrim; it closes on
 * navigation, on the scrim and on Escape. Without navigation (the staff console today, an account
 * that is suspended) there is no sidebar and no ☰.
 *
 * The two consoles differ in what they put in the slots, in `badge`, and in their accent, which the
 * staff console sets in its own styles.scss: the shell knows nothing of colours.
 *
 *   [shellIdentity]  the bar's right-hand group: account switcher and user menu
 *   [shellBanner]    a strip under the bar for what must be seen on every screen
 *   (default)        the page
 */
@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, BrandMark, Icon, Toasts],
  host: { '(document:keydown.escape)': 'escape()', '[class.has-nav]': 'nav().length > 0' },
  template: `
    <a class="skip" href="#main">Skip to content</a>
    <header class="bar" [class.staff]="tone() === 'staff'">
      @if (nav().length) {
        <button type="button" class="icon-btn menu-btn" aria-label="Navigation" aria-controls="app-nav"
          [attr.aria-expanded]="drawer()" (click)="toggle()">
          <app-icon name="menu" />
        </button>
      }
      <a class="brand" [routerLink]="home()" [attr.aria-label]="product() + ', home'">
        <app-brand-mark size="1.25rem" />
        <span class="brand-word">@if (wordLight(); as l) {<b>{{ l }}</b>}{{ wordRest() }}</span>
      </a>
      @if (badge(); as text) {
        <span class="badge">{{ text }}</span>
      }
      <div class="identity">
        <ng-content select="[shellIdentity]" />
      </div>
    </header>

    <ng-content select="[shellBanner]" />

    <div class="body">
      @if (nav().length) {
        <nav id="app-nav" class="side" [class.open]="drawer()" aria-label="Main">
          @for (item of nav(); track item.path) {
            <a [routerLink]="item.path" routerLinkActive="active" ariaCurrentWhenActive="page">
              @if (item.icon) { <app-icon [name]="item.icon" /> }
              {{ item.label }}
            </a>
          }
        </nav>
        @if (drawer()) {
          <div class="scrim" aria-hidden="true" (click)="drawer.set(false)"></div>
        }
      }
      <main id="main" tabindex="-1">
        <div class="page">
          <ng-content />
        </div>
      </main>
    </div>
    <app-toasts />
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-height: 100vh; }

    .skip {
      position: absolute; left: var(--space-3); top: -3rem; z-index: 70;
      padding: var(--space-2) var(--space-3); background: var(--color-surface-raised); border-radius: var(--radius-m);
      &:focus-visible { top: var(--space-2); }
    }

    .bar {
      position: sticky; top: 0; z-index: 30;
      display: flex; align-items: center; gap: var(--space-3);
      height: var(--topbar-height); padding: 0 var(--space-4);
      color: var(--color-topbar-text, var(--color-text));
      background: var(--color-topbar-bg);
      border-bottom: 1px solid var(--color-border);
    }
    .menu-btn { display: none; margin-left: calc(-1 * var(--space-2)); }
    .brand { display: inline-flex; align-items: center; gap: var(--space-2); color: inherit; text-decoration: none; }
    .brand-word { font-size: 1.25rem; font-weight: 600; letter-spacing: 0.005em; line-height: 1; }
    .brand-word b { font-weight: 400; }
    /* The staff console's sign: the badge in its accent (design D7). */
    .badge {
      padding: 0.05rem 0.5rem; border-radius: var(--radius-pill);
      font-size: var(--font-size-xs); font-weight: 600; letter-spacing: 0.04em;
      color: var(--color-primary-text); background: var(--color-primary-subtle);
    }
    .identity { display: flex; align-items: center; gap: var(--space-2); min-width: 0; margin-left: auto; }

    .body { flex: 1; display: flex; min-height: 0; }
    .side {
      flex: none; width: var(--sidebar-width);
      display: flex; flex-direction: column; gap: 2px;
      padding: var(--space-4) var(--space-2);
      border-right: 1px solid var(--color-border);
      background: var(--color-bg);
    }
    .side a {
      display: flex; align-items: center; gap: var(--space-3);
      padding: var(--space-2) var(--space-3); border-radius: var(--radius-m);
      color: var(--color-text); font-weight: 500; text-decoration: none;
      app-icon { color: var(--color-text-muted); }
      &:hover { background: var(--color-surface-hover); }
      &.active { color: var(--color-primary-text); background: var(--color-primary-subtle); }
      &.active app-icon { color: var(--color-primary-text); }
    }
    main { flex: 1; min-width: 0; outline: none; }
    .page { max-width: var(--page-max); margin: 0 auto; padding: var(--space-5) var(--space-6) var(--space-8); }

    @media (max-width: 48rem) {
      .menu-btn { display: inline-flex; }
      .bar { padding: 0 var(--space-3); }
      .brand-word { display: none; }
      .identity { flex: 1; justify-content: flex-end; }
      .side {
        position: fixed; top: var(--topbar-height); bottom: 0; left: 0; z-index: 25;
        transform: translateX(-100%); transition: transform var(--transition-fast);
        background: var(--color-surface-raised);
        &.open { transform: none; box-shadow: var(--shadow-pop); }
      }
      .scrim { position: fixed; inset: var(--topbar-height) 0 0 0; z-index: 24; background: rgb(14 17 22 / 0.4); }
      .page { padding: var(--space-4) var(--space-3) var(--space-6); }
    }
  `,
})
export class ShellComponent {
  /** Where the mark leads. */
  readonly home = input<string>('/');
  /** The product name, set as the wordmark. */
  readonly product = input<string>('AcmeAlias');
  /** The prefix of `product` set in the lighter weight; one that is not a prefix is ignored. */
  readonly light = input<string>('Acme');
  protected readonly wordLight = computed(() => (this.product().startsWith(this.light()) ? this.light() : ''));
  protected readonly wordRest = computed(() =>
    this.product().startsWith(this.light()) ? this.product().slice(this.light().length) : this.product(),
  );
  /** A word beside the mark naming this surface: "Staff". Null on the customer console. */
  readonly badge = input<string | null>(null);
  /** Kept for the callers; the difference is now the accent, set by the staff console's styles. */
  readonly tone = input<'customer' | 'staff'>('customer');
  /** Where this person can go from here; a signal input, so an account switch re-renders it. */
  readonly nav = input<readonly NavItem[]>([]);

  /** Whether the drawer is open (below 48rem only; wider, the sidebar is always there). */
  protected readonly drawer = signal(false);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  /**
   * Opens or closes the drawer. Opening moves the focus to its first link, so a keyboard user starts
   * where the drawer is and not behind the scrim; a pointer user never sees a ring (programmatic focus
   * after a click is not :focus-visible).
   */
  protected toggle(): void {
    const open = !this.drawer();
    this.drawer.set(open);
    if (open) afterNextRender(() => this.host.querySelector<HTMLElement>('#app-nav.open a')?.focus(), { injector: this.injector });
  }

  /** Escape closes an open drawer and gives the focus back to the ☰ when it was inside the drawer. */
  protected escape(): void {
    if (!this.drawer()) return;
    const inside = this.host.querySelector('#app-nav')?.contains(document.activeElement);
    this.drawer.set(false);
    if (inside) this.host.querySelector<HTMLElement>('.menu-btn')?.focus();
  }

  constructor() {
    inject(Router)
      .events.pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => this.drawer.set(false));
  }
}
