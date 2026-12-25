// Lesende Schnittstellen zu Ergebnissen: Abzeichen, Abend-Rückblicke, Bestenliste und Rangliste. Der Zugang wird vorher in server/index.js geprüft.
import { DEFAULT_GAME } from '../games/index.js';
import { RANK_PERIODS } from './leaderboard.js';
import { reviewMarkdown } from '../public/review-text.js';
import { noStore } from './security.js';
import { explain } from './refused.js';

const failed = (res, error) => res.status(error.status || 500).json(explain(error));

/** Reihenfolge der Bestenliste: Siege, dann Siegquote, dann Punkte. Zählen wenige Punkte, gilt der Schnitt je Partie. */
export const byRank = (lowWins) => (a, b) => b.wins - a.wins || b.wins / b.played - a.wins / a.played
  || (lowWins ? a.points / a.played - b.points / b.played : b.points - a.points);

/** gameInfo: Wertungsangaben je Spiel und Variante; competitionAllowed(req): darf diese Anfrage Daten anderer sehen? */
export function mountResultsAPI(app, { accounts, achievements, leaderboard, reviews, gameInfo, competitionAllowed }) {
  const games = Object.values(gameInfo);
  // Nur echte Spiel-IDs – „__proto__“ oder „constructor“ sind keine Spiele
  const gameOf = (id, fallback) => (typeof id === 'string' && Object.hasOwn(gameInfo, id) ? id : fallback);

  app.get('/api/achievements/players', noStore, (req, res) => res.json({ names: competitionAllowed(req) ? achievements.players(req.query.q, req.accountId) : [] }));
  app.get('/api/achievements', noStore, (req, res) => {
    try {
      // me=1: die Erfolge genau dieses Kontos (gleiche Namen bleiben getrennt); sonst nach Name
      const account = req.query.me === '1' ? accounts.get(req.accountId) : null;
      if (!account) return res.json(competitionAllowed(req) ? achievements.detail(req.query.name, { viewer: req.accountId }) : achievements.catalogOnly());
      const { detail } = achievements.reconcile(account.id, account.name || req.query.name);
      accounts.save();
      res.json(detail);
    } catch (error) { failed(res, error); }
  });

  const archive = [noStore, (_req, res, next) => (reviews ? next()
    : res.status(503).json({ error: 'Das Rückblick-Archiv ist derzeit nicht lesbar. Die Spiele funktionieren weiterhin.' }))];
  app.get('/api/evenings', archive, (req, res) => res.json(reviews.list({
    query: String(req.query.q || '').slice(0, 80), page: Number(req.query.page) || 1, known: String(req.query.known || '').split(',').slice(0, 100),
  })));
  app.get('/api/evenings/:id', archive, (req, res) => { try { res.json(reviews.get(req.params.id)); } catch (error) { failed(res, error); } });
  app.get('/api/evenings/:id/export', archive, (req, res) => {
    try {
      const review = reviews.get(req.params.id), text = reviewMarkdown(review); // erst der Text, dann die Kopfzeilen: Ein Fehler ist keine Datei
      res.attachment(`spieleabend-${review.id}.md`).type('text/markdown; charset=utf-8').send(text);
    } catch (error) { failed(res, error); }
  });

  // Bestenliste über alle Abende: ?game=maumau&period=all|2026-10
  app.get('/api/leaderboard', noStore, (req, res) => {
    const game = gameOf(req.query.game, DEFAULT_GAME), months = leaderboard.months();
    const period = months.includes(req.query.period) ? req.query.period : 'all';
    res.json({ game, period, months, current: leaderboard.currentMonth(), games, rows: leaderboard.table(game, period).sort(byRank(gameInfo[game].lowWins)) });
  });
  // V2-03: nur qualifizierte (Ranked-)Ergebnisse; period: week | month | all. Die alte Namensstatistik bleibt unter /api/leaderboard.
  app.get('/api/ranked', noStore, (req, res) => {
    const game = gameOf(req.query.game, 'all'), period = RANK_PERIODS.includes(req.query.period) ? req.query.period : 'all';
    const rows = leaderboard.rankedTable(game, period, !!gameInfo[game]?.lowWins, { withOwner: true });
    res.json({ view: 'ranked', game, period, games, summary: leaderboard.rankedSummary(game, period),
      rows: rows.map(({ owner, ...row }) => ({ ...row, gameId: accounts.get(owner)?.gameId || null })) });
  });
}
