import { spawn } from 'child_process';
import { resolve } from 'path';

interface CommandResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

interface AuthResponse {
  accessToken: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readStringField(record: Record<string, unknown>, field: string): string {
  const value = record[field];
  if (typeof value !== 'string') {
    throw new Error(`Expected string field: ${field}`);
  }
  return value;
}

function readAuthResponse(body: unknown): AuthResponse {
  if (!isRecord(body)) {
    throw new Error('Expected object body');
  }
  const accessToken = readStringField(body, 'accessToken');
  return { accessToken };
}

function runCommand(command: string, args: string[], cwd: string): Promise<CommandResult> {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(command, args, {
      cwd,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: process.env,
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString('utf8');
    });

    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf8');
    });

    child.on('error', (err: Error) => {
      rejectPromise(err);
    });

    child.on('close', (code: number | null) => {
      resolvePromise({ exitCode: code ?? -1, stdout, stderr });
    });
  });
}

function delay(ms: number): Promise<void> {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
}

async function waitForGet(url: string, timeoutMs: number): Promise<Response> {
  const startedAt = Date.now();
  let lastError: unknown = undefined;

  while (Date.now() - startedAt < timeoutMs) {
    try {
      const response = await fetch(url, { headers: { Accept: 'text/html' } });
      if (response.ok) {
        return response;
      }
    } catch (err: unknown) {
      lastError = err;
    }
    await delay(250);
  }

  if (lastError instanceof Error) {
    throw new Error(`Timed out waiting for GET ${url}: ${lastError.message}`);
  }
  throw new Error(`Timed out waiting for GET ${url}`);
}

describe('docker fullstack (e2e)', () => {
  jest.setTimeout(15 * 60 * 1000);

  it('serves the Angular build and API from a single container', async () => {
    const repoRoot = resolve(__dirname, '../../..');
    const tag = `xlist-fullstack-test:${Date.now()}`;
    const containerName = `xlist-fullstack-${Date.now()}`;

    const buildResult = await runCommand('docker', ['build', '-t', tag, '.'], repoRoot);
    if (buildResult.exitCode !== 0) {
      throw new Error(
        `docker build failed (exit ${buildResult.exitCode})\n\nSTDOUT:\n${buildResult.stdout}\n\nSTDERR:\n${buildResult.stderr}`,
      );
    }

    const runResult = await runCommand(
      'docker',
      [
        'run',
        '-d',
        '--rm',
        '--name',
        containerName,
        '-p',
        '0:3000',
        '-e',
        'PORT=3000',
        '-e',
        'DB_PATH=/app/data/test.sqlite',
        '-e',
        'JWT_SECRET=test-secret',
        '-e',
        'JWT_EXPIRES_IN=24h',
        tag,
      ],
      repoRoot,
    );

    if (runResult.exitCode !== 0) {
      throw new Error(
        `docker run failed (exit ${runResult.exitCode})\n\nSTDOUT:\n${runResult.stdout}\n\nSTDERR:\n${runResult.stderr}`,
      );
    }

    try {
      const portResult = await runCommand(
        'docker',
        [
          'inspect',
          '--format',
          '{{(index (index .NetworkSettings.Ports "3000/tcp") 0).HostPort}}',
          containerName,
        ],
        repoRoot,
      );

      if (portResult.exitCode !== 0) {
        throw new Error(
          `docker inspect failed (exit ${portResult.exitCode})\n\nSTDOUT:\n${portResult.stdout}\n\nSTDERR:\n${portResult.stderr}`,
        );
      }

      const hostPort = Number(portResult.stdout.trim());
      if (!Number.isFinite(hostPort) || hostPort <= 0) {
        throw new Error(`Invalid host port: "${portResult.stdout.trim()}"`);
      }

      const baseUrl = `http://localhost:${hostPort}`;

      const indexRes = await waitForGet(`${baseUrl}/`, 15_000);
      expect(indexRes.status).toBe(200);
      const indexHtml = await indexRes.text();
      expect(indexHtml.includes('<title>XList</title>')).toBe(true);
      expect(indexHtml.includes('<app-root')).toBe(true);

      const deepLinkRes = await waitForGet(`${baseUrl}/app/lists`, 15_000);
      expect(deepLinkRes.status).toBe(200);
      const deepLinkHtml = await deepLinkRes.text();
      expect(deepLinkHtml.includes('<app-root')).toBe(true);

      const email = `docker-${Date.now()}@example.com`;
      const password = 'password-123';

      const registerRes = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      expect(registerRes.status).toBe(201);
      const registerBody: unknown = await registerRes.json();
      const { accessToken } = readAuthResponse(registerBody);

      const listsRes = await fetch(`${baseUrl}/api/lists?isTemplate=0`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      expect(listsRes.status).toBe(200);
      const listsBody: unknown = await listsRes.json();
      expect(Array.isArray(listsBody)).toBe(true);

      const docsRes = await fetch(`${baseUrl}/api/docs`, { headers: { Accept: 'text/html' } });
      expect(docsRes.status).toBe(200);
      const docsHtml = await docsRes.text();
      expect(docsHtml.toLowerCase().includes('swagger')).toBe(true);
    } finally {
      await runCommand('docker', ['stop', containerName], repoRoot);
      await runCommand('docker', ['image', 'rm', '-f', tag], repoRoot);
    }
  });
});
