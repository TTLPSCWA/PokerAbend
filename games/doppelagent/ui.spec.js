import { test, expect, openRoomPeer } from '../../test/ui/helpers.js';
import { eachScreen, takeShot } from '../../test/ui/screens.js';
import { expectRoomAction as emit } from '../../test/ui/room-action.js';
import { hostRoom } from '../../test/ui/table.js';
const shot = (page, info, name) => takeShot(page, info, name, { keep: 'BACKLOG05_CAPTURE', dir: 'docs/design/screenshots/doppelagent' });
test('Doppelagent: real bot questions, secret dossier, location exclusions, accusation, spectator, pause, reconnect and English',async({page,app,browser},info)=>{
  test.setTimeout(120000);await hostRoom(page, app, 'doppelagent', { sit: false });await expect(page.locator('.da-file')).toBeVisible();await page.locator('[data-g=edit]').click();await expect(page.locator('[data-g=location]')).toHaveCount(30);await page.locator('[data-g=location][data-id=salt]').click();await expect.poll(()=>page.evaluate(()=>lastState.g.excluded.includes('salt'))).toBe(true);await shot(page,info,'lobby');
  await emit(page, 'sit');for(let i=0;i<2;i++)await emit(page, 'addBot');await emit(page, 'start');await expect(page.locator('.da-secret')).toBeVisible();await shot(page,info,'private-card');
  await expect.poll(()=>page.evaluate(()=>lastState.turnId===lastState.you.id)).toBe(true);await page.locator('#da-text').fill('Was fällt dir hier zuerst auf?');await page.locator('[data-g=submit]').click();await expect(page.locator('.da-transcript')).toContainText('Was fällt dir');await expect.poll(()=>page.evaluate(()=>lastState.g.transcript.length)).toBeGreaterThan(1);await shot(page,info,'bot-answer');
  const code=await page.evaluate(()=>lastState.code),{ page: watch, context } = await openRoomPeer(browser, app, { code, name: 'Watcher', mode: 'watch' });try {await expect(watch.locator('.da-file')).toBeVisible();expect(await watch.evaluate(()=>lastState.g.secret)).toBe(null);await shot(watch,info,'spectator');}finally{await context.close();}
  await emit(page, 'gamePause', {paused:true});await shot(page,info,'pause');await emit(page, 'gamePause', {paused:false});await page.reload();await expect(page.locator('.da-transcript')).toContainText('Was fällt dir');await shot(page,info,'reconnect');
  if(info.project.name==='desktop')await eachScreen(page, async (size) => { await shot(page,info,`case-${size}`); });
  const vote=await page.evaluate(()=>send('accuse',{key:lastState.g.key,revision:lastState.g.revision,target:lastState.g.people.find(id=>id!==lastState.you.id)}));expect(vote.ok,vote.error).toBe(true);await shot(page,info,'accusation');
  await page.evaluate(()=>I18n.select('en'));await page.locator('[data-kit=help]').first().click();await expect(page.locator('#help-dlg')).toContainText('One agent');await page.locator('[data-help-more]').click();await expect(page.locator('.kg-rules')).toContainText('Scoring and clock');await shot(page,info,'english-rules');
});
