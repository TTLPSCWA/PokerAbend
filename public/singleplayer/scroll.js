/** Neu zeichnen, ohne dass die Seite springt: Safari setzt sie beim Austausch großer Inhalte an den Anfang. */
export function keepScroll(draw){const top=scrollY;draw();if(scrollY!==top)scrollTo({top,behavior:'instant'});}
