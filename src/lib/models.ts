import config from '../config/models.json';
import type { Version } from './types';

/** The model that plays a role in a version. Throws for an unknown role, so nothing falls back silently. */
export function modelFor(version: Version, roleId: string): string {
  const model = (config[String(version) as '1' | '2'] as Record<string, string> | undefined)?.[roleId];
  if (!model) throw new Error(`No model configured for ${roleId} in version ${version}`);
  return model;
}

export function isVersion(value: unknown): value is Version {
  return value === 1 || value === 2;
}
