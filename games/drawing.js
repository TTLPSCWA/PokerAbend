// Kleine, überprüfbare Vektorzeichnungen statt hochgeladener Bilder oder HTML.
export const COLORS = ['#172b25', '#df493d', '#e8aa32', '#358856', '#368ad4', '#8954ba', '#ffffff'];
export const MAX_STROKES = 60;
export const MAX_POINTS = 800;
export function cleanDrawing(value) {
  if (!Array.isArray(value) || value.length > MAX_STROKES) throw new Error('Höchstens 60 Striche pro Bild');
  let count = 0;
  return value.map((stroke) => {
    if (!stroke || !COLORS.includes(stroke.color) || ![3, 8, 18, 36].includes(stroke.size) || !Array.isArray(stroke.points) || !stroke.points.length || stroke.points.length > 100) throw new Error('Ungültiger Zeichenstrich');
    count += stroke.points.length;
    if (count > MAX_POINTS) throw new Error('Das Bild ist voll; nutze Rückgängig oder weniger Striche');
    const points = stroke.points.map((p) => {
      if (!Array.isArray(p) || p.length !== 2 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 1000)) throw new Error('Ungültiger Zeichenpunkt');
      return [...p];
    });
    return { color: stroke.color, size: stroke.size, points };
  });
}
// [deutsch, englisch]: Der erste englische Begriff steht auf der Karte, geraten gelten alle
export const WORDS = [
  ['Regenschirm', 'Umbrella'], ['Schneemann', 'Snowman'], ['Fahrrad', 'Bicycle/Bike'], ['Kaktus', 'Cactus'], ['Leuchtturm', 'Lighthouse'], ['Schmetterling', 'Butterfly'],
  ['Zahnbürste', 'Toothbrush'], ['Rakete', 'Rocket'], ['Schloss', 'Castle/Lock/Padlock'], ['Elefant', 'Elephant'], ['Gitarre', 'Guitar'], ['Schatzkarte', 'Treasure map'],
  ['Pinguin', 'Penguin'], ['Wasserkocher', 'Kettle'], ['Roboter', 'Robot'], ['Feuerwehr', 'Fire engine/Fire truck/Fire brigade'], ['Segelboot', 'Sailing boat/Sailboat'],
  ['Sonnenblume', 'Sunflower'], ['Käse', 'Cheese'], ['Schlüssel', 'Key'], ['Drachen', 'Kite/Dragon'], ['Heißluftballon', 'Hot-air balloon/Balloon'], ['Vulkan', 'Volcano'],
  ['Eisbecher', 'Ice cream sundae/Sundae/Ice cream'], ['Schildkröte', 'Turtle/Tortoise'], ['Kopfhörer', 'Headphones'], ['Baumhaus', 'Tree house'], ['Krone', 'Crown'],
  ['Waschmaschine', 'Washing machine'], ['Spinnennetz', 'Spider web/Cobweb/Spider’s web'], ['Bücherregal', 'Bookshelf/Bookcase'], ['U-Boot', 'Submarine'],
  ['Windmühle', 'Windmill'], ['Würfel', 'Dice/Die/Cube'], ['Ananas', 'Pineapple'], ['Seestern', 'Starfish'], ['Taschenlampe', 'Torch/Flashlight'],
  ['Gießkanne', 'Watering can'], ['Schaukel', 'Swing'], ['Briefkasten', 'Letterbox/Mailbox/Postbox'],
];
export const wordKey = (text) => String(text).toLocaleLowerCase('de').replaceAll('ä', 'ae').replaceAll('ö', 'oe').replaceAll('ü', 'ue').replaceAll('ß', 'ss').replace(/[^a-z0-9]/g, '');
