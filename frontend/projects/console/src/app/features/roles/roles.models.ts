/** JSON shapes for roles, grants and membership (`backend/internal/httpapi/admin_accounts.go`). */

/**
 * One grant a role or key holds: [type, identifier, action] plus the inheritance flag.
 *
 * The identifier has exactly TWO forms — a wildcard (`objectId` absent) or one object id. A third,
 * a typed predicate, was carried as an always-null slot for a while after the DNS product it was
 * built for went; migration 000003 dropped the column, so nothing can produce one.
 */
export interface Grant {
  type: string;
  objectId?: string | null;
  action: string;
  inheritable: boolean;
  /** The grant written the way the design writes them, so a listing needs no assembly. */
  summary?: string;
}

export interface Role {
  id: string;
  name: string;
  description: string;
  /**
   * The account's fixed role: every action on every object of that account. Uneditable and
   * undeletable, and always with at least one member — it is the way back into an account, so
   * nothing may take it away one edit at a time.
   */
  unrestricted: boolean;
  grants: Grant[];
}

export interface Member {
  id: string;
  userId: string;
  subject: string;
  displayName: string;
  /**
   * The address this person signs in with, learned from the identity provider's id token.
   *
   * ABSENT for somebody this service has never seen sign in — a member added by subject from the
   * command line, before they first arrive. The roster renders the name alone in that case rather
   * than an empty pair of brackets.
   */
  email?: string;
  /**
   * ABSENT for a member who holds no role.
   *
   * That is somebody who accepted an invitation and is waiting for one to be assigned, and it is
   * a legal state rather than a broken row: an invitation offers membership and names no role, so
   * "in the account" and "allowed to do things in the account" became two steps. Such a member is
   * authorised for NOTHING until the second step happens.
   *
   * Optional rather than an empty string, so the screen can tell "no role" from "a role whose
   * name did not load" — the first is a state to act on and the second is a bug.
   */
  roleId?: string | null;
  roleName?: string;
  /**
   * The person this account is billed to. Exactly one member is, always.
   *
   * They cannot be removed from the unrestricted role — the account has to be transferred first —
   * so the roster labels them rather than offering a Remove button the service answers 409 to.
   */
  owner: boolean;
}

/** The wildcard, spelled once. */
export const ANY = '*';

/** The object types a grant can name. */
export const OBJECT_TYPES = [
  { value: ANY, label: 'Anything in this account' },
  { value: 'project', label: 'Project' },
  { value: 'load_balancer', label: 'Load balancer' },
  { value: 'lb_node', label: 'Node' },
  { value: 'domain', label: 'Domain' },
  { value: 'alias', label: 'Alias' },
  { value: 'api_key', label: 'API key' },
];

/** The actions a grant can confer, in the vocabulary the service authorizes against. */
export const ACTIONS = [
  { value: ANY, label: 'Everything' },
  { value: 'inventory.view', label: 'Read inventory' },
  { value: 'inventory.write', label: 'Write inventory' },
  { value: 'dns.plan', label: 'Read DNS plans and verification' },
  { value: 'key.write', label: 'Create and revoke API keys' },
  { value: 'key.secret.view', label: 'See a key secret once, at creation' },
  { value: 'challenge.publish', label: 'Publish challenge values' },
  { value: 'challenge.withdraw', label: 'Withdraw challenge values' },
];

/** One column of the role matrix: an area of the product, and the levels a grant can give in it. */
export interface GrantArea {
  label: string;
  levels: { action: string; label: string; tone: '' | 'info' | 'warn'; title: string }[];
}

/**
 * The grant actions (backend/internal/authz/permissions.go, plus the two challenge actions) grouped
 * by what they are about, so a role reads as a row of a matrix — Inventory: view, edit; Keys: edit,
 * secret — rather than as a heap of codes. `inventory.view` also opens the audit log (the service
 * authorizes both with it), which its tooltip says rather than a column of its own that would only
 * ever repeat Inventory's.
 */
export const GRANT_AREAS: GrantArea[] = [
  { label: 'Projects', levels: [{ action: 'project.admin', label: 'admin', tone: 'warn', title: 'Create and delete projects' }] },
  {
    label: 'Inventory',
    levels: [
      { action: 'inventory.view', label: 'view', tone: '', title: 'View projects, nodes, domains and the audit log' },
      { action: 'inventory.write', label: 'edit', tone: 'info', title: 'Create, change and delete nodes and domains' },
    ],
  },
  { label: 'DNS checks', levels: [{ action: 'dns.plan', label: 'run', tone: 'info', title: 'Run DNS verification and read its results' }] },
  {
    label: 'Keys',
    levels: [
      { action: 'key.write', label: 'edit', tone: 'info', title: 'Create, rotate and revoke API keys' },
      { action: 'key.secret.view', label: 'secret', tone: 'warn', title: 'See a key secret once, at creation' },
    ],
  },
  {
    label: 'Challenges',
    levels: [
      { action: 'challenge.publish', label: 'publish', tone: 'info', title: 'Publish challenge values' },
      { action: 'challenge.withdraw', label: 'withdraw', tone: 'info', title: 'Withdraw challenge values' },
    ],
  },
];
