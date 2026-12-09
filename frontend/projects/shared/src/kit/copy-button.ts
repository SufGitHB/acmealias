import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, signal } from '@angular/core';
import { Icon } from './icon';
import { Tooltip } from './tooltip';

/**
 * <app-copy-button [value]="secret" label="Copy secret" />: the icon button beside a `.kit-code`
 * value. It writes the value to the clipboard and shows a check for two seconds. Clipboard access
 * can be denied; the value is on screen to select by hand, so a refusal changes nothing visible.
 */
@Component({
  selector: 'app-copy-button',
  imports: [Icon, Tooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="icon-btn" [attr.aria-label]="label()" [appTooltip]="copied() ? 'Copied' : label()" (click)="copy()">
      <app-icon [name]="copied() ? 'check' : 'copy'" />
    </button>
  `,
  styles: `:host { display: inline-flex; flex: none; margin-left: auto; }`,
})
export class CopyButton {
  readonly value = input.required<string>();
  readonly label = input('Copy');

  protected readonly copied = signal(false);
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected copy(): void {
    navigator.clipboard?.writeText(this.value()).then(
      () => {
        this.copied.set(true);
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.copied.set(false), 2000);
      },
      () => undefined,
    );
  }
}
