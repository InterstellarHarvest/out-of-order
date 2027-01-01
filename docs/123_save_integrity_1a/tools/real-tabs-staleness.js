// Real tabs: can a tab see another tab's committed IndexedDB transaction before it sees the localStorage bytes that tab
// wrote inside (or before) that transaction? Writer and reader are separate pages of one profile.
const http = require('http');
const pw = require('playwright');
const N = +process.env.N || 400, SIZE = +process.env.SIZE || 530000;
const PAGE = `<!doctype html><title>t</title><script>
const K='probe-rec', DB='probe-guard';
function tx(work){return new Promise((res,rej)=>{const o=indexedDB.open(DB,1);o.onupgradeneeded=()=>o.result.createObjectStore('h');o.onerror=()=>rej(o.error);o.onsuccess=()=>{const db=o.result,t=db.transaction('h','readwrite'),s=t.objectStore('h');let out;const g=s.get('k');g.onsuccess=()=>{out=work(g.result===undefined?0:g.result,s);};t.oncomplete=()=>{db.close();res(out);};t.onabort=()=>{db.close();rej(t.error);};};});}
const pad='x'.repeat(${SIZE});
const num=()=>{const v=localStorage.getItem(K);return v?parseInt(v,10):0;};
// mode 'inside': bytes written inside the transaction that moves the head (the submitted design).
// mode 'claim': head committed first, bytes written inside a second transaction (claim first).
async function write(n,mode){for(let i=1;i<=n;i++){if(mode==='inside')await tx((h,s)=>{localStorage.setItem(K,i+':'+pad);s.put(i,'k');});else{await tx((h,s)=>{s.put(i,'k');});await tx(()=>{localStorage.setItem(K,i+':'+pad);});}await new Promise(r=>setTimeout(r,${process.env.GAP||5}));}return true;}
// reader: each look is one guarded transaction; records head, the bytes seen inside it, and how long until the bytes agree.
async function readLoop(ms){const out={looks:0,behind:0,ahead:0,maxLagMs:0,lags:[],maxBehindBy:0};const end=performance.now()+ms;while(performance.now()<end){const r=await tx((h)=>({h,v:num(),t:performance.now()}));out.looks++;if(r.v<r.h){out.behind++;out.maxBehindBy=Math.max(out.maxBehindBy,r.h-r.v);let t;for(;;){if(num()>=r.h){t=performance.now()-r.t;break;}if(performance.now()-r.t>3000){t=3000;break;}await new Promise(q=>setTimeout(q,0));}out.maxLagMs=Math.max(out.maxLagMs,t);if(out.lags.length<4000)out.lags.push(+t.toFixed(2));}else if(r.v>r.h)out.ahead++;}return out;}
</script>`;
(async () => {
  const server = http.createServer((q, s) => { s.writeHead(200, { 'content-type': 'text/html' }); s.end(PAGE); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const res = {};
  for (const name of (process.env.B || 'chromium,firefox').split(',')) for (const mode of ['inside', 'claim']) {
    const browser = await pw[name].launch(name === 'chromium' ? { args: ['--mute-audio'] } : { firefoxUserPrefs: { 'media.volume_scale': '0.0' } });
    const ctx = await browser.newContext();
    const w = await ctx.newPage(), r = await ctx.newPage();
    await w.goto(url); await r.goto(url);
    await w.evaluate(() => { localStorage.clear(); return new Promise((res) => { const d = indexedDB.deleteDatabase('probe-guard'); d.onsuccess = d.onerror = d.onblocked = () => res(); }); });
    let procs = null;
    if (name === 'chromium') { try { const c = await browser.newBrowserCDPSession(); const i = await c.send('SystemInfo.getProcessInfo'); procs = i.processInfo.filter((p) => p.type === 'renderer').length; } catch (e) { procs = String(e).slice(0, 80); } }
    const reading = r.evaluate((ms) => readLoop(ms), 60000 > N * 40 ? N * 40 : 60000);
    const t0 = Date.now(); await w.evaluate(([n, m]) => write(n, m), [N, mode]); const took = Date.now() - t0;
    const out = await reading;
    const lags = out.lags.sort((a, b) => a - b); delete out.lags;
    res[name + ' ' + mode] = Object.assign({ rendererProcesses: procs, writes: N, writerMs: took, p50: lags[Math.floor(lags.length / 2)] || 0, p99: lags[Math.floor(lags.length * 0.99)] || 0 }, out);
    await browser.close();
  }
  console.log(JSON.stringify(res, null, 1));
  server.close();
})().catch((e) => { console.error(e); process.exit(1); });
