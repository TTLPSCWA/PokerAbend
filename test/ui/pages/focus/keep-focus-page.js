// Ein kleiner Tisch, der sich wie die echten bei jedem Stand neu zeichnet. clicks: was wirklich ausgelöst wurde
'use strict';
const clicks = [], $ = (id) => document.getElementById(id);
const card = (value, off) => `<button type="button" data-g="card" data-card="${value}" ${off ? 'disabled' : ''}>${value}</button>`;
/** cards: Hand, off: alles gesperrt, more: weiterer Inhalt der Leiste */
function draw({ cards = ['7h', '8h', '9h', 'Th'], off = false, more = '' } = {}) {
  $('dock').innerHTML = `<div class="hand">${cards.map((value) => card(value, off)).join('')}</div>${more}`;
}
document.addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  clicks.push(button.dataset.card || button.dataset.kitPanel || button.dataset.kit || button.value || button.id || button.textContent);
  window.onPlay?.(button);
});
draw();
