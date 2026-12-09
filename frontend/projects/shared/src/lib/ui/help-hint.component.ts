import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { Icon } from '../../kit/icon';
import { hasPopover, place } from '../../kit/place';

let seq = 0;

/**
 * The question mark beside a headline, and the box it opens.
 *
 * A POPOVER RATHER THAN A TOOLTIP, because of what it has to hold: two or three sentences explaining
 * what a whole panel is, with a title. A BUTTON, so it is reachable by keyboard and announced as
 * something that can be operated. It opens on click, and on hover for a pointer; Escape or a click
 * outside closes it (the Popover API's light dismiss, design D4).
 *
 * The copy lives at the call site, next to the panel it describes.
 */
@Component({
  selector: 'app-help-hint',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      #trigger
      type="button"
      class="hint"
      [attr.aria-label]="'What is this? ' + heading()"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="id"
      (click)="toggle()"
      (mouseenter)="show()"
    >
      <app-icon name="question-circle" />
    </button>
    <div #pop class="kit-help-pop" [id]="id" popover="auto" role="dialog" [attr.aria-label]="heading()" (toggle)="toggled($event)">
      <p class="title">{{ heading() }}</p>
      @for (p of paragraphs(); track $index) {
        <p>{{ p }}</p>
      }
      <ng-content />
    </div>
  `,
  styles: `
    :host { display: inline; }
    .hint {
      display: inline-flex; min-height: 0; padding: 0 0 0 0.375rem; border: 0; background: none;
      color: var(--color-text-muted); font-size: 0.8em; font-weight: 400; line-height: 1; cursor: help;
      vertical-align: middle;
    }
    .hint:hover, .hint:focus-visible { background: none; color: var(--color-text); }
    .kit-help-pop {
      inset: auto; margin: 0; max-width: min(26rem, calc(100vw - 1rem)); padding: var(--space-3) var(--space-4);
      font-size: var(--font-size-s); font-weight: 400; color: var(--color-text);
      background: var(--color-surface-raised); border: 1px solid var(--color-border);
      border-radius: var(--radius-l); box-shadow: var(--shadow-pop);
    }
    .kit-help-pop:not(:popover-open) { display: none; }
    .kit-help-pop p, .kit-help-pop ::ng-deep p { margin: 0 0 var(--space-2); }
    .kit-help-pop p:last-child, .kit-help-pop ::ng-deep p:last-child { margin-bottom: 0; }
    /* The box's title, and a projected <p class="title"> as a subheading inside it (ng-deep: projected
       content carries the call site's styles, not these). */
    .kit-help-pop .title, .kit-help-pop ::ng-deep .title { font-weight: 600; }
    .kit-help-pop ::ng-deep * + .title { margin-top: var(--space-3); }
  `,
})
export class HelpHintComponent {
  /** The box's title: normally the headline the icon sits beside. */
  readonly heading = input.required<string>();
  /** One string per paragraph. */
  readonly paragraphs = input<string[]>([]);
  // Richer content (a command with a copy button, a list) is projected after the paragraphs; a
  // <p class="title"> in it reads as a subheading.

  protected readonly id = `app-help-${++seq}`;
  protected readonly open = signal(false);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly pop = viewChild.required<ElementRef<HTMLElement>>('pop');
  private stop: (() => void) | null = null;
  /** What the open box is placed against: the "?" unless show() was given another element. */
  private anchor: HTMLElement | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop?.());
  }

  /**
   * Opens the box; public so a control elsewhere (a "replace" pill) can point at this help. Given
   * that control as `anchor`, the box opens next to it rather than next to the "?" — which may be a
   * screen away, so the box would appear somewhere the reader is not looking.
   */
  show(anchor?: HTMLElement): void {
    const pop = this.pop().nativeElement;
    if (!hasPopover(pop)) return;
    if (pop.matches(':popover-open')) {
      // A hover over the "?" leaves an open box where it is; another control moves it to itself.
      if (anchor && anchor !== this.anchor) {
        this.anchor = anchor;
        this.follow();
      }
      return;
    }
    this.anchor = anchor ?? null;
    pop.showPopover();
  }

  protected toggle(): void {
    const pop = this.pop().nativeElement;
    if (!hasPopover(pop)) return;
    if (pop.matches(':popover-open')) pop.hidePopover();
    else {
      this.anchor = null;
      pop.showPopover();
    }
  }

  protected toggled(e: Event): void {
    const opened = (e as ToggleEvent).newState === 'open';
    this.open.set(opened);
    if (opened) this.follow();
    else {
      this.stop?.();
      this.stop = null;
      this.anchor = null;
    }
  }

  /** Places the box against its anchor, kept inside the page's content column (<main>) where it fits. */
  private follow(): void {
    this.stop?.();
    const anchor = this.anchor?.isConnected ? this.anchor : this.trigger().nativeElement;
    this.stop = place(anchor, this.pop().nativeElement, 'bottom', { within: anchor.closest('main') });
  }
}
