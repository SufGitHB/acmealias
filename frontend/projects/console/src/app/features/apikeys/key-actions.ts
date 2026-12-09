import { firstValueFrom } from 'rxjs';
import { ApiKeyCreated, ApiKeyRowLike, ApiService, confirm, Dialogs } from '@acme/shared';
import { openApiKeyRevealModal } from './apikey-reveal.modal';

/**
 * Rotation and revocation, the same for a project key and a system key.
 *
 * ROTATE IS CONFIRMED because it is not a refresh: it mints a second live credential with the same
 * authority. The service leaves the old key working (design D3: create, deploy, then revoke — so the
 * window between the two never has a gap), and the dialog says exactly that. The successor's secret
 * is shown once, in the same undismissable reveal a creation uses.
 *
 * Both resolve true when something changed, so the caller reloads its list.
 */
export async function rotateKey(dialogs: Dialogs, api: ApiService, k: ApiKeyRowLike): Promise<boolean> {
  const ok = await confirm(dialogs, {
    title: `Rotate ${keyName(k)}?`,
    message: 'A new key with the same settings. The old one keeps working until you revoke it.',
    detail: k.note ? k.identifier : undefined,
    okText: 'Rotate',
  });
  if (!ok) return false;
  const created = await firstValueFrom(api.post<ApiKeyCreated>(`/keys/${k.id}/rotate`));
  openApiKeyRevealModal(dialogs, created);
  return true;
}

export async function revokeKey(dialogs: Dialogs, api: ApiService, k: ApiKeyRowLike): Promise<boolean> {
  const ok = await confirm(dialogs, {
    title: `Revoke ${keyName(k)}?`,
    message: 'Anything using it fails from now on. This cannot be undone.',
    detail: k.note ? k.identifier : undefined,
    okText: 'Revoke',
    danger: true,
  });
  if (!ok) return false;
  await firstValueFrom(api.delete(`/keys/${k.id}`));
  return true;
}

/** A key as people know it: its note in quotes, or its identifier when it has none. */
function keyName(k: ApiKeyRowLike): string {
  return k.note ? `“${k.note}”` : k.identifier;
}
