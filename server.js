import createApp from './lib/mini.js';
try { process.loadEnvFile?.(); } catch {} // reads .env locally; on Render use the Environment tab
const app = createApp();
app.use((_q, res, next) => { res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('X-Frame-Options', 'SAMEORIGIN'); next(); });
app.get('/healthz', (_q, res) => res.json({ ok: true }));
const TZ = 'Africa/Dar_es_Salaam';
const AF = process.env.AF_BASE || 'https://apiv3.apifootball.com/';
const SS = process.env.SS_BASE || 'https://api.sportsrc.org/v3/';
const cache = new Map(), fly = new Map(), hits = new Map();
const diag = { af: {}, ss: {} };
const NAME = { af: 'API-Football', ss: 'SportSRC' };
class ApiErr extends Error { constructor(m, s) { super(m); this.status = s; } }

async function getJson(url, headers, ttl, tag) {
  const h = cache.get(url);
  if (h && Date.now() - h.t < ttl) return h.v;
  if (fly.has(url)) return fly.get(url);
  const p = (async () => {
    let le;
    for (let i = 0; i < 2; i++) {
      try {
        const r = await fetch(url, { headers, signal: AbortSignal.timeout(10000) });
        const txt = await r.text(); let j; try { j = JSON.parse(txt); } catch {}
        if (!r.ok || j?.success === false) {
          const hint = { 401: 'invalid/missing key', 403: 'plan does not include this', 429: 'rate limit reached' }[r.status] || '';
          throw new ApiErr(`${NAME[tag]} HTTP ${r.status} ${hint}: ${j?.message || j?.error || txt.slice(0, 100)}`, r.status);
        }
        if (j == null) throw new ApiErr(`${NAME[tag]} returned non-JSON`, 502);
        cache.set(url, { t: Date.now(), v: j });
        diag[tag] = { ok: true, last: new Date().toISOString(), err: null };
        return j;
      } catch (e) { le = e; if ([401, 403, 404, 429].includes(e.status)) break; }
    }
    diag[tag] = { ...diag[tag], ok: false, err: le.message };
    throw le;
  })();
  fly.set(url, p);
  try { return await p; } finally { fly.delete(url); }
}

// API-Football returns HTTP 200 with {error:404,message:"..."} when there is no data
async function af(params, ttl = 15000) {
  const u = new URL(AF);
  for (const [k, v] of Object.entries({ timezone: TZ, ...params })) u.searchParams.set(k, v);
  u.searchParams.set('APIkey', process.env.APIFOOTBALL_KEY || '');
  const j = await getJson(u.toString(), {}, ttl, 'af');
  if (Array.isArray(j)) return j;
  if (j && j.error != null && Object.keys(j).length <= 3) {
    if (String(j.error) === '404') return [];
    throw new ApiErr(`API-Football error ${j.error}: ${j.message}`, 502);
  }
  return j;
}

const ss = (params, ttl = 30000) => {
  const u = new URL(SS);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  return getJson(u.toString(), { 'X-API-KEY': process.env.SPORTSRC_KEY || '' }, ttl, 'ss');
};

app.use('/api', (req, res, next) => { // 90 req/min per IP
  const k = req.ip, now = Date.now(), a = (hits.get(k) || []).filter(t => now - t < 60000);
  if (a.length >= 90) return res.status(429).json({ error: 'Too many requests, slow down' });
  a.push(now); hits.set(k, a); next();
});

const day = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d : new Date().toLocaleDateString('en-CA', { timeZone: TZ });
const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const SAFE = /^[\w\-: ]{1,60}$/;
const ACTIONS = { get_countries: [], get_leagues: ['country_id'], get_events: ['from', 'to', 'match_live', 'league_id', 'country_id', 'match_id', 'team_id'], get_standings: ['league_id'], get_teams: ['league_id', 'team_id'], get_topscorers: ['league_id'], get_H2H: ['firstTeamId', 'secondTeamId'] };

app.get('/api/football/:action', async (req, res) => {
  const allowed = ACTIONS[req.params.action];
  if (!allowed) return res.status(400).json({ error: 'Unsupported action' });
  const p = { action: req.params.action };
  for (const k of allowed) if (req.query[k] != null) {
    if (!SAFE.test(String(req.query[k]))) return res.status(400).json({ error: 'Bad param ' + k });
    p[k] = String(req.query[k]);
  }
  try { res.json(await af(p, req.params.action === 'get_events' ? 15000 : 300000)); }
  catch (e) { res.status(502).json({ error: e.message }); }
});

