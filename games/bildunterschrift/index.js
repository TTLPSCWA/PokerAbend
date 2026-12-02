import { CaptionRoom, drawingGameOptions } from '../drawing-room.js';
import { turnGame } from '../../server/turn-game.js';
import { glyph } from '../art-kit.js';

export default turnGame(CaptionRoom, {
  id: 'bildunterschrift', name: 'Bildunterschrift', description: 'Lustige Beschriftungen zu selbst gezeichneten Bildern finden.', art: glyph('pen'),
  ...drawingGameOptions(3),
});
