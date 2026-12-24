// RF-15: Adminseite bei langsamer Verbindung. Von mehreren Abfragen derselben Ansicht gilt die letzte, egal in welcher Reihenfolge die Antworten kommen.
import { test, expect, openAdmin, enterAdminPassword, holdRoute } from './helpers.js';
import { account, accountFiles } from './accounts-fixture.js';

const people = [['Anna', 30], ['Ben', 25], ['Dora', 5]].flatMap(([name, count], k) => Array.from({ length: count }, (_, i) =>
  account(`${k}${String(i).padStart(3, '0')}`.padEnd(32, 'a'), `#${name[0]}A${2 + Math.floor(i / 8)}${2 + (i % 8)}`, `${name} ${i + 1}`))); // Game-IDs kennen weder 0 noch 1
test.use({ adminPassword: 'Admin-Test-RF15', seedFiles: accountFiles(people) });

const asks = (path, q) => (url) => url.pathname === '/admin/api' + path && (q === undefined || url.searchParams.get('q') === q);
const names = (admin) => admin.locator('#players tbody b').allTextContents();
const only = async (admin, name) => { const list = await names(admin); return list.length > 0 && list.every((text) => text.startsWith(name + ' ')); };
const search = async (admin, q) => { await admin.locator('#player-search [name=q]').fill(q); await admin.locator('#player-search button[type=submit]').click(); };
const twoFrames = (admin) => admin.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

async function withAdmin({ page, app }, run) {
  const { admin, errors } = await openAdmin(page.context(), app);
  try {
    await expect(admin.locator('#player-count')).toHaveText('60 von 60 Konten');
    await run(admin);
    expect(errors).toEqual([]);
  } finally { await admin.close(); }
}

test('Zwei schnelle Suchen: Die letzte gilt, auch wenn die Antwort der ersten später kommt oder sie nichts findet', async ({ page, app }) => withAdmin({ page, app }, async (admin) => {
  const anna = await holdRoute(admin, asks('/players/list', 'Anna'));
  await search(admin, 'Anna'); await anna.reached();
  await search(admin, 'Ben');
  await expect.poll(() => only(admin, 'Ben')).toBe(true);
  await search(admin, 'gibt es nicht');
  await expect(admin.locator('#players')).toHaveText('Keine Konten gefunden.');
  await anna.release(); await twoFrames(admin);
  await expect(admin.locator('#players')).toHaveText('Keine Konten gefunden.');
  await expect(admin.locator('#player-count')).toHaveText('0 von 60 Konten');
}));

test('Netzwerkfehler: Die Liste der vorigen Suche bleibt nicht stehen, und die nächste Suche geht wieder', async ({ page, app }) => withAdmin({ page, app }, async (admin) => {
  const anna = await holdRoute(admin, asks('/players/list', 'Anna'));
  await search(admin, 'Anna'); await anna.reached();
  await admin.route(asks('/players/list', 'Ben'), (route) => route.abort('failed'));
  await search(admin, 'Ben');
  await expect(admin.locator('#players')).toHaveText('Die Liste wurde nicht geladen. Bitte noch einmal suchen.');
  await expect(admin.locator('#msg')).toHaveClass('bad');
  await anna.release(); await twoFrames(admin);
  await expect(admin.locator('#players')).toHaveText('Die Liste wurde nicht geladen. Bitte noch einmal suchen.');
  await admin.locator('#player-select-page').click();
  await expect(admin.locator('#player-selected'), 'nichts Unsichtbares ausgewählt').toHaveText('0 ausgewählt');
  await search(admin, 'Dora');
  await expect.poll(() => only(admin, 'Dora')).toBe(true);
}));