// SportSRC v3 /matches: data = [{league:{name,country,logo,locked?}, matches:[{id,title,timestamp,status,status_detail,has_stream,teams.{home,away}.{name,badge},score.current.{home,away}}]}]
const flat = j => (j?.data || []).flatMap(g => (g.matches || []).map(m => ({
  id: m.id, title: m.title, ts: m.timestamp, status: m.status, statusText: m.status_detail, hasStream: !!m.has_stream,
  home: m.teams?.home?.name, away: m.teams?.away?.name, hb: m.teams?.home?.badge, ab: m.teams?.away?.badge,
  hs: m.score?.current?.home, as: m.score?.current?.away,
  league: g.league?.name, country: g.league?.country, leagueLogo: g.league?.logo, locked: !!g.league?.locked,
}))).filter(m => m.id && m.hasStream);

const ALIAS = [[/\bman(chester)? (utd|united)\b/g, 'manchester united'], [/\bman(chester)? city\b/g, 'manchester city'], [/\bspurs\b/g, 'tottenham'], [/\bwolves\b/g, 'wolverhampton'], [/\binter(nazionale)?\b/g, 'inter']];
const norm = s => ALIAS.reduce((x, [r, to]) => x.replace(r, to), String(s || '').toLowerCase()).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\b(fc|cf|afc|sc|ac|fk|sk|club|the|de|cd|ud)\b/g, '').replace(/[^a-z0-9]/g, '');
const same = (a, b) => { a = norm(a); b = norm(b); return !!a && !!b && (a === b || (Math.min(a.length, b.length) >= 5 && (a.includes(b) || b.includes(a)))); };
const epoch = (d, t) => Date.parse(`${d}T${t || '00:00'}:00+03:00`) / 1000; // Dar es Salaam = UTC+3, no DST

app.get('/api/stream/matches', async (req, res) => {
  const q = { type: 'matches', sport: 'football', locked: req.query.locked === '1' ? '1' : '0' };
  if (req.query.status === 'inprogress') q.status = 'inprogress';
  else if (/^\d{4}-\d{2}-\d{2}$/.test(req.query.date || '')) q.date = req.query.date;
  else return res.status(400).json({ error: 'Need status=inprogress or date=YYYY-MM-DD' });
  try { const j = await ss(q); res.json({ matches: flat(j), lockedMatches: j.locked_matches ?? null }); }
  catch (e) { res.status(502).json({ error: e.message }); }
});

app.get('/api/stream/detail', async (req, res) => {
  if (!/^[\w\-=.]{1,200}$/.test(String(req.query.id || ''))) return res.status(400).json({ error: 'Bad id' });
  try {
    const j = await ss({ type: 'detail', id: req.query.id }, 15000); // never cache past expiresAt (5 min)
    const raw = j?.data?.sources || [];
    const sources = raw.filter(s => { try { return new URL(s.embedUrl).protocol === 'https:'; } catch { return false; } })
      .map((s, i) => ({ name: `Stream ${s.streamNo ?? i + 1}${s.source ? ' · ' + s.source : ''}${s.hd ? ' HD' : ''}`, embedUrl: s.embedUrl, language: s.language, expiresAt: s.expiresAt }));
    res.json({ sources, locked: raw.length > 0 && !sources.length, noSources: raw.length === 0, score: j?.data?.score?.display, status: j?.data?.status_detail });
  } catch (e) { res.status(502).json({ error: e.message }); }
});

