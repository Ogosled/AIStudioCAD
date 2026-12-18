import { spawn } from 'node:child_process';

const isWin = process.platform === 'win32';
const cmd = isWin ? 'npx.cmd' : 'npx';

const child = spawn(cmd, ['vitest', 'run', '--reporter=dot'], {
  shell: isWin,
  stdio: 'inherit',
});

child.on('close', (code) => {
  process.exit(code ?? 0);
});
