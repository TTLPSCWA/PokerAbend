// Tastaturfokus über das Neuzeichnen hinweg. Jeder neue Stand vom Server zeichnet Tisch, Leisten und Listen neu: Der Knopf, auf dem die Tastatur
// stand, ist danach ein anderer oder gesperrt, und der Browser finge wieder oben auf der Seite an. Dieser Baustein merkt sich, woran man das
// Bedienelement erkennt, und setzt den Fokus zurück. Er löst nie etwas aus. Wer Maus oder Finger benutzt, merkt nichts davon.
'use strict';
(() => {
  const CONTROL = 'a[href], button, input, select, textarea, summary, [tabindex]', PRESSED = 'a[href], button, summary, [role=button], input';
  const TYPING = 'textarea, select, input:not([type=button]):not([type=submit]):not([type=checkbox]):not([type=radio]):not([type=range])';
  const WAIT = 250;  // So lange darf ein Knopf gesperrt sein, etwa bis der Server antwortet. Danach rückt der Fokus auf seinen Bereich.
  const GRACE = 350; // So lange nimmt ein Knopf keine Taste an, auf den der Fokus von selbst gerückt ist. Wer selbst weitergeht, hebt das auf.
  const ARRIVAL = 1000, AT_MOST = 3000; // Dasselbe für etwas, das von selbst erschienen ist, etwa das Ergebnis. Jede weitere Taste verlängert das, höchstens bis AT_MOST.
  const trails = new Map(); // Ansicht → zuletzt benutzte Bedienelemente, das neueste vorn
  let keyboard = false, typing = false, last = null, standing = null, quietUntil = 0, arrival = null, moving = false, waiting = 0, again = 0, tried = 0, scrolledAway = false;

  const shown = (el) => (el.checkVisibility ? el.checkVisibility({ visibilityProperty: true }) : el.getClientRects().length > 0);
  const usable = (el) => !!el && el.isConnected && !el.matches(':disabled') && !el.closest('[inert]') && shown(el);
  const middle = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  // Ansicht: der oberste offene Dialog, sonst der Tisch oder die Startseite
  function view() {
    return [...document.querySelectorAll('dialog[open]')].filter((d) => d.matches(':modal')).at(-1)
      || document.querySelector('#game-root:not([hidden])') || document.querySelector('#hub:not([hidden])');
  }
  const viewOf = (el) => el.closest('dialog[open]') || el.closest('#game-root, #hub');

  // Woran man ein Bedienelement wiedererkennt: an seiner id, sonst an seinen data-Angaben, dem Ziel eines Links oder dem Namen eines Felds. Hat es
  // nichts davon, zählt das nächste Element darüber, das so etwas trägt, und dazu die Beschriftung. Sie allein genügt nicht, denn sie ändert sich
  // mit Sprache und Spielstand.
  const marks = (el) => [...el.attributes].filter((a) => a.name.startsWith('data-') && !/^data-(xp|i18n)/.test(a.name) || a.name === 'href' || a.name === 'name');
  const quoted = (value) => value.replace(/["\\]/g, '\\$&').replace(/\n/g, '\\a ');
  const selector = (el) => (el.id ? `#${CSS.escape(el.id)}` : el.localName + marks(el).map((a) => `[${a.name}="${quoted(a.value)}"]`).join(''));
  const label = (el) => (el.getAttribute('aria-label') || el.textContent).trim();
  // Dieselbe Art: Was der Knopf tut (data-g="card"), ist gleich. Welche Karte, welches Feld oder welche Person er meint, darf anders sein.
  const VERB = /^data-(g|kit|kit-panel|panel|act|do|action|program|end|pre|preset)$/, meansSomeone = (a) => /[\dA-Z]/.test(a.value);
  function kindOf(el) {
    const found = marks(el), verbs = found.filter((a) => VERB.test(a.name));
    return el.localName + (verbs.length ? verbs : found).map((a) => (!verbs.length && meansSomeone(a) ? `[${a.name}]` : `[${a.name}="${quoted(a.value)}"]`)).join('');
  }
  function describe(el) {
    const own = el.id || marks(el).length, root = viewOf(el), areas = [];
    for (let p = el.parentElement?.closest('[id]'); p; p = p.parentElement?.closest('[id]')) areas.push(p.id);
    let above = null;
    if (!own) for (above = el.parentElement; above && above !== root && !above.id && !marks(above).length;) above = above.parentElement;
    const same = own ? selector(el) : `${above && above !== root ? selector(above) + ' ' : ''}${el.localName}`;
    const all = [...root.querySelectorAll(same)], text = own ? null : label(el), named = all.filter((x) => label(x) === text);
    return { was: new WeakRef(el), same, kind: own && !el.id ? kindOf(el) : null, text, areas, count: all.length, nth: all.indexOf(el), named: named.indexOf(el), at: middle(el) };
  }

  // Der Bereich, in dem das Bedienelement lag. null: Er ist zugeklappt, etwa eine Seitenleiste.
  function areaOf(record) {
    for (const id of record.areas) {
      const area = document.getElementById(id);
      if (area) return shown(area) ? area : null;
    }
    return null;
  }
  function twin(record, root) {
    const all = [...root.querySelectorAll(record.same)];
    if (record.text === null) return all[Math.min(record.nth, all.length - 1)];
    const named = all.filter((el) => label(el) === record.text);
    return named[Math.min(record.named, named.length - 1)] || (all.length === record.count ? all[record.nth] : undefined);
  }
  function counterpart(record, area, root) {
    const same = twin(record, root);
    if (usable(same)) return { el: same, exact: true };
    if (!record.kind) return null;
    // Gespielt, geschlagen oder gesperrt: das nächste bedienbare Element derselben Art, bei Handkarten also die Karte, die jetzt dort liegt
    const far = (el) => { const [x, y] = middle(el); return Math.hypot(x - record.at[0], y - record.at[1]); };
    const near = [...area.querySelectorAll(record.kind)].filter(usable).sort((a, b) => far(a) - far(b))[0];
    return near ? { el: near, exact: false } : null;
  }

  /** Ragt das Element aus einem scrollbaren Bereich heraus? */
  function cutOff(el) {
    const r = el.getBoundingClientRect();
    for (let p = el.parentElement; p; p = p.parentElement) {
      if (getComputedStyle(p).overflow === 'visible') continue;
      const c = p.getBoundingClientRect();
      if (r.top < c.top - 1 || r.left < c.left - 1 || r.bottom > c.bottom + 1 || r.right > c.right + 1) return true;
    }
    return false;
  }
  function focus(el, was) {
    const away = scrolledAway; // wer mit Rad oder Finger woanders hingeschoben hat, liest dort: nur den Fokus setzen, nicht die Ansicht zurückziehen
    const pause = [quietUntil, arrival];
    el.focus({ preventScroll: true });
    [quietUntil, arrival] = pause; // ein neu gezeichneter Knopf ist kein eigener Schritt
    if (was) caret(was, el);
    if (!away && cutOff(el)) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    scrolledAway = away;
  }
  /** Schreibmarke und Auswahl des alten Felds übernehmen, sonst stünde das nächste Zeichen vor dem schon getippten Text */
  function caret(was, el) {
    if (was === el || !el.matches(TYPING) || el.matches('select')) return;
    if (was.selectionStart !== null && el.selectionStart !== null) el.setSelectionRange(was.selectionStart, was.selectionEnd, was.selectionDirection);
    else { const { value } = el; el.value = ''; el.value = value; } // Zahlenfelder verraten ihre Schreibmarke nicht: ans Ende
  }
  // Nichts Passendes da, etwa weil die anderen dran sind: Der Fokus wartet auf dem Bereich, damit die Tabulatortaste dort weitergeht
  function stand(area) {
    if (!area.hasAttribute('tabindex')) { area.tabIndex = -1; area.addEventListener('blur', () => area.removeAttribute('tabindex'), { once: true }); }
    standing = area;
    area.focus({ preventScroll: true });
  }

  // Fokus auf etwas, das von selbst erschienen ist. Wer im Spiel noch auf die Leertaste drückt, schlösse sonst das Ergebnis, bevor er es sieht.
  // hidden: So viele Millisekunden bleibt es noch unsichtbar, etwa hinter dem Schachmatt. Die Pause gilt nur für diesen einen Knopf.
  window.KeepFocus = { arrive(el, hidden = 0) {
    if (!el) return;
    el.focus();
    const from = performance.now() + hidden;
    arrival = { same: selector(el), until: from + ARRIVAL, atMost: from + AT_MOST };
  } };
  /** Wer selbst weitergeht, meint den Knopf, auf dem er dann steht */
  function ownStep() { quietUntil = 0; arrival = null; }

  /** Fokus zurücksetzen, wenn das Neuzeichnen ihn verloren hat. late: Der Knopf ist schon länger weg. */
  function restore(late = false) {
    const root = view();
    if (!root) return;
    const records = trails.get(root) || [], entered = root !== last;
    last = root;
    for (const record of records) {
      const area = areaOf(record);
      if (!area) continue; // zugeklappt: eins zurück, etwa auf den Knopf, der die Leiste geöffnet hat
      const next = counterpart(record, area, root);
      if (next) {
        const unasked = !next.exact || standing;
        standing = null; clearTimeout(waiting); waiting = 0;
        focus(next.el, next.exact && record.was.deref());
        // Rückt der Fokus auf einen anderen Knopf oder erst nach einer Pause zurück, gilt eine Taste, die gerade gedrückt wird, noch nicht für ihn
        if (unasked) quietUntil = performance.now() + GRACE;
        return;
      }
      if (late && standing !== area) stand(area);
      else if (!late && !standing) waiting ||= setTimeout(() => { waiting = 0; if (lost()) restore(true); }, WAIT);
      return;
    }
    if (!standing && (entered || records.length)) stand(root.querySelector('main') || root); // neue Ansicht: am Anfang beginnen
  }
  function lost() {
    const el = document.activeElement;
    return !el || el === document.body || el === standing || !el.isConnected || el.matches(':disabled') || !!el.closest('[hidden], [inert], dialog:not([open])');
  }
  /** Am Handy: Zeichnet sich das Feld neu, in dem gerade getippt wird, bleibt es offen. Sonst ginge mitten im Wort die Bildschirmtastatur zu. */
  function keepTyping() {
    const root = view(), record = trails.get(root)?.[0], field = record && twin(record, root);
    typing = usable(field) && field.matches(TYPING);
    if (typing) focus(field, record.was.deref());
  }
  function check() {
    if (!keyboard && !typing || !lost()) return;
    if (!keyboard) { keepTyping(); return; }
    // Läuft ein Echtzeitspiel, ändert sich die Seite laufend. Nach dem ersten Versuch genügt es, alle 100 ms nachzusehen.
    const next = tried + 100 - performance.now();
    if ((standing || waiting) && next > 0) { again ||= setTimeout(() => { again = 0; check(); }, next); return; }
    tried = performance.now();
    restore();
  }

  document.addEventListener('focusin', (e) => {
    const el = e.target, root = el.matches?.(CONTROL) && viewOf(el);
    if (!root || el === standing) return;
    if (moving) ownStep();
    scrolledAway = false;
    standing = null; clearTimeout(waiting); waiting = 0; last = root;
    const record = describe(el), before = (trails.get(root) || []).filter((r) => r.same !== record.same || r.nth !== record.nth);
    trails.set(root, [record, ...before].slice(0, 6));
  });
  document.addEventListener('focusout', (e) => {
    const el = e.target, root = viewOf(el);
    if (!e.relatedTarget) queueMicrotask(() => {
      if (document.activeElement !== document.body || !document.hasFocus()) return;
      if (!usable(el)) check(); // ausgeblendet, ohne dass sich die Seite neu gezeichnet hat
      else if (root) { trails.set(root, []); typing = false; } // absichtlich verlassen, etwa damit am Handy die Tastatur zugeht: nichts zurückholen
    });
  });
  document.addEventListener('pointerdown', () => { keyboard = typing = false; ownStep(); }, true);
  document.addEventListener('input', (e) => { typing = !!e.target.matches?.(TYPING); }, true);
  document.addEventListener('submit', () => { typing = false; }, true);
  // Hilfsmittel lösen einen Knopf ohne Taste und ohne Zeiger aus. Bleibt der Fokus dabei in einem Textfeld, hat nur die Eingabetaste der
  // Bildschirmtastatur das Formular abgeschickt: Holte die Seite das Feld zurück, verdeckte die Tastatur gleich die nächste Frage.
  document.addEventListener('click', (e) => { if (e.isTrusted && !e.detail && !document.activeElement?.matches(TYPING)) keyboard = true; }, true);
  document.addEventListener('scroll', () => {
    const el = document.activeElement;
    if (keyboard && el?.matches(CONTROL)) scrolledAway = cutOff(el);
  }, { capture: true, passive: true });
  document.addEventListener('keydown', (e) => {
    moving = true; setTimeout(() => { moving = false; }); // Rückt der Fokus jetzt weiter, dann durch diese Taste: Tabulator, Pfeiltasten in Hand und Rastern
    if (!e.target.matches?.(TYPING) || e.key === 'Tab' || matchMedia('(pointer: fine)').matches) keyboard = true; // sonst tippt da vielleicht nur die Bildschirmtastatur
    if (e.key === 'Enter' && !e.target.matches?.('textarea')) typing = false; // abgeschickt
    if (e.key === 'Tab' && waiting && lost()) restore(true); // von dort geht es gleich weiter
    // Eine gehaltene Taste löst nur einmal aus. Sonst träfe die Wiederholung nach dem Neuzeichnen schon den nächsten Knopf.
    if (e.key !== 'Enter' && e.key !== ' ' || !e.target.matches?.(PRESSED) || e.key === ' ' && e.target.matches(TYPING)) return;
    const now = performance.now(), early = arrival && now < arrival.until && e.target.matches(arrival.same);
    if (early) arrival.until = Math.max(arrival.until, Math.min(now + ARRIVAL, arrival.atMost));
    if (e.repeat || early || now < quietUntil) e.preventDefault();
  }, true);
  document.addEventListener('DOMContentLoaded', () => {
    // „Zum Inhalt springen“: an Navigation und Kopfleiste vorbei. Kein Link, denn die Startseite steuert ihre Seiten über den Teil nach # in der Adresse.
    document.getElementById('skip')?.addEventListener('click', () => { const root = view(); if (root) stand(root.querySelector('main') || root); });
    new MutationObserver(check).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'hidden', 'inert'] });
  });
  document.addEventListener('close', check, true); // Dialog zu: Hat sich die Seite dahinter neu gezeichnet, findet der Browser seinen Knopf nicht mehr
})();
