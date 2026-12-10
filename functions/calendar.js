// Flight Chalker live calendar feed.  Served at  /calendar?team=<team id>   or   /calendar?league=<league id>
// People "subscribe" to this address once and their calendar keeps itself up to date (fixtures + knockout cup).
// It only reads data that is already public on the site (same anon key and tables the public pages use).
const SB = 'https://xkovqamknwyjzlgijcel.supabase.co';
const SK = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhrb3ZxYW1rbnd5anpsZ2lqY2VsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE0MzkxMTQsImV4cCI6MjA5NzAxNTExNH0.3KtXmzojAdvYbKLW0LP0BmfaqRz4oBEK7k0xFsGDmXI';
const ID_OK = /^[A-Za-z0-9_-]{1,64}$/;
const DURATION_HOURS = 3;

async function q(path) {
  const r = await fetch(SB + '/rest/v1/' + path, { headers: { apikey: SK, Authorization: 'Bearer ' + SK } });
  if (!r.ok) throw new Error('db ' + r.status);
  return r.json();
}
function esc(s) { return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
function fold(line) {
  const enc = new TextEncoder(); let out = [], cur = '', bytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (bytes + b > 74) { out.push(cur); cur = ' '; bytes = 1; }
    cur += ch; bytes += b;
  }
  out.push(cur); return out.join('\r\n');
}
const z = (n) => (n < 10 ? '0' : '') + n;
function times(date, time) {
  const p = date.split('-').map(Number), t = time.split(':').map(Number);
  const s = new Date(Date.UTC(p[0], p[1] - 1, p[2], t[0], t[1]));
  const e = new Date(s.getTime() + DURATION_HOURS * 3600000);
  const f = (d) => d.getUTCFullYear() + z(d.getUTCMonth() + 1) + z(d.getUTCDate()) + 'T' + z(d.getUTCHours()) + z(d.getUTCMinutes()) + '00';
  return { start: f(s), end: f(e) };   // floating local time: 8pm shows as 8pm wherever the calendar is
}
function mapsUrl(name, addr) {
  const s = [name, addr].filter((x) => x && String(x).trim()).join(', ');
  return s ? 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(s) : '';
}
function roundName(r, R) { const d = R - r; return d === 0 ? 'Final' : d === 1 ? 'Semi-final' : d === 2 ? 'Quarter-final' : 'Round of ' + Math.pow(2, d + 1); }

