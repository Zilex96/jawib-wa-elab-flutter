import { spawn } from 'child_process';
import path from 'path';
import net from 'net';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const flutterDir = path.resolve(rootDir, 'apps', 'flutter_client');

console.log('======================================================');
console.log('  🎮 تشغيل لعبة «جاوب والعب» — عميل Flutter & الخادم');
console.log('  تطوير: محمد المغلق (MJA) | نشر: Grim Games');
console.log('======================================================\n');

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';
const flutterCmd = isWindows ? 'flutter.bat' : 'flutter';

function checkPort(port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(800);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => {
      resolve(false);
    });
    socket.connect(port, '127.0.0.1');
  });
}

let serverProcess = null;
let flutterProcess = null;

async function start() {
  // 1. Check or start Server
  const serverRunning = await checkPort(4000);
  if (serverRunning) {
    console.log('✓ [1/2] خادم اللعبة (Socket.IO) قيد التشغيل مسبقاً على http://localhost:4000');
  } else {
    console.log('⏳ [1/2] جاري تشغيل سيرفر اللعبة على http://localhost:4000...');
    serverProcess = spawn(npmCmd, ['--workspace=@jawib/server', 'run', 'dev'], {
      cwd: rootDir,
      stdio: 'inherit',
      shell: true,
    });
    // Wait for server to bind
    await new Promise((r) => setTimeout(r, 2500));
  }

  // 2. Start Flutter Web
  console.log('\n⏳ [2/2] جاري تشغيل عميل Flutter على متصفح Chrome...');
  console.log('(يرجى الانتظار ثوانٍ حتى تفتح نافذة اللعبة تلقائياً)\n');

  flutterProcess = spawn(flutterCmd, ['run', '-d', 'chrome'], {
    cwd: flutterDir,
    stdio: 'inherit',
    shell: true,
  });

  flutterProcess.on('exit', (code) => {
    console.log(`\nتم إغلاق عميل Flutter (Code: ${code})`);
    cleanup();
  });

  flutterProcess.on('error', (err) => {
    console.error('\nتعذر تشغيل Flutter على متصفح Chrome:', err.message);
    console.log('جاري المحاولة على متصفح Edge...');
    const edgeProcess = spawn(flutterCmd, ['run', '-d', 'edge'], {
      cwd: flutterDir,
      stdio: 'inherit',
      shell: true,
    });
    edgeProcess.on('exit', cleanup);
  });
}

function cleanup() {
  try {
    if (serverProcess && !serverProcess.killed) {
      serverProcess.kill('SIGINT');
    }
    if (flutterProcess && !flutterProcess.killed) {
      flutterProcess.kill('SIGINT');
    }
  } catch (e) {}
  process.exit();
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);

start();
