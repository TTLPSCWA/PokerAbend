// Beschreibung der Idle-Spiele für Bibliothek und Adminseite. Ob eines läuft, entscheiden server/idle/registry.js und die Schalter in /admin.
const idle = (id, name, nameEn, { duration, emblem, sign, description, descriptionEn }) => Object.freeze({
  id, name, nameEn, category: 'idle', idle: true, minPlayers: 1, maxPlayers: 1, duration,
  art: `<span class="${emblem}" aria-hidden="true">${sign}</span>`, description, descriptionEn,
});

export const IDLE_GAMES = Object.freeze([
  idle('spielhalle', 'Die Spielhalle', 'The Game Hall', {
    duration: 10, emblem: 'hall-emblem', sign: '♣',
    description: 'Bediene Gäste und baue deine Spielhalle in fünf Phasen aus.', descriptionEn: 'Serve guests and grow your game hall through five phases.',
  }),
  idle('studio', 'Game Studio Tycoon', 'Game Studio Tycoon', {
    duration: 15, emblem: 'studio-emblem', sign: '✧',
    description: 'Entwickle Spiele, baue ein Team auf und führe dein eigenes Medienhaus.', descriptionEn: 'Make games, grow your team and build your own media company.',
  }),
  idle('factory', 'Factory Empire', 'Factory Empire', {
    duration: 15, emblem: 'factory-emblem', sign: '⚙',
    description: 'Baue Produktionsstraßen, versorge Maschinen mit Strom und verbinde vier Regionen.', descriptionEn: 'Build production lines, power your machines and connect four regions.',
  }),
]);
export const idleGame = (id) => IDLE_GAMES.find((game) => game.id === id);
