import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const webDeployDir = path.join(rootDir, 'web-deploy');
const artPhysicsDir = path.join(rootDir, 'apps', 'artphysics');
const artPhysicsDistDir = path.join(artPhysicsDir, 'dist');
const isWin = process.platform === 'win32';

function runNpm(args, label, cwd = rootDir) {
  console.log(`\n[ArtemiStudio Build] ${label}...`);
  const res = spawnSync(isWin ? 'npm.cmd' : 'npm', args, {
    cwd,
    stdio: 'inherit',
    shell: isWin,
  });
  if (res.status !== 0) {
    throw new Error(`Fallo en paso "${label}" (exit ${res.status ?? 1})`);
  }
}

// 1. Limpiar salida anterior y compilar Portal en web-deploy/
fs.rmSync(webDeployDir, { recursive: true, force: true });
runNpm(['--workspace=@artemistudio/portal', 'run', 'build'], 'Portal ArtemiStudio (/)');

// 2. Compilar ArtElectrics en web-deploy/artelectrics/
runNpm(['--workspace=@cad/app-client', 'run', 'build'], 'ArtElectrics (/artelectrics/)');

// 3. Instalar dependencias aisladas de ArtPhysics solo si faltan (ej. Netlify CI) y compilar
if (!fs.existsSync(path.join(artPhysicsDir, 'node_modules', 'vite'))) {
  runNpm(
    ['install', '--no-audit', '--no-fund', '--legacy-peer-deps'],
    'Instalar dependencias aisladas de ArtPhysics',
    artPhysicsDir
  );
}
runNpm(['run', 'build'], 'ArtPhysics (/artphysics/)', artPhysicsDir);

// 4. Ensamblar ArtPhysics en web-deploy/artphysics/
const targetArtPhysicsDir = path.join(webDeployDir, 'artphysics');
fs.rmSync(targetArtPhysicsDir, { recursive: true, force: true });
fs.cpSync(artPhysicsDistDir, targetArtPhysicsDir, { recursive: true, force: true });

// 5. Verificar puntos de entrada
const requiredEntries = [
  path.join(webDeployDir, 'index.html'),
  path.join(webDeployDir, 'artelectrics', 'index.html'),
  path.join(webDeployDir, 'artphysics', 'index.html'),
];
for (const entry of requiredEntries) {
  if (!fs.existsSync(entry)) {
    throw new Error(`Falta archivo esperado tras el build unificado: ${entry}`);
  }
}

console.log('\n[ArtemiStudio Build] Build unificado completado en web-deploy/:');
console.log('  - /               -> ArtemiStudio Portal');
console.log('  - /artelectrics/  -> ArtElectrics');
console.log('  - /artphysics/    -> ArtPhysics');
