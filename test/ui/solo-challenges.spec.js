// Herausforderungen auf der Einzelspieler-Seite: Auswahl, Sprung zum Level, Wertung im selben Zeitraum, Englisch
import {test,expect,login} from './helpers.js';
import {fitsWidth,takeShot} from './screens.js';
import {challenge} from '../../public/singleplayer/challenges.js';
import * as soko from '../../public/singleplayer/sokoban-logic.js';
import {solve} from '../../public/singleplayer/sokoban-solver.js';
const shot=(page,info,name)=>takeShot(page,info,name,{keep:'SOLO_CHALLENGES_CAPTURE',dir:'docs/solo-games/collection-screenshots',jpeg:72});
const library=(page)=>page.evaluate(()=>{location.hash='#spiele/einzelspieler';});
const start=(page,level)=>page.locator(`.sc-item[href="#solo/${level.game}/${level.id}"]`);

test('Tages- und Wochenaufgaben führen zum Level, eine Lösung zählt sofort, ein laufendes Spiel bleibt',async({page,app},info)=>{
  // Ein fester Tag, an dem Sokoban die leichte Aufgabe ist: Ein Lager lässt sich mit einem gestellten Stand sicher zu Ende spielen
  let date=new Date(2027,0,4,12);while(challenge('day',date)[0].game!=='sokoban')date=new Date(date.getTime()+864e5);
  const [level]=challenge('day',date),week=challenge('week',date);await page.clock.install({time:date});
  await login(page,app);await library(page);
  await expect(page.locator('[data-challenges=day] .sc-item')).toHaveCount(3);await expect(page.locator('[data-challenges=day] summary')).toContainText('0 von 3');
  const weekly=page.locator('[data-challenges=week]');if(page.viewportSize().width<821){await expect(weekly).not.toHaveAttribute('open');await weekly.locator('summary').click();}await expect(weekly.locator('.sc-item')).toHaveCount(5);await expect(start(page,week[4]).first()).toBeVisible();
  expect(await fitsWidth(page)).toBe(true);await shot(page,info,'herausforderungen');
  // Der Link startet nichts von selbst, und nach dem Neuladen ist er verbraucht
  await start(page,level).first().click();await expect(page.locator('.lg-wish')).toContainText(`Level ${level.number}`);expect(await page.evaluate(()=>[location.hash,localStorage.getItem('poker:singleplayer:sokoban')])).toEqual(['#solo/sokoban',null]);
  await page.locator('.lg-wish [data-level]').click();await expect(page.locator('.lg-board')).toBeVisible();
  // Seite neu gezeichnet (Sprachwechsel): Das Spiel läuft weiter
  await page.evaluate(()=>renderHub());await expect(page.locator('.lg-board')).toBeVisible();await expect(page.locator('.sp-paused')).toHaveCount(0);
  // Zu Ende spielen, wie der Löser es vormacht: hinter die Kiste gehen, schieben
  const l=soko.LEVELS.find((x)=>x.id===level.id),s=soko.create({difficulty:l.difficulty,level:l.id}),names={[-l.width]:'up',1:'right',[l.width]:'down',[-1]:'left'};
  for(const {at,d}of solve(l).solution){if(s.player!==at-d){await page.locator(`[data-cell="${at-d}"]`).click();soko.go(s,at-d);}await page.locator(`[data-cell="${at}"]`).click();soko.move(s,names[d]);await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('poker:singleplayer:sokoban')).state.player)).toBe(s.player);}
  await page.locator('.lg-result a').click();await expect(start(page,level).first()).toHaveClass(/solved/);await expect(start(page,level).first()).toContainText('Gold');await expect(page.locator('[data-challenges=day] summary')).toContainText('1 von 3');
  await shot(page,info,'herausforderungen-geschafft');
  // Am nächsten Tag gibt es neue Aufgaben. Der Fortschritt bleibt.
  await page.clock.setFixedTime(new Date(date.getTime()+864e5));await page.evaluate(()=>renderHub());await expect(page.locator('[data-challenges=day] summary')).toContainText('0 von 3');await expect(page.locator('.sc-all summary')).toContainText('1 von');
  await page.locator('.sc-all summary').click();await expect(page.locator('.sc-all li')).toHaveCount(12);expect(await fitsWidth(page)).toBe(true);
});
test('Ein Link in ein anderes Spiel ersetzt nichts, falsche Level stören nicht, Englisch vollständig',async({page,app})=>{
  await login(page,app);await page.evaluate(()=>{location.hash='#solo/wellenwacht/ww-delta';});await expect(page.locator('.lg-resume')).toHaveCount(0);await expect(page.locator('.ww-brief')).toContainText('Zwillingsdelta');
  await page.evaluate(()=>{location.hash='#solo/memory/gibt-es-nicht';});await expect(page.locator('.cp')).toBeVisible();await expect(page.locator('.lg-wish')).toHaveCount(0);
  // Ein angefangenes Spiel wartet neben dem gewünschten Level
  await page.locator('[data-setup] button[type=submit]').click();await expect(page.locator('.lg-board')).toBeVisible();const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('poker:singleplayer:memory')).state.seed),seed=await saved();
  await library(page);await page.evaluate(()=>{location.hash='#solo/memory/mm-garden-02';});await expect(page.locator('.lg-wish')).toBeVisible();await expect(page.locator('[data-action=cancel-new]')).toBeVisible();expect(await saved()).toBe(seed);
  await page.locator('[data-action=cancel-new]').click();await expect(page.locator('.lg-board')).toBeVisible();expect(await saved()).toBe(seed);
  await page.evaluate(()=>I18n.select('en'));await library(page);await expect(page.locator('.solo-challenges')).toContainText('Three levels from three games');await expect(page.locator('.sc-all summary')).toContainText('levels solved');
});
test('Bleibt die Seite über Mitternacht offen, stehen dort die neuen Aufgaben',async({page,app})=>{
  const date=new Date(2027,0,6,23,59,30),links=(d)=>challenge('day',d).map((l)=>`#solo/${l.game}/${l.id}`),shown=()=>page.locator('[data-challenges=day] .sc-item').evaluateAll((all)=>all.map((a)=>a.getAttribute('href')));
  await page.clock.install({time:date});await login(page,app);await library(page);await expect.poll(shown).toEqual(links(date));
  await page.clock.fastForward(60000);await expect.poll(shown).toEqual(links(new Date(2027,0,7)));
});
