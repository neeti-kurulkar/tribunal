import type { RoleOutcome, RoleRequest } from './types';

/** Sends one role to the server. A refused request is thrown, and the run shows it as that role's failure. */
export async function callRoleOverHttp(request: RoleRequest): Promise<RoleOutcome> {
  let response: Response;
  try {
    response = await fetch('/api/role', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
  } catch {
    throw new Error('Could not reach the server. Check your connection.');
  }
  const body = (await response.json().catch(() => null)) as
    | (RoleOutcome & { error?: undefined })
    | { error: string; details?: string[] }
    | null;
  if (!response.ok || !body || 'error' in body && body.error) {
    const err = body && 'error' in body && body.error ? body : { error: `The server answered ${response.status}.`, details: [] };
    const details = 'details' in err && err.details?.length ? ` ${err.details.join(' ')}` : '';
    throw new Error(`${err.error}${details}`);
  }
  return body as RoleOutcome;
}
