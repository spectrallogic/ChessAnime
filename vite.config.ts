import { execSync } from 'node:child_process';
import { cpSync, createReadStream, existsSync, statSync } from 'node:fs';
import { join, normalize, extname } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

function buildId(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7);
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || 'dev';
  } catch {
    return 'dev';
  }
}

function versionPlugin(build: string): Plugin {
  const sw = `const BUILD=${JSON.stringify(build)};
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',(event)=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter((key)=>key!=='can-'+BUILD).map((key)=>caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',(event)=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  const fresh=req.mode==='navigate'||url.pathname.endsWith('.html')||url.pathname.endsWith('/version.json')||url.pathname.endsWith('/sw.js')||url.pathname.endsWith('/');
  if(fresh){
    event.respondWith(fetch(req,{cache:'no-store'}));
    return;
  }
  event.respondWith((async()=>{
    const cache=await caches.open('can-'+BUILD);
    try{
      const res=await fetch(req);
      if(res.ok)cache.put(req,res.clone());
      return res;
    }catch(err){
      const hit=await cache.match(req);
      if(hit)return hit;
      throw err;
    }
  })());
});
`;
  return {
    name: 'chessanime-build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build }) });
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: sw });
    },
  };
}

function artPackPlugin(): Plugin {
  const root = join(process.cwd(), 'assets', 'gen');
  const types: Record<string, string> = {
    '.json': 'application/json',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
  };
  return {
    name: 'art-pack',
    configureServer(server) {
      server.middlewares.use('/assets/gen', (req, res, next) => {
        if (!existsSync(root)) return next();
        const rel = decodeURIComponent((req.url ?? '/').split('?')[0] ?? '/');
        const file = normalize(join(root, rel));
        if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) return next();
        res.setHeader('Content-Type', types[extname(file)] ?? 'application/octet-stream');
        createReadStream(file).pipe(res);
      });
    },
    closeBundle() {
      if (!existsSync(root)) return;
      cpSync(root, join(process.cwd(), 'dist', 'assets', 'gen'), { recursive: true });
    },
  };
}

export default defineConfig(() => {
  const build = buildId();
  return {
    base: process.env.VITE_BASE || '/',
    define: {
      __CA_BUILD__: JSON.stringify(build),
    },
    plugins: [versionPlugin(build), artPackPlugin()],
    build: {
      target: 'es2022',
      sourcemap: false,
      chunkSizeWarningLimit: 800,
    },
    server: {
      host: '0.0.0.0',
      port: 5173,
    },
  };
});