export function buildCalendar(d) {
  // d = { calName, teamId|null, leagueName, matchTime, season, fixtures, teams, cups, ties, weeks, leagueId }
  const T = {}; d.teams.forEach((t) => { T[t.id] = t; });
  const venueOf = (t) => (t ? [t.venue_name, t.venue_address].filter(Boolean).join(', ') : '');
  const time = String(d.matchTime || '20:00').slice(0, 5);
  const ev = [];
  d.fixtures.forEach((f) => {
    const home = T[f.home_team_id], away = T[f.away_team_id];
    const hn = (home && home.team_name) || 'Home', an = (away && away.team_name) || 'Away';
    if (d.teamId && f.home_team_id !== d.teamId && f.away_team_id !== d.teamId) return;
    const isHome = f.home_team_id === d.teamId;
    const summary = d.teamId ? 'Darts: vs ' + (isHome ? an : hn) + ' (' + (isHome ? 'Home' : 'Away') + ')' : 'Darts: ' + hn + ' v ' + an;
    const venue = venueOf(home), url = home ? mapsUrl(home.venue_name, home.venue_address) : '';
    const lines = [d.leagueName + ' — ' + hn + ' v ' + an, 'Start: ' + time, venue ? 'Venue: ' + venue : 'Venue: to be confirmed'];
    if (url) lines.push('Directions: ' + url);
    ev.push({ uid: f.id + '@flightchalker.co.uk', date: f.fixture_date, time, summary, location: venue, desc: lines.join('\n'), url });
  });
  // Knockout cup
  const maxR = {}; d.cups.forEach((c) => { maxR[c.id] = d.ties.filter((t) => t.cup_id === c.id).reduce((m, t) => Math.max(m, t.round), 0); });
  const cupName = {}; d.cups.forEach((c) => { cupName[c.id] = c.name; });
  const tieDates = {};
  d.ties.forEach((t) => {
    if (t.is_bye || !t.fixture_date) return;
    tieDates[t.fixture_date] = true;
    if (d.teamId && t.home_team_id !== d.teamId && t.away_team_id !== d.teamId) return;
    const home = T[t.home_team_id], away = T[t.away_team_id];
    const hn = t.home_team_id ? ((home && home.team_name) || '?') : 'To be decided';
    const an = t.away_team_id ? ((away && away.team_name) || '?') : 'To be decided';
    const rn = roundName(t.round, maxR[t.cup_id] || t.round);
    const venue = venueOf(home), url = home ? mapsUrl(home.venue_name, home.venue_address) : '';
    const lines = [(cupName[t.cup_id] || 'Knockout cup') + ' — ' + rn, hn + ' v ' + an, 'Start: ' + time, venue ? 'Venue: ' + venue : 'Venue: to be confirmed'];
    if (url) lines.push('Directions: ' + url);
    ev.push({ uid: t.id + '@flightchalker.co.uk', date: t.fixture_date, time, summary: '🏆 Cup ' + rn + ': ' + hn + ' v ' + an, location: venue, desc: lines.join('\n'), url });
  });
  (d.weeks || []).forEach((w) => {
    if (tieDates[w.week_date]) return;
    ev.push({ uid: 'cupweek-' + d.leagueId + '-' + d.season + '-' + w.week_date + '@flightchalker.co.uk', date: w.week_date, time,
      summary: '🏆 Knockout cup week', location: '', desc: (w.label ? w.label + '\n' : '') + 'Cup ties for this week will be shown here once the draw is made.', url: '' });
  });
  const n = new Date();
  const stamp = n.getUTCFullYear() + z(n.getUTCMonth() + 1) + z(n.getUTCDate()) + 'T' + z(n.getUTCHours()) + z(n.getUTCMinutes()) + z(n.getUTCSeconds()) + 'Z';
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Flight Chalker//Fixtures//EN', 'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:' + esc(d.calName), 'X-WR-CALDESC:' + esc('Fixtures from Flight Chalker (flightchalker.co.uk)'),
    'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H'];
  ev.sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1)).forEach((e) => {
    const t = times(e.date, e.time);
    L.push('BEGIN:VEVENT', 'UID:' + e.uid, 'DTSTAMP:' + stamp, 'DTSTART:' + t.start, 'DTEND:' + t.end, 'SUMMARY:' + esc(e.summary));
    if (e.location) L.push('LOCATION:' + esc(e.location));
    L.push('DESCRIPTION:' + esc(e.desc));
    if (e.url) L.push('URL:' + e.url);
    L.push('END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}

async function safe(p, fallback) { try { return await p; } catch (e) { return fallback; } }

export async function onRequestGet({ request }) {
  const u = new URL(request.url);
  if (u.searchParams.get('check')) return new Response(null, { status: 204, headers: { 'x-fc-calendar': '1', 'cache-control': 'no-store' } });
  const teamId = u.searchParams.get('team'), leagueParam = u.searchParams.get('league');
  const id = teamId || leagueParam;
  if (!id || !ID_OK.test(id)) return new Response('Missing or invalid team or league.', { status: 400 });
  try {
    let leagueId = leagueParam, teamName = '';
    if (teamId) {
      const t = await q('teams?id=eq.' + encodeURIComponent(teamId) + '&select=id,team_name,league_id');
      if (!t.length) return new Response('Team not found.', { status: 404 });
      leagueId = t[0].league_id; teamName = t[0].team_name;
    }
    const lg = await q('leagues?id=eq.' + encodeURIComponent(leagueId) + '&select=id,name,current_season,match_time');
    if (!lg.length) return new Response('League not found.', { status: 404 });
    const league = lg[0], season = league.current_season || 1, L = encodeURIComponent(leagueId);
    const fixtures = await q('league_fixtures?league_id=eq.' + L + '&season=eq.' + season + '&order=fixture_date.asc&select=id,fixture_date,home_team_id,away_team_id');
    const teams = await safe(q('teams?league_id=eq.' + L + '&select=id,team_name,venue_name,venue_address'),
      null) || await q('teams?league_id=eq.' + L + '&select=id,team_name');
    const cups = await safe(q('league_cups?league_id=eq.' + L + '&season=eq.' + season + '&select=id,name'), []);
    const ties = cups.length ? await safe(q('league_cup_ties?cup_id=in.(' + cups.map((c) => c.id).join(',') + ')&select=id,cup_id,round,home_team_id,away_team_id,is_bye,fixture_date'), []) : [];
    const weeks = await safe(q('league_cup_weeks?league_id=eq.' + L + '&season=eq.' + season + '&order=week_date.asc&select=week_date,label'), []);
    const ics = buildCalendar({ calName: (teamName || league.name) + ' fixtures', teamId: teamId || null, leagueName: league.name || 'League',
      matchTime: league.match_time, season, fixtures, teams, cups, ties, weeks, leagueId });
    return new Response(ics, { headers: {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': 'inline; filename="fixtures.ics"',
      'cache-control': 'public, max-age=900' } });
  } catch (e) {
    return new Response('Calendar is temporarily unavailable.', { status: 503, headers: { 'cache-control': 'no-store' } });
  }
}
