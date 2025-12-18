import { spawn } from 'child_process';
import { resolve } from 'path';

interface CommandResult {
  exitCode: number;
  stdout: string;
  stderr: string;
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

describe('docker run (e2e)', () => {
  jest.setTimeout(10 * 60 * 1000);

  it('starts the backend container default CMD', async () => {
    const repoRoot = resolve(__dirname, '../..');

    const buildResult = await runCommand('docker', ['compose', 'build', 'backend'], repoRoot);
    if (buildResult.exitCode !== 0) {
      throw new Error(
        `docker compose build backend failed (exit ${buildResult.exitCode})\n\nSTDOUT:\n${buildResult.stdout}\n\nSTDERR:\n${buildResult.stderr}`,
      );
    }

    const containerName = `xlist-backend-test-${Date.now()}`;

    const runResult = await runCommand(
      'docker',
      [
        'run',
        '-d',
        '--rm',
        '--name',
        containerName,
        '-e',
        'PORT=3000',
        '-e',
        'DB_PATH=/app/data/test.sqlite',
        '-e',
        'JWT_SECRET=test-secret',
        '-e',
        'JWT_EXPIRES_IN=24h',
        'xlist-backend:latest',
      ],
      repoRoot,
    );

    if (runResult.exitCode !== 0) {
      throw new Error(
        `docker run failed (exit ${runResult.exitCode})\n\nSTDOUT:\n${runResult.stdout}\n\nSTDERR:\n${runResult.stderr}`,
      );
    }

    try {
      await delay(1500);

      const inspectResult = await runCommand(
        'docker',
        ['inspect', '--format', '{{.State.Running}}', containerName],
        repoRoot,
      );

      if (inspectResult.exitCode !== 0 || inspectResult.stdout.trim() !== 'true') {
        const logsResult = await runCommand('docker', ['logs', containerName], repoRoot);
        throw new Error(
          `container did not stay running\n\nINSPECT:\n${inspectResult.stdout}\n${inspectResult.stderr}\n\nLOGS:\n${logsResult.stdout}\n${logsResult.stderr}`,
        );
      }
    } finally {
      await runCommand('docker', ['stop', containerName], repoRoot);
    }
  });
});

