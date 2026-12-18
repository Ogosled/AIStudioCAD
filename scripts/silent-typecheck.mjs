import { spawn } from 'node:child_process';

const isWin = process.platform === 'win32';
const cmd = isWin ? 'npx.cmd' : 'npx';
const child = spawn(cmd, ['tsc', '--noEmit'], {
  shell: isWin,
  stdio: ['ignore', 'pipe', 'pipe'],
});

let output = '';
child.stdout.on('data', (data) => {
  output += data.toString();
});
child.stderr.on('data', (data) => {
  output += data.toString();
});

child.on('close', (code) => {
  if (code === 0) {
    console.log('✅ TYPECHECK_OK');
    process.exit(0);
  } else {
    console.error('❌ TYPECHECK_FAILED');
    const lines = output
      .split('\n')
      .map((line) => line.trimEnd())
      .filter((line) => line.length > 0 && !line.includes('node:internal'))
      .slice(0, 10);
    for (const line of lines) {
      console.error(line);
    }
    process.exit(code ?? 1);
  }
});
