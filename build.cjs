// Run with Node.js. No npm packages required to assemble the web build.
// Output: site/ holds only static files (index.html + assets/ + movies/).
// The Worker entry and the Sites manifest stay next to this file, so they are
// never uploaded as public assets.
//
// Set CLIP_BASE to move the MP4 clips elsewhere (for example an R2 bucket):
//   CLIP_BASE=https://clips.example.com node build.cjs
const fs = require('node:fs');
const path = require('node:path');
const OUT = path.join(__dirname, 'site');
const read = (file) => fs.readFileSync(path.join(__dirname, file), 'utf8');
const clipBase = (process.env.CLIP_BASE || 'movies').replace(/\/+$/, '');
const assetBase = 'assets';

// Copy a file only when it is new or its size changed.
function sync(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (fs.existsSync(dest) && fs.statSync(dest).size === fs.statSync(src).size) return;
  fs.copyFileSync(src, dest);
}

const sprites = {};
for (const file of fs.readdirSync(path.join(__dirname, 'assets')).filter((k) => k.endsWith('.webp'))) {
  sprites[path.basename(file, '.webp')] = assetBase + '/' + file;
  sync(path.join(__dirname, 'assets', file), path.join(OUT, assetBase, file));
}
const soundtrack = {};
fs.mkdirSync(path.join(OUT, assetBase, 'audio'), { recursive: true });
for (const file of fs.readdirSync(path.join(__dirname, 'assets', 'audio')).filter(f => f.endsWith('.mp3'))) {
  soundtrack[path.basename(file, '.mp3')] = assetBase + '/audio/' + file;
  // Equal-length tracks at the same bitrate can have different arrangements.
  fs.copyFileSync(path.join(__dirname, 'assets', 'audio', file), path.join(OUT, assetBase, 'audio', file));
}
const js = [
  'core',
  'data',
  'sound',
  'motion',
  'motion-heroes',
  'rift-art',
  'summit-art',
  'motion-foes',
  'logic',
  'tower',
  'draw',
  'tower-view',
  'maze-build',
  'maze-foes',
  'maze-pilot',
  'maze-crew',
  'maze-ring',
  'maze-missions',
  'maze-patches',
  'maze-forge',
  'maze-draw',
  'maze',
  'maze-rewards',
  'maze-team-ui',
  'maze-forge-ui',
  'maze-ui',
  'motion-gallery',
  'ui',
]
  .map((n) => read(n + '.js'))
  .join('\n');
const clips = ['op', 'ed'];
for (const [type, n] of [
  ['boss', 6],
  ['elite', 6],
  ['meet', 15],
])
  for (let i = 0; i < n; i++) clips.push(type + i);
// Remote clips must not stay in the bundle from an earlier local build.
if (clipBase !== 'movies' && fs.existsSync(path.join(OUT, 'movies')))
  console.warn('warning: site/movies still exists, delete it before deploying remote clips');
const movies = {};
for (const k of clips) {
  const file = path.join(__dirname, 'movies', k + '.mp4');
  if (!fs.existsSync(file)) throw new Error('missing clip ' + file);
  movies[k] = clipBase + '/' + k + '.mp4';
  // Local clips are staged into site/. Remote clips stay on their host.
  if (clipBase === 'movies') sync(file, path.join(OUT, 'movies', k + '.mp4'));
}
const game =
  '(()=>{\n"use strict";\nconst movies=' +
  JSON.stringify(movies) +
  ';\nconst assets=' +
  JSON.stringify(sprites) + ';\nconst soundtrack=' + JSON.stringify(soundtrack) +
  ';\n' +
  js +
  '\n})();';
new Function(game);
const html =
  read('page.html').replace('/*style*/', () => read('style.css') + '\n' + read('maze.css')) +
  '\n<script>\n' +
  game +
  '\n</script>\n</body></html>';
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'index.html'), html);
const mb = (fs.statSync(path.join(OUT, 'index.html')).size / 1048576).toFixed(2);
console.log('Built site/index.html (' + mb + ' MB), clip base "' + clipBase + '", ' + clips.length + ' clips');
