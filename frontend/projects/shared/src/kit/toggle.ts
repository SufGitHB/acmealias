import { ChangeDetectionStrategy, Component, forwardRef, input, model, output, signal } from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/**
 * <app-toggle [(ngModel)]="enabled" name="enabled">Observe certificates</app-toggle>, or
 * <app-toggle [checked]="on" (changed)="set($event)">: a boolean setting as a switch (design D6). A
 * native checkbox with role="switch" under the look, so keyboard, form and screen reader work as
 * usual. It is a ControlValueAccessor, so the screens' template-driven forms keep `[(ngModel)]`;
 * `label` names it when no text is projected. The idp's Toggle plus the accessor.
 */
@Component({
  selector: 'app-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => Toggle), multi: true }],
  template: `
    <label>
      <input type="checkbox" role="switch" [checked]="checked()" [disabled]="isDisabled()"
        [attr.aria-label]="label() || null" (change)="flip($any($event.target).checked)" (blur)="touched()" />
      <span class="track" aria-hidden="true"></span>
      <span class="text"><ng-content /></span>
    </label>
  `,
  styles: `
    :host { display: inline-flex; }
    label { position: relative; display: inline-flex; align-items: center; gap: var(--space-2); margin: 0; cursor: pointer;
      color: var(--color-text); font-size: var(--font-size-m); font-weight: 400; }
    input { position: absolute; opacity: 0; width: 1px; height: 1px; margin: 0; }
    .track { position: relative; flex: none; width: 2.25rem; height: 1.25rem; border-radius: 999px;
      background: var(--color-border-strong); transition: background-color var(--transition-fast); }
    .track::after { content: ''; position: absolute; top: 0.125rem; left: 0.125rem; width: 1rem; height: 1rem; border-radius: 50%;
      background: var(--color-surface); box-shadow: 0 1px 2px rgb(0 0 0 / 0.25); transition: transform var(--transition-fast); }
    input:checked + .track { background: var(--color-primary); }
    input:checked + .track::after { transform: translateX(1rem); }
    input:focus-visible + .track { box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-primary) 30%, transparent); }
    label:has(input:disabled) { cursor: not-allowed; }
    input:disabled + .track { background: var(--color-border); }
    input:disabled:checked + .track { background: color-mix(in srgb, var(--color-primary) 40%, var(--color-border)); }
    input:disabled + .track::after { background: var(--color-surface-hover); box-shadow: none; }
    input:disabled ~ .text { color: var(--color-text-muted); }
  `,
})
export class Toggle implements ControlValueAccessor {
  readonly checked = model(false);
  readonly disabled = input(false);
  readonly label = input('');
  /** Fires on a change by the user, with the new value. */
  readonly changed = output<boolean>();

  private readonly formDisabled = signal(false);
  protected readonly isDisabled = () => this.disabled() || this.formDisabled();
  private onChange: (v: boolean) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  protected flip(v: boolean): void {
    this.checked.set(v);
    this.onChange(v);
    this.changed.emit(v);
  }

  protected touched(): void {
    this.onTouched();
  }

  writeValue(v: unknown): void {
    this.checked.set(!!v);
  }
  registerOnChange(fn: (v: boolean) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}
