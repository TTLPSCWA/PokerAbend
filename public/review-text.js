// Rückblick als Textdatei (Markdown). Auf Deutsch schreibt sie der Server (/api/evenings/:id/export), auf Englisch die Seite mit ihrem Wörterbuch.
import { msg, spoken } from './message.js';

const md = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[\\`*_{}[\]()#+.!|~-]/g, '\\$&').replace(/[\r\n]+/g, ' ');
/** say bekommt jede Beschriftung als Meldung { text, m } und gibt sie in der gewünschten Sprache zurück (I18n.message). Namen gehen daran vorbei. */
export function reviewMarkdown(r, say = ({ text }) => text) {
  const names = new Map(r.players.map((p) => [p.key, p.name])), t = (text) => say(spoken(text));
  const table = (columns, rows) => `| ${columns.map(([label]) => t(label)).join(' | ')} |\n| ${columns.map(([, line = '---']) => line).join(' | ')} |\n${rows.map((row) => `| ${row.join(' | ')} |`).join('\n')}`;
  const NUMBER = '---:', status = { done: 'Abgeschlossen', stopped: 'Vorzeitig beendet' }[r.status] || 'Noch nicht abgeschlossen';
  return `# ${md(r.name)}\n\n${t(status)} · ${t(msg`${r.stations.length}/${r.planned} Stationen`)}\n\n## ${t('Gesamtwertung')}\n\n${table([['Platz'], ['Name'], ['Abendpunkte', NUMBER]], r.standings.map((p) => [p.place, md(p.name), p.points]))}\n\n`
    + (r.mode === 'team' ? `## ${t('Teamwertung')}\n\n${r.teams.map((p) => `- ${p.name}: ${p.points}`).join('\n')}\n\n` : '')
    + `## ${t('Spiele')}\n\n${r.stations.map((s) => `### ${s.index + 1}. ${md(t(s.gameName))}\n\n${t('Rohwert')}: ${md(t(s.scoreLabel))}${s.lowWins ? ` (${t('wenig ist gut')})` : ''}\n\n${table([['Name'], ['Rohwert', NUMBER], ['Abendpunkte', NUMBER]], s.values.map((v) => [md(names.get(v.player)), v.raw, v.points]))}\n`).join('\n')}\n`;
}
