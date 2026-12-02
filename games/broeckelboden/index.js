import { FloorRoom, realtimeGameOptions } from '../realtime-room.js';
import { turnGame } from '../../server/turn-game.js';
import { glyph } from '../art-kit.js';

export default turnGame(FloorRoom, {
  id: 'broeckelboden', name: 'Bröckelboden', description: 'Der Boden zerbricht unter deinen Füßen. Bleib in Bewegung und halte länger durch als die anderen.', art: glyph('floor', '#7A5238'),
  ...realtimeGameOptions(),
});
