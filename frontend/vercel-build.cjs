const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('Current working directory:', process.cwd());

const inRoot = fs.existsSync(path.join(process.cwd(), 'frontend', 'package.json'));

if (inRoot) {
  console.log('Detected repo root. Entering frontend directory...');
  process.chdir('frontend');
} else {
  console.log('Already inside frontend directory.');
}

console.log('Installing frontend dependencies...');
execSync('npm install', { stdio: 'inherit' });

console.log('Building Vite frontend...');
execSync('npm run build', { stdio: 'inherit' });

// Ensure dist is available at both root ./dist and ./frontend/dist
if (inRoot) {
  const rootDist = path.join('..', 'dist');
  console.log('Mirroring build output to root dist directory...');
  fs.cpSync('dist', rootDist, { recursive: true });
}

console.log('Vercel build completed successfully!');
