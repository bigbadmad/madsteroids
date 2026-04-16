const esbuild = require('esbuild');
const { writeFileSync, mkdirSync } = require('fs');

esbuild.build({
  entryPoints: ['src/game.js'],
  bundle: true,
  minify: true,
  write: false,
  target: 'es2020',
}).then(result => {
  const js = result.outputFiles[0].text;
  const html =
    `<!DOCTYPE html><html><head><meta charset=utf-8><title>Asteroids</title>` +
    `<style>*{margin:0;background:#000}canvas{display:block;margin:0 auto}</style>` +
    `</head><body><canvas id=c></canvas><script>${js}</script></body></html>`;

  mkdirSync('dist', { recursive: true });
  writeFileSync('dist/index.html', html);

  const bytes = Buffer.byteLength(html);
  const kb = (bytes / 1024).toFixed(2);
  console.log(`\nBuild: ${bytes} bytes (${kb} KB)`);
  console.log(bytes < 5120 ? `✓ Under 5 KB` : `✗ Exceeds 5 KB — trim needed`);
});
