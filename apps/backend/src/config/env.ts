export interface Env {
  PORT: number;
  DB_PATH: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
}

function requireString(input: Record<string, unknown>, key: string): string {
  const value = input[key];
  if (typeof value !== 'string') {
    throw new Error(`Missing or invalid env var: ${key}`);
  }
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error(`Missing or invalid env var: ${key}`);
  }
  return trimmed;
}

function parsePort(input: Record<string, unknown>, key: string, fallback: number): number {
  const value = input[key];
  if (typeof value !== 'string' || !value.trim()) {
    return fallback;
  }
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`Invalid env var: ${key}`);
  }
  return parsed;
}

export function validateEnv(input: Record<string, unknown>): Env {
  return {
    PORT: parsePort(input, 'PORT', 3000),
    DB_PATH: requireString(input, 'DB_PATH'),
    JWT_SECRET: requireString(input, 'JWT_SECRET'),
    JWT_EXPIRES_IN: requireString(input, 'JWT_EXPIRES_IN'),
  };
}

