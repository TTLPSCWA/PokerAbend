import { GuessRoom, drawingGameOptions } from '../drawing-room.js';
import { turnGame } from '../../server/turn-game.js';
import { glyph } from '../art-kit.js';

export default turnGame(GuessRoom, {
  id: 'malen-raten', name: 'Malen & Raten', description: 'Eine Person zeichnet, alle anderen erraten den geheimen Begriff.', art: glyph('pen'),
  ...drawingGameOptions(6),
});
