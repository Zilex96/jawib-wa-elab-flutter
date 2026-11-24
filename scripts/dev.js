import { spawn } from 'child_process';

console.log('🚀 تشغيل لعبة «جاوب والعب» (الخادم والواجهة)...');

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

const server = spawn(npmCmd, ['--workspace=@jawib/server', 'run', 'dev'], {
  stdio: 'inherit',
  shell: true,
});

const web = spawn(npmCmd, ['--workspace=@jawib/web', 'run', 'dev'], {
  stdio: 'inherit',
  shell: true,
});

process.on('SIGINT', () => {
  server.kill('SIGINT');
  web.kill('SIGINT');
  process.exit();
});