app.get('/api/scoreboard', async (req, res) => {
  const from = day(req.query.from), to = day(req.query.to || from);
  if (Date.parse(to) - Date.parse(from) > 2 * 864e5) return res.status(400).json({ error: 'Max 3 days' });
  const p = { action: 'get_events', from, to };
  if (req.query.live === '1') p.match_live = '1';
  const dates = [];
  for (let d = addDays(from, -1); d <= to; d = addDays(d, 1)) dates.push(d); // SportSRC dates are probably UTC

  const [ev, ...st] = await Promise.allSettled([
    af(p),
    ...dates.map(d => ss({ type: 'matches', sport: 'football', date: d }, 60000))
  ]);

  const streams = st.filter(s => s.status === 'fulfilled').flatMap(s => flat(s.value));
  const failed = st.find(s => s.status === 'rejected');
  const events = ev.status === 'fulfilled' && Array.isArray(ev.value) ? ev.value : [];

  // 1. Kama API-Football ina data, ziunganishe na SportSRC kama kawaida
  if (events.length > 0) {
    return res.json({
      streamApiError: failed ? failed.reason.message : null,
      matches: events.map(e => {
        const ts = epoch(e.match_date, e.match_time);
        const s = streams.find(s => same(s.home, e.match_hometeam_name) && same(s.away, e.match_awayteam_name) && Math.abs(s.ts - ts) <= 3 * 3600);
        return {
          id: e.match_id, date: e.match_date, time: e.match_time, status: e.match_status, live: e.match_live === '1',
          home: e.match_hometeam_name, away: e.match_awayteam_name, hid: e.match_hometeam_id, aid: e.match_awayteam_id,
          hs: e.match_hometeam_score, as: e.match_awayteam_score, hb: e.team_home_badge, ab: e.team_away_badge,
          league: e.league_name, leagueId: e.league_id, country: e.country_name, stadium: e.match_stadium,
          streamId: s ? s.id : null, streamLocked: s ? s.locked : false,
        };
      }),
    });
  }

  // 2. FALLBACK: Kama API-Football imerudisha 0 (au imefeli), tumia mechi za SportSRC moja kwa moja
  const uniqueStreams = [...new Map(streams.map(s => [s.id, s])).values()];
  const mappedStreams = uniqueStreams
    .map(s => {
      const dt = new Date((s.ts || 0) * 1000);
      const mDate = dt.toLocaleDateString('en-CA', { timeZone: TZ });
      const mTime = dt.toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
      const isLive = s.status === 'inprogress';
      const isFinished = s.status === 'finished';
      return {
        id: 'ss_' + s.id,
        date: mDate,
        time: mTime,
        status: isLive ? (s.statusText || 'LIVE') : isFinished ? 'Finished' : mTime,
        live: isLive,
        home: s.home,
        away: s.away,
        hid: '',
        aid: '',
        hs: s.hs ?? '',
        as: s.as ?? '',
        hb: s.hb || '',
        ab: s.ab || '',
        league: s.league || 'Football',
        leagueId: '',
        country: s.country || 'World',
        stadium: '',
        streamId: s.id,
        streamLocked: s.locked,
      };
    })
    .filter(m => m.date >= from && m.date <= to && (req.query.live !== '1' || m.live));

  res.json({
    streamApiError: failed ? failed.reason.message : null,
    matches: mappedStreams,
  });
});

app.get('/api/status', async (_q, res) => {
  const t = day(), out = {};
  const run = async (k, f, count) => { const t0 = Date.now(); try { const r = await f(); out[k] = { ok: true, ms: Date.now() - t0, count: count(r) }; } catch (e) { out[k] = { ok: false, ms: Date.now() - t0, error: e.message }; } };
  await Promise.all([
    run('apiFootball.countries', () => af({ action: 'get_countries' }, 5000), r => r.length),
    run('apiFootball.eventsToday', () => af({ action: 'get_events', from: t, to: t }, 5000), r => r.length),
    run('apiFootball.live', () => af({ action: 'get_events', from: t, to: t, match_live: '1' }, 5000), r => r.length),
    run('sportSrc.account', () => ss({ type: 'account' }, 5000), r => `${r.data?.plan} · ${r.data?.remaining} left today`),
    run('sportSrc.liveStreams', () => ss({ type: 'matches', sport: 'football', status: 'inprogress' }, 5000), r => flat(r).length),
    run('sportSrc.todayStreams', () => ss({ type: 'matches', sport: 'football', date: t }, 5000), r => flat(r).length),
  ]);
  res.json({ tests: out, af: diag.af, ss: diag.ss, keys: { apiFootball: !!process.env.APIFOOTBALL_KEY, sportSrc: !!process.env.SPORTSRC_KEY } });
});

app.use(app.static('public'));
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log('ESPORTLIX running on port ' + PORT);
  if (!process.env.APIFOOTBALL_KEY) console.warn('WARNING: APIFOOTBALL_KEY is not set');
  if (!process.env.SPORTSRC_KEY) console.warn('WARNING: SPORTSRC_KEY is not set');
});
