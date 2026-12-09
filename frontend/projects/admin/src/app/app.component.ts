import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import {
  Avatar, Icon, Menu, type NavItem, SessionService, ShellComponent, SignedOutComponent, Theme,
} from '@acme/shared';
import { RefusalComponent } from './refusal.component';

/** Where a member of staff can go (staff-activity D11): the four lists. */
export const STAFF_NAV: NavItem[] = [
  { path: '/domains', label: 'Domains', icon: 'globe' },
  { path: '/accounts', label: 'Accounts', icon: 'building' },
  { path: '/people', label: 'People', icon: 'team' },
  { path: '/log', label: 'Staff log', icon: 'eye' },
];

/**
 * The staff console's frame: the customer console's shell, told apart by its violet accent and the
 * Staff badge (redesign-ui-idp-kit D7) — a member of staff has both open, and two consoles that look
 * identical is how somebody reads the wrong one.
 *
 * Three states, decided by `/api/admin/me`:
 *   - nobody signed in: the shared signed-out screen, whose button starts the STAFF application's
 *     sign-in (/api/admin/auth/login, through API_ROOT);
 *   - signed in, not staff: the bar and the refusal screen, and nothing else — no navigation and no
 *     router outlet, so not one data request is made (staff-console, "refuses a non-staff session");
 *   - staff: the navigation and the screens.
 */
@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, ShellComponent, SignedOutComponent, Avatar, Icon, Menu, RefusalComponent],
  template: `
    @if (session.signedOut()) {
      <app-signed-out blurb="Staff console" action="Sign in" idpLabel="auth.localhost" />
    } @else if (session.me(); as me) {
      <app-shell home="/" badge="Staff" tone="staff" [nav]="me.staff ? nav : []">
        <div shellIdentity class="identity">
          <app-menu class="user-menu" triggerClass="ghost user-trigger" [label]="me.displayName + ', user menu'">
            <span trigger class="who">
              <app-avatar [name]="me.displayName" />
              <span class="who-name">{{ me.displayName }}</span>
            </span>
            <div class="menu-me">
              <strong>{{ me.displayName }}</strong>
              <span class="kit-pill" [class.info]="me.staff">{{ me.staff ? 'staff' : 'not staff' }}</span>
            </div>
            <div role="separator"></div>
            <!-- One item that offers the other mode; the effective mode includes the system's. -->
            <button type="button" role="menuitem" (click)="theme.toggle()">
              <app-icon [name]="theme.mode() === 'dark' ? 'sun' : 'moon'" />{{ theme.mode() === 'dark' ? 'Light mode' : 'Dark mode' }}
            </button>
            <div role="separator"></div>
            <button type="button" role="menuitem" (click)="session.signOut()"><app-icon name="logout" />Sign out</button>
          </app-menu>
        </div>
        @if (me.staff) {
          <router-outlet />
        } @else {
          <app-refusal />
        }
      </app-shell>
    }
  `,
  styles: [
    `
      .identity {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        min-width: 0;
      }
      .who {
        display: inline-flex;
        align-items: center;
        gap: var(--space-2);
        min-width: 0;
      }
      .who-name {
        max-width: 12rem;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      :host ::ng-deep .user-trigger {
        padding-inline: var(--space-1) var(--space-2);
      }
      .menu-me {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: var(--space-1);
        padding: var(--space-2) var(--space-3);
        white-space: normal;
      }
      @media (max-width: 48rem) {
        .who-name {
          display: none;
        }
        :host ::ng-deep .user-trigger {
          padding-inline: var(--space-1);
        }
      }
    `,
  ],
})
export class AppComponent {
  protected readonly session = inject(SessionService);
  protected readonly theme = inject(Theme);
  protected readonly nav = STAFF_NAV;
}
