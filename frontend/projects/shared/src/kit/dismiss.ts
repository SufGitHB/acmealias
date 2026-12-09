import { Directive, ElementRef, inject, output } from '@angular/core';

/**
 * Closes a popup: `dismissed` fires on a pointerdown outside the host, on Escape, and when focus moves
 * out of the host (Tab). A focus loss to nowhere is left to the pointerdown, so a click on an item
 * inside the popup still lands. The idp's Dismiss, renamed.
 */
@Directive({
  selector: '[appDismiss]',
  host: { '(document:pointerdown)': 'pointer($event)', '(keydown.escape)': 'dismissed.emit()', '(focusout)': 'focusOut($event)' },
})
export class Dismiss {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly dismissed = output<void>();

  protected pointer(e: Event): void {
    if (!this.host.contains(e.target as Node)) this.dismissed.emit();
  }

  protected focusOut(e: FocusEvent): void {
    const to = e.relatedTarget as Node | null;
    if (to && !this.host.contains(to)) this.dismissed.emit();
  }
}
