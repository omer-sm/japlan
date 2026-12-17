import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { render, renderOffline } from '../server/entry.ssr.js';
const dir='dist/japlan/';
const manifest = JSON.parse(await readFile(dir+'q-manifest.json','utf8'));
const {html} = await render({manifest});
const withDoctype = h => '<!doctype html>\n'+h.replace(/^<!doctype html>/i,'');
if (!html.includes('q:container') || !html.includes('/japlan/build/')) throw Error('Missing Qwik static output or base');
await writeFile(dir+'index.html',withDoctype(html));

// The standalone reader has native details and links, plus local assets made into data URLs.
const mime={svg:'image/svg+xml',png:'image/png',webp:'image/webp',woff2:'font/woff2'};
const inlineAssets=new Map();
async function inline(path){
  if (!inlineAssets.has(path)) {
    const extension=path.split('.').pop();
    if(!mime[extension]) throw Error('Unknown offline asset '+path);
    const bytes=await readFile(dir+path);
    inlineAssets.set(path,`data:${mime[extension]};base64,${bytes.toString('base64')}`);
  }
  return inlineAssets.get(path);
}
const cssFile=(await readdir(dir+'assets')).find(n=>n.endsWith('-style.css'));
let css=await readFile(dir+'assets/'+cssFile,'utf8');
// Font and landscape assets use CSS URLs; Leaflet references are stripped in the reader.
for(const [match,target] of css.matchAll(/url\(["']?\/japlan\/([^"')]+)["']?\)/g)) {
  if(!target.startsWith('assets/')&&!target.startsWith('images/')) continue;
  css=css.replaceAll(match,`url('${await inline(target)}')`);
}
let standalone=(await renderOffline()).html;
standalone=standalone.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<!--[^]*?-->/g,'').replace(/\s+q:[\w-]+(?:="[^"]*")?/g,'');
// Use one image rule per asset (instead of repeating its base64 in the reader).
const imagePaths=[...new Set([...standalone.matchAll(/src="\/japlan\/(images\/[^"?]+)"/g)].map(m=>m[1]))];
const transparent='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
for (const [i,target] of imagePaths.entries()) {
  standalone=standalone.replaceAll(`src="/japlan/${target}"`,`src="${transparent}" data-photo="${i}"`);
  css+=` img[data-photo="${i}"]{object-position:center;background:url('${await inline(target)}') center/cover no-repeat}`;
}
const chooseHash=`(()=>{const open=()=>{const id=location.hash.slice(1);const d=document.getElementById(id);if(d instanceof HTMLDetailsElement){d.open=true;d.scrollIntoView({block:'start'})}};addEventListener('hashchange',open);addEventListener('DOMContentLoaded',open)})();`;
standalone=standalone.replace('</head>',`<style>${css}</style><script>${chooseHash}</script></head>`);
await writeFile(dir+'offline.html',withDoctype(standalone));

const list=async p=>(await readdir(dir+p)).filter(n=>!n.startsWith('.')).sort().map(n=>p+n);
const paths=['index.html','manifest.webmanifest',...await list('build/'),...await list('assets/'),...await list('images/')];
// Each release has its own complete cache. Preserve the current cache until the new one is installed.
const hash=createHash('sha256');for(const p of paths)hash.update(await readFile(dir+p));
const cacheName='japlan-static-'+hash.digest('hex').slice(0,16);
const sw=await readFile('scripts/sw-template.js','utf8');
await writeFile(dir+'sw.js',sw.replace('CACHE_NAME_PLACEHOLDER',JSON.stringify(cacheName)).replace('PRECACHE_PATHS_PLACEHOLDER',JSON.stringify(paths.map(p=>'/japlan/'+p))));
