import { createRequire } from 'module';
import { existsSync } from 'fs';
import { execSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

process.env.NODE_ENV = 'production';

const distServerPath = path.join(__dirname, 'dist', 'server.cjs');
const distIndexPath = path.join(__dirname, 'dist', 'index.html');

// Garante o build caso o ambiente de hospedagem tenha iniciado server.js diretamente sem rodar npm run build antes
if (!existsSync(distServerPath) || !existsSync(distIndexPath)) {
  console.log('[CRM Server] Build de produção não encontrado. Executando npm run build...');
  execSync('npm run build', { stdio: 'inherit', cwd: __dirname });
}

const require = createRequire(import.meta.url);
require(distServerPath);
