// The website leaderboard, kept in the D1 database "tower-tantrum" (table in leaderboard.sql).
// The Relay writes scores here after social.mjs has checked them. Nobody can send scores to this address.
const SHOW = 100;

// What social.mjs uses to save and remove scores. A problem with D1 never stops the game.
export function d1Board(db) {
  if (!db) return null;
  const quiet = (p) => p.then(() => true, (e) => { console.warn('Leaderboard database: ' + e.message); return false; });
  return {
    save: (list) => quiet(db.batch(list.map((e) => db.prepare(
      'INSERT INTO scores (code, name, level, xp, updated_at) VALUES (?1, ?2, ?3, ?4, ?5) ' +
      'ON CONFLICT(code) DO UPDATE SET name = ?2, level = ?3, xp = ?4, updated_at = ?5').bind(e.c, e.n, e.lv, e.xp, e.at)))),
    all: () => db.prepare('SELECT code AS c, name AS n, level AS lv, xp, updated_at AS at FROM scores').all().then((r) => r.results, () => []),
    drop: (code) => quiet(db.prepare('DELETE FROM scores WHERE code = ?1').bind(code).run()),
  };
}

// GET /api/leaderboard: the best players. Any website may show it. Friend codes stay private.
export async function leaderboard(env) {
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' };
  try {
    const [top, all] = await env.DB.batch([
      env.DB.prepare('SELECT name, level, xp FROM scores ORDER BY level DESC, xp DESC, updated_at LIMIT ?1').bind(SHOW),
      env.DB.prepare('SELECT COUNT(*) AS n FROM scores'),
    ]);
    return new Response(JSON.stringify({ players: all.results[0].n, top: top.results }), { headers: { ...headers, 'Cache-Control': 'public, max-age=15' } });
  } catch (e) {
    console.warn('Leaderboard: ' + e.message);
    return new Response(JSON.stringify({ error: "The leaderboard isn't loading right now." }), { status: 503, headers: { ...headers, 'Cache-Control': 'no-store' } });
  }
}
