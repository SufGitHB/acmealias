import { ChangeDetectionStrategy, Component, computed, viewChild } from '@angular/core';
import { PageHeaderComponent, StaffDomainsTable } from '@acme/shared';

/** The start screen (staff-activity D11): every domain, across accounts. */
@Component({
  selector: 'app-staff-domains',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeaderComponent, StaffDomainsTable],
  template: `
    <app-page-header title="Domains" [subtitle]="subtitle()" />
    <app-staff-domains-table />
  `,
})
export class DomainsComponent {
  private readonly table = viewChild(StaffDomainsTable);

  /**
   * The rows the list holds (challenge names, the unit of every staff count) and the period counted;
   * "0 of 13 domains" while a filter narrows it.
   */
  protected readonly subtitle = computed(() => {
    const t = this.table();
    return t ? `${t.countLine()} · last ${t.days()} days` : '';
  });
}
