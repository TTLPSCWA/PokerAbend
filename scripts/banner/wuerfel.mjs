// Banner der Würfelspiele.
import { oval, pfad, strich, ton, wuerfel, reihe, g, an, recht } from './zeichnen.mjs';

export default {
  // Kniffel: der Becher ist gerade gekippt, vier Sechsen liegen, der fünfte Würfel rollt noch aus.
  kniffel: { grund: '#8a5a34', bild: () => {
    const holz = '#8a5a34', leder = '#7d2f2a';
    return reihe(6, (i) => recht(0, i * 62 - 6, 640, 60, ton(holz, i % 2 ? .94 : 1.05)) + strich(`M${40 + i * 90} ${i * 62 + 20}q60 10 130 2M${360 - i * 30} ${i * 62 + 36}q70-8 150 3`, ton(holz, .8), 2, 'opacity=".5"'))
      + oval(176, 214, 150, 60, '#000', 'opacity=".3"')
      + g(pfad('M-128-66C-140-30-140 30-128 66L84 92C120 60 120-60 84-92z', leder) + pfad('M-128 66L84 92C102 76 110 40 111 0L-137 0C-138 26-134 50-128 66z', ton(leder, .78)) + oval(84, 0, 34, 92, ton(leder, 1.18)) + oval(86, 0, 27, 80, '#2a1210') + pfad('M-92-71C-104-30-104 30-92 71L-78 73C-90 30-90-30-78-73z', '#c79a55') + pfad('M40-87C52-40 52 40 40 87L52 88C64 40 64-40 52-88z', '#c79a55'), an(170, 150, 17))
      + wuerfel(352, 210, 62, [6, 2]) + wuerfel(470, 186, 62, [6, 4]) + wuerfel(432, 296, 66, [6, 3]) + wuerfel(552, 276, 66, [6, 5])
      + g(wuerfel(0, 40, 64, [6, 3], '#f4ecd9', '#a8322d', 0), an(296, 306, -14));
  } },
};
