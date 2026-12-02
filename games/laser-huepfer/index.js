import { LaserRoom, realtimeGameOptions } from '../realtime-room.js';
import { turnGame } from '../../server/turn-game.js';
import { glyph } from '../art-kit.js';

export default turnGame(LaserRoom, {
  id: 'laser-huepfer', name: 'Laser-Hüpfer', description: 'Spring über wandernde Laser oder weiche aus. Wer zuletzt übrig bleibt, gewinnt.', art: glyph('laser', '#B8433F'),
  ...realtimeGameOptions(),
});
