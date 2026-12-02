import { CrownRoom, realtimeGameOptions } from '../realtime-room.js';
import { turnGame } from '../../server/turn-game.js';
import { glyph } from '../art-kit.js';

export default turnGame(CrownRoom, {
  id: 'kronenjagd', name: 'Kronenjagd', description: 'Hol dir die Krone, fliehe vor den anderen und sammle Punkte für jede Sekunde mit Krone.', art: glyph('crown', '#5A468F'),
  ...realtimeGameOptions(),
});
