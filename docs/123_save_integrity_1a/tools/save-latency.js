const http = require('http'), fs = require('fs'), path = require('path'), pw = require('playwright');
const sites = { 'batch 1 (506bbe6)': process.argv[2], 'batch 1A': process.argv[3] };
(async () => {
  const out = {};
  for (const [label, dir] of Object.entries(sites)) {
    const server = http.createServer((q, s) => { const f = path.join(dir, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (q.url === '/b') { s.writeHead(200, { 'content-type': 'text/html' }); return s.end('<!doctype html><script src="/game/js/save-store.js"></script>'); } if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': 'text/javascript' }); fs.createReadStream(f).pipe(s); });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    for (const name of ['chromium', 'firefox']) {
      const b = await pw[name].launch(name === 'chromium' ? { args: ['--mute-audio'] } : { firefoxUserPrefs: { 'media.volume_scale': '0.0' } });
      const p = await (await b.newContext()).newPage(); await p.goto('http://127.0.0.1:' + server.address().port + '/b');
      out[label + ' / ' + name] = await p.evaluate(async () => {
        const st = window.CYOA_GAME.saveStore('lat-key'), pad = 'x'.repeat(530000); await st.probe(); const t = [];
        for (let i = 0; i < 60; i++) { const t0 = performance.now(); const r = await st.write('{"i":' + i + ',"p":"' + pad + '"}'); if (!r.ok) throw new Error(JSON.stringify(r)); t.push(performance.now() - t0); }
        t.sort((a, b) => a - b); return { writes: t.length, medianMs: +t[30].toFixed(1), p95Ms: +t[56].toFixed(1), maxMs: +t[59].toFixed(1) };
      });
      await b.close();
    }
    server.close();
  }
  console.log(JSON.stringify(out, null, 1));
})();