test('Abmelden während einer Suche: Späte Antworten zeigen nichts und melden die neue Anmeldung nicht wieder ab', async ({ page, app }) => withAdmin({ page, app }, async (admin) => {
  const anna = await holdRoute(admin, asks('/players/list', 'Anna'));
  let refuse; const expired = new Promise((resolve) => { refuse = resolve; }), asked = [];
  await admin.route(asks('/tickets', 'alt'), async (route) => { // nur die Abfrage vor dem Abmelden bekommt die späte Absage
    if (asked.length) return route.continue();
    asked.push(1); await expired; await route.fulfill({ status: 401, json: { error: 'Nicht angemeldet' } }).catch(() => {});
  });
  await search(admin, 'Anna'); await anna.reached();
  await admin.locator('#ticket-filter [name=q]').fill('alt'); await admin.locator('#ticket-filter button[type=submit]').click();
  await expect.poll(() => asked.length).toBe(1);
  await admin.locator('#logout').click();
  await expect(admin.locator('#login')).toBeVisible();
  await enterAdminPassword(admin, app.adminPassword);
  await expect(admin.locator('#app')).toBeVisible();
  await search(admin, '');
  await expect(admin.locator('#player-count')).toHaveText('60 von 60 Konten');
  await anna.release(); refuse(); await twoFrames(admin);
  await expect(admin.locator('#app')).toBeVisible();
  await expect(admin.locator('#player-count')).toHaveText('60 von 60 Konten');
}));

test('Blättern und „Alle Treffer auswählen“ gelten für die angezeigte Suche, nicht für noch nicht abgeschickte Eingaben', async ({ page, app }) => withAdmin({ page, app }, async (admin) => {
  await admin.locator('#player-search [name=pageSize]').selectOption('25');
  await search(admin, 'Anna');
  await expect(admin.locator('#player-count')).toHaveText('30 von 60 Konten');
  await admin.locator('#player-search [name=q]').fill('');
  await admin.getByRole('button', { name: 'Weiter →' }).click();
  await expect(admin.locator('#player-pager')).toContainText('Seite 2 von 2');
  expect(await only(admin, 'Anna')).toBe(true);
  await admin.locator('#player-select-all').click();
  await expect(admin.locator('#player-selected')).toHaveText('30 ausgewählt');
}));

test('Zusammenführen: Es bleibt bei den verglichenen Konten, auch wenn während des Vergleichs jemand anderes ausgewählt wird', async ({ page, app }) => withAdmin({ page, app }, async (admin) => {
  await search(admin, 'Dora');
  await expect.poll(() => only(admin, 'Dora')).toBe(true);
  const ids = await admin.locator('#players tbody code').allTextContents(), pick = (kind, i) => admin.locator(`#players tbody tr`).nth(i).locator(`[data-merge-${kind}]`).click();
  await pick('from', 0); await pick('to', 1);
  const compare = await holdRoute(admin, asks('/players/compare'));
  await admin.locator('#merge-compare').click(); await compare.reached();
  await pick('from', 2);
  await compare.release();
  await expect(admin.locator('#danger')).toContainText(ids[0]);
  await expect(admin.locator('#danger')).not.toContainText(ids[2]);
  const sent = admin.waitForRequest((r) => r.url().endsWith('/players/merge'));
  await admin.locator('#danger-ok').click();
  expect((await sent).postDataJSON()).toEqual({ from: ids[0], to: ids[1] });
  await expect(admin.locator('#msg')).toHaveText(`${ids[0]} wurde mit ${ids[1]} zusammengeführt`);
}));

test('Zwei Spiele schnell ausblenden: Beide Schalter zeigen den neuen Stand, auch wenn die ältere Antwort zuletzt kommt', async ({ page, app }) => withAdmin({ page, app }, async (admin) => {
  let open; const gate = new Promise((resolve) => { open = resolve; }), answered = [];
  await admin.route(asks('/features/games/maumau'), async (route) => { const response = await route.fetch(); answered.push(1); await gate; await route.fulfill({ response }); });
  const toggle = (id) => admin.locator(`#feature-games button[role=switch][data-game="${id}"]`);
  await toggle('maumau').click();
  await expect.poll(() => answered.length).toBe(1); // der Server hat schon ausgeblendet, die Antwort ist unterwegs
  await toggle('durak').click();
  await expect(toggle('durak')).toHaveAttribute('aria-checked', 'false');
  open();
  await expect(admin.locator('#msg')).toHaveText('Spiel maumau: ausgeblendet');
  await expect(toggle('maumau')).toHaveAttribute('aria-checked', 'false');
  await expect(toggle('durak')).toHaveAttribute('aria-checked', 'false');
}));
