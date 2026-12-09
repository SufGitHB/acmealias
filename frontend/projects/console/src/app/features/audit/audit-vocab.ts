import type { IconName } from '@acme/shared';

/**
 * The audit vocabulary in people's words (backend/internal/authz/vocab.go is the source).
 *
 * The log stores machine identifiers — `lb_node.delete`, `api_key` — and they stay in a tooltip and
 * in the expanded row, where somebody matching an entry against a log line needs them. The row
 * itself says "Node deleted" beside a server icon.
 */

/** Object types: label and icon. `load_balancer` is absent: it is no longer written (vocab.go). */
export const OBJECT_TYPES: { value: string; label: string; icon: IconName }[] = [
  { value: 'project', label: 'Project', icon: 'projects' },
  { value: 'lb_node', label: 'Node', icon: 'server' },
  { value: 'domain', label: 'Domain', icon: 'globe' },
  { value: 'alias', label: 'Challenge record', icon: 'link' },
  { value: 'api_key', label: 'Key', icon: 'key' },
  { value: 'session', label: 'Session', icon: 'login' },
  { value: 'role', label: 'Role', icon: 'role' },
  { value: 'member', label: 'Member', icon: 'user' },
  { value: 'invitation', label: 'Invitation', icon: 'mail' },
  { value: 'account', label: 'Account', icon: 'team' },
];

/** Actions, grouped by the object they are about, for the filter's option groups. */
export const ACTION_GROUPS: { label: string; actions: { value: string; label: string }[] }[] = [
  {
    label: 'Projects',
    actions: [
      { value: 'project.create', label: 'Project created' },
      { value: 'project.update', label: 'Project changed' },
      { value: 'project.delete', label: 'Project deleted' },
    ],
  },
  {
    label: 'Nodes',
    actions: [
      { value: 'lb_node.create', label: 'Node added' },
      { value: 'lb_node.update', label: 'Node changed' },
      { value: 'lb_node.delete', label: 'Node deleted' },
    ],
  },
  {
    label: 'Domains',
    actions: [
      { value: 'domain.create', label: 'Domain added' },
      { value: 'domain.delete', label: 'Domain removed' },
      { value: 'alias.create', label: 'Challenge record created' },
      { value: 'alias.delete', label: 'Challenge record removed' },
    ],
  },
  {
    label: 'Keys',
    actions: [
      { value: 'apikey.create', label: 'Key created' },
      { value: 'apikey.rotate', label: 'Key rotated' },
      { value: 'apikey.restrict', label: 'Key restricted' },
      { value: 'apikey.expiry_change', label: 'Key expiry changed' },
      { value: 'apikey.revoke', label: 'Key revoked' },
      { value: 'apikey.expire', label: 'Key expired' },
    ],
  },
  {
    label: 'People and roles',
    actions: [
      { value: 'member.add', label: 'Member added' },
      { value: 'member.remove', label: 'Member removed' },
      { value: 'member.assign_role', label: 'Role assigned' },
      { value: 'role.create', label: 'Role created' },
      { value: 'role.update', label: 'Role changed' },
      { value: 'role.delete', label: 'Role deleted' },
      { value: 'invitation.create', label: 'Invitation sent' },
      { value: 'invitation.resend', label: 'Invitation re-sent' },
      { value: 'invitation.revoke', label: 'Invitation cancelled' },
      { value: 'invitation.accept', label: 'Invitation accepted' },
      { value: 'invitation.decline', label: 'Invitation declined' },
      { value: 'invitation.expire', label: 'Invitation expired' },
      { value: 'session.revoke', label: 'Session ended' },
    ],
  },
  {
    label: 'Account',
    actions: [
      { value: 'account.create', label: 'Account created' },
      { value: 'account.select', label: 'Account selected' },
      { value: 'account.transfer', label: 'Account transferred' },
    ],
  },
];

/**
 * Actions that are said in words but not offered in the filter. account.checkout without a before
 * state is written beside account.create when an account is opened, so it reads "Account created"
 * too — and two "Account created" options in the Event filter are one too many.
 */
const UNLISTED: Record<string, string> = { 'account.checkout': 'Account created' };

const ACTION_LABELS = new Map([...ACTION_GROUPS.flatMap((g) => g.actions.map((a) => [a.value, a.label] as const)), ...Object.entries(UNLISTED)]);
const TYPES = new Map(OBJECT_TYPES.map((t) => [t.value, t]));
const PAST: Record<string, string> = { create: 'created', update: 'changed', delete: 'deleted' };

/**
 * "Node deleted". An action this table does not know (an old `load_balancer.create`, a word added to
 * the service later) is still said in words: its object and its verb, from the identifier.
 *
 * account.checkout is written twice in two senses: beside account.create when an account is opened
 * (no before state), and when credit is added later (a before balance). Only the second is news.
 */
export function eventLabel(action: string, before?: unknown): string {
  if (action === 'account.checkout' && before != null) return 'Credit added';
  const known = ACTION_LABELS.get(action);
  if (known) return known;
  const [obj, verb = ''] = action.split('.');
  const noun = (TYPES.get(obj)?.label ?? obj.replace(/_/g, ' ')).toLowerCase();
  const words = `${noun} ${PAST[verb] ?? verb.replace(/_/g, ' ')}`.trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function objectIcon(type: string): IconName {
  if (type === 'load_balancer') return 'server';
  return TYPES.get(type)?.icon ?? 'history';
}

export function objectTypeLabel(type: string): string {
  return TYPES.get(type)?.label ?? type.replace(/_/g, ' ');
}

/** Field names in an entry's before/after, said as labels. Unknown keys are split from camelCase. */
const FIELD_LABELS: Record<string, string> = {
  projectId: 'Project',
  label: 'Name',
  roleId: 'Role',
  roleName: 'Role',
  ipv4: 'IPv4',
  ipv6: 'IPv6',
  fqdn: 'Domain',
  balanceBefore: 'Balance before',
  balanceAfter: 'Balance after',
  restrictToNodes: 'Only from nodes',
  expiresAt: 'Expires',
  createdAt: 'Created',
  disabledAt: 'Revoked',
  lastUsedAt: 'Last used',
  displayPrefix: 'Display prefix',
};

/**
 * Fields that are the service's bookkeeping rather than what somebody changed: kept behind the
 * expanded row's "All fields", where somebody matching an entry against the database still finds
 * them. Any `…Id` but the two that are said in words (project, role) is one.
 */
const INTERNAL_FIELDS = new Set(['displayPrefix', 'kind', 'lastUsedAt', 'identifier', 'subject', 'userId', 'accountId']);

export function isInternalField(key: string): boolean {
  return INTERNAL_FIELDS.has(key) || (/Id$/.test(key) && key !== 'projectId' && key !== 'roleId');
}

export function fieldLabel(key: string): string {
  if (FIELD_LABELS[key]) return FIELD_LABELS[key];
  const words = key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/_/g, ' ').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
