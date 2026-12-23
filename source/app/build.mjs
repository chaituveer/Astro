import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'
const req = createRequire('/opt/npm-tools/node_modules/'), esbuild = req('esbuild')
const G = '/home/claude/.npm-global/lib/node_modules'
const gallery = process.argv.includes('--gallery')
const entry = gallery ? 'src/gallery.jsx' : 'src/main.jsx', out = gallery ? 'shots/gallery.js' : 'web/app.js'
await esbuild.build({ entryPoints: [entry], bundle: true, minify: !process.argv.includes('--dev'), outfile: out, format: 'iife', target: ['es2020', 'safari15'], jsx: 'automatic', loader: { '.json': 'json' }, nodePaths: [G], define: { 'process.env.NODE_ENV': '"production"', __BUILD__: JSON.stringify(process.env.BUILD_ID || 'dev') }, legalComments: 'none', logLevel: 'warning' })
if (!gallery) { const h = (await import('node:crypto')).createHash('md5'); for (const f of ['web/app.js', 'web/style.css', 'web/index.html', 'web/files.json']) if (fs.existsSync(f)) h.update(fs.readFileSync(f)); const id = h.digest('hex').slice(0, 10); fs.writeFileSync('web/sw.js', fs.readFileSync('src/sw.js', 'utf8').replace('__BUILD__', id)); console.log('build', id) }
if (gallery) fs.writeFileSync('shots/gallery.html', '<!doctype html><meta charset=utf8><div id=root></div><script src=gallery.js></script>')
console.log(out, (fs.statSync(out).size / 1024).toFixed(0) + ' KB')
