// Namen der Karten des französischen Blatts in Meldungen: „Pik Dame“, „Kreuz 2“
export const SUIT_NAME = { c: 'Kreuz', s: 'Pik', h: 'Herz', d: 'Karo' };
const RANK_NAME = { T: '10', J: 'Bube', Q: 'Dame', K: 'König', A: 'Ass' };
export const cardName = (c) => `${SUIT_NAME[c[1]]} ${RANK_NAME[c[0]] || c[0]}`;
