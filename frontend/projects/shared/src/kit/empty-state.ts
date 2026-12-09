import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon } from './icon';
import type { IconName } from './icons';

/**
 * <app-empty-state icon="projects" title="No projects yet">One line.<button actions …/></app-empty-state>:
 * what a list says when there is nothing in it AND the next step is obvious (an empty account, a new
 * project). An icon, a short title, at most one muted line (the content), and the action that fills
 * the list ([actions]). A list that is empty because a filter matched nothing does not use this: one
 * muted `.kit-empty` line is enough there.
 */
@Component({
  selector: 'app-empty-state',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-icon class="mark" [name]="icon()" />
    <p class="title">{{ title() }}</p>
    <p class="kit-hint line"><ng-content /></p>
    <div class="kit-actions"><ng-content select="[actions]" /></div>
  `,
  styles: `
    :host { display: flex; flex-direction: column; align-items: center; gap: var(--space-2); padding: var(--space-6) var(--space-4); text-align: center; }
    .mark { font-size: 1.75rem; color: var(--color-text-muted); }
    .title { margin: 0; font-weight: 600; color: var(--color-text); }
    .line { margin: 0; max-width: 32rem; }
    .line:empty { display: none; }
    .kit-actions:empty { display: none; }
    .kit-actions { margin-top: var(--space-2); justify-content: center; }
  `,
})
export class EmptyState {
  readonly icon = input<IconName>('info');
  readonly title = input.required<string>();
}
