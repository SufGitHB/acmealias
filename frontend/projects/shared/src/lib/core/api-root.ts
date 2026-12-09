import { InjectionToken } from '@angular/core';

/**
 * The API tree a console talks to: `/api/v1` for the customer console, `/api/admin` for the staff
 * console (staff-activity, task 8.1). The session's `/me`, sign-in and sign-out, and `ApiService`'s
 * root calls are all under it, so one provider in an application's config points the shared services
 * at its own tree. The default is the customer's, so the console needs no provider at all.
 */
export const API_ROOT = new InjectionToken<string>('API_ROOT', { providedIn: 'root', factory: () => '/api/v1' });
