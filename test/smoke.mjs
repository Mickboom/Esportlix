// Offline smoke test: starts a fake API + the real server, checks endpoints and that keys never leak.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const AFK = 'SECRET_AF_KEY_123', SSK = 'SECRET_SS_KEY_456', sleep = ms => new Promise(r => setTimeout(r, ms));
const env = { ...process.env, AF_BASE: 'http://localhost:4000/af', SS_BASE: 'http://localhost:4000/ss', APIFOOTBALL_KEY: AFK, SPORTSRC_KEY: SSK, MOCK_SS_KEY: SSK, PORT: '3100' };
const kids = [spawn('node', ['test/mock.mjs'], { env, stdio: 'ignore' }), spawn('node', ['server.js'], { env, stdio: 'ignore' })];
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const get = async p => { const r = await fetch('http://localhost:3100' + p, { signal: AbortSignal.timeout(8000) }); return { s: r.status, t: await r.text() }; };
await sleep(1500);
try {
  const bodies = [];
  let r = await get('/healthz'); ok(r.s === 200, '/healthz'); 
  r = await get('/'); bodies.push(r.t); ok(r.s === 200 && r.t.includes('ESPORTLIX'), 'home page served');
  r = await get('/api-test.html'); bodies.push(r.t); ok(r.s === 200, 'test page served');
  r = await get('/../server.js'); ok(r.s !== 200 || !r.t.includes('APIFOOTBALL_KEY'), 'no path traversal');
  r = await get('/api/scoreboard?from=2026-12-16'); bodies.push(r.t); const sb = JSON.parse(r.t);
  ok(sb.matches.find(m => m.home === 'Arsenal FC')?.streamId === 'arsenal-chelsea-abc', 'Arsenal matched to SportSRC stream');
  ok(sb.matches.find(m => m.home === 'Foo')?.streamLocked === true, 'locked league flagged');
  r = await get('/api/scoreboard?from=2099-01-01'); bodies.push(r.t); ok(JSON.parse(r.t).matches.length === 0, 'empty day handled');
  r = await get('/api/stream/detail?id=arsenal-chelsea-abc'); bodies.push(r.t); ok(JSON.parse(r.t).sources.length === 1, 'detail returns only valid https embedUrl');
  r = await get('/api/stream/matches?status=inprogress'); bodies.push(r.t); ok(JSON.parse(r.t).matches.length >= 1, 'Live TV list');
  r = await get('/api/football/get_standings;drop'); ok(r.s === 400, 'bad action rejected');
  r = await get('/api/football/get_events?from=a%20b%3Bx&to=%27'); ok(r.s === 400, 'bad param rejected');
  r = await get('/api/status'); bodies.push(r.t); ok(JSON.parse(r.t).tests['sportSrc.account'].ok, 'status test endpoint');
  for (const f of fs.readdirSync('public')) if (/\.(html|webmanifest)$/.test(f)) bodies.push(fs.readFileSync('public/' + f, 'utf8'));
  ok(!bodies.some(b => b.includes(AFK) || b.includes(SSK)), 'API keys appear in NO page or API response');
} catch (e) { ok(false, 'exception: ' + e.message); }
kids.forEach(k => k.kill()); console.log(fail ? fail + ' FAILED' : 'ALL PASSED'); process.exit(fail ? 1 : 0);
