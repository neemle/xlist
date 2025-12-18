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

describe('docker build (e2e)', () => {
  jest.setTimeout(10 * 60 * 1000);

  it('builds the backend image from apps/backend context', async () => {
    const repoRoot = resolve(__dirname, '../../..');
    const tag = `xlist-backend-context-test:${Date.now()}`;

    const result = await runCommand('docker', ['build', '-t', tag, 'apps/backend'], repoRoot);
    if (result.exitCode !== 0) {
      throw new Error(
        `docker build apps/backend failed (exit ${result.exitCode})\n\nSTDOUT:\n${result.stdout}\n\nSTDERR:\n${result.stderr}`,
      );
    }

    await runCommand('docker', ['image', 'rm', '-f', tag], repoRoot);
  });
});

