/**
 * The staff API's rows (`/api/admin/**`, staff-activity design D10). Read-only views assembled across
 * accounts; none carries a challenge value, a key, a node or client address, or audit before/after
 * state (D9), so nothing here can show one.
 */

/** The three activation states of a challenge name, as the customer console's chips. */
export type StaffDomainState = 'active' | 'waiting' | 'not-resolving';
export type StaffPeriod = 7 | 30 | 90;

export interface StaffAccountRef {
  id: string;
  name: string;
  kind: 'personal' | 'team';
  suspended: boolean;
}

export interface StaffPersonRef {
  id: string;
  displayName: string;
  email: string | null;
}

/** One row of `GET /api/admin/domains`: one challenge name and every domain name on it. */
export interface StaffDomain {
  id: string;
  names: string[];
  state: StaffDomainState;
  createdAt: string;
  account: StaffAccountRef;
  project: { id: string; slug: string; name: string };
  owner: StaffPersonRef;
  /** `console` (a person), `cli`, `system`; all null when no creation entry exists. */
  addedBy: { source: 'console' | 'cli' | 'system' | null; userId: string | null; displayName: string | null };
  use: {
    days: number;
    challenges: number;
    unqueried: number;
    queries: number;
    lastPublishedAt: string | null;
    /** Challenges per 24 hours over the period, oldest first; sums to `challenges`. */
    daily: number[];
    /** Challenges in the period before this one, for the trend. */
    previous: number;
  };
}

/**
 * The domains list's state counts (`X-State-Counts`), under every filter but the state: how many rows
 * each state pill would show. `unqueried` is not an activation state but the rows with a publication
 * in the period the certificate authority never asked for.
 */
export interface StaffDomainStateCounts {
  active: number;
  waiting: number;
  'not-resolving': number;
  unqueried: number;
}

/** A state filter of the domains list: an activation state, or the rows with unqueried publications. */
export type StaffDomainFilterState = StaffDomainState | 'unqueried';

/** One publication at a challenge name (`GET /api/admin/domains/:id/publications`): never its value. */
export interface StaffPublication {
  id: string;
  publishedAt: string;
  names: string[];
  /** `queried` (asked for at least once), `unqueried` (closed, never asked for), `open` (still published). */
  outcome: 'queried' | 'unqueried' | 'open';
  closedAt: string | null;
  abandoned: boolean;
  queries: number;
  firstQueriedAt: string | null;
}

export interface StaffAccount {
  id: string;
  name: string;
  slug: string;
  kind: 'personal' | 'team';
  suspended: boolean;
  createdAt: string;
  owner: StaffPersonRef;
  members: number;
  projects: number;
  domains: number;
  /** As a domain row's use, across the account's challenge names. */
  use: { days: number; challenges: number; lastPublishedAt: string | null; daily: number[]; previous: number };
  /** Its domains that need a look: not resolving now, and with an unqueried challenge in the period. */
  domainStates: { notResolving: number; unqueried: number };
}

export interface StaffMember {
  user: StaffPersonRef;
  role: string | null;
  owner: boolean;
  joinedAt: string;
  lastSignedInAt: string | null;
}

export interface StaffUser {
  id: string;
  displayName: string;
  email: string | null;
  createdAt: string;
  lastSignedInAt: string | null;
  lastChangeAt: string | null;
  /** The later of the two: when the person was last seen at all. */
  lastActiveAt: string | null;
  /** Their recorded changes in the period, per day as a domain row's use. */
  activity: { days: number; changes: number; daily: number[]; previous: number };
  accounts: number;
  owns: number;
  domainsAdded: number;
}

export interface StaffUserAccount {
  account: StaffAccountRef;
  role: string | null;
  owner: boolean;
  joinedAt: string;
}

export interface StaffChange {
  id: string;
  occurredAt: string;
  /** `userId` is the person's id when the actor is one the service knows (source `console`). */
  actor: { source: string; subject: string | null; displayName: string | null; userId: string | null };
  action: string;
  objectType: string;
  objectLabel: string;
  objectId: string | null;
  /** The challenge name (alias id) a domain's entry is about, while it exists: its row links there. */
  aliasId: string | null;
  account: { id: string; name: string | null } | null;
  projectId: string | null;
}

/**
 * One entry of the staff log: several reads shown once — a look at one account, person or domain (the
 * same staff member, no pause over five minutes, `views` the views it took in), or a run of identical
 * reads of one list. `times` reads from `firstAt` to `occurredAt`; the other fields are the newest's.
 */
export interface StaffRead {
  id: string;
  occurredAt: string;
  firstAt: string;
  times: number;
  views: string[];
  actor: { subject: string; displayName: string };
  view: string;
  params: Record<string, string> | null;
  targetAccount: { id: string; name: string | null } | null;
  targetUser: { id: string; displayName: string | null } | null;
  targetDomain: { id: string; name: string | null } | null;
  resultCount: number;
}
