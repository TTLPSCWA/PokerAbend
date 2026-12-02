import { KritzelRoom, drawingGameOptions } from '../drawing-room.js';
import { turnGame } from '../../server/turn-game.js';
import { glyph } from '../art-kit.js';

export default turnGame(KritzelRoom, {
  id: 'kritzelpost', name: 'Kritzelpost', description: 'Ein Begriff wandert als Bild und Beschreibung durch die Runde.', art: glyph('pen'),
  ...drawingGameOptions(1, 3),
});
