import { test, expect, openRoomPeer } from '../../test/ui/helpers.js';
import { eachScreen, takeShot } from '../../test/ui/screens.js';
import { mark, nextTick, roomState } from '../../test/ui/room-state.js';
import { expectRoomAction as ok } from '../../test/ui/room-action.js';
import { hostRoom } from '../../test/ui/table.js';
const shot = (page, info, name) => takeShot(page, info, name, { keep: 'BACKLOG05_CAPTURE', dir: 'docs/design/screenshots/exploding-deck' });
test('Exploding-Deck: workshop with real worker bots, private rack, reaction/action controls, spectator, pause, reconnect, mobile and English',async({page,app,browser},info)=>{
  test.setTimeout(120000);await hostRoom(page, app, 'exploding-deck', { sit: false });await expect(page.locator('.eb-lobby')).toBeVisible();await shot(page,info,'lobby');
  for(const difficulty of ['easy','hard'])await ok(page, 'addBot', {difficulty});await ok(page, 'sit');await ok(page, 'start');await expect(page.locator('.eb-hand .eb-card')).toHaveCount(7);const initialDeckCount=await page.evaluate(()=>lastState.g.deckCount);await shot(page,info,'hand');
  const code=await page.evaluate(()=>lastState.code),{ page: watcher, context } = await openRoomPeer(browser, app, { code, name: 'Watcher', mode: 'watch' });try {await expect(watcher.locator('.eb-bench')).toBeVisible();expect(await watcher.evaluate(()=>lastState.g.hand)).toBe(null);expect(await watcher.evaluate(()=>lastState.g.future)).toBe(null);await shot(watcher,info,'spectator');}finally{await context.close();}
  // Drive only the human's real allowed actions; bots act through the server worker.
  for(let i=0;i<160;i++){
    await mark(page);const {phase,g,me}=await roomState(page);if(phase!=='playing'||g.deckCount<initialDeckCount)break;
    let action=null;
    if(g.pending&&!g.pending.passed)action=['passReaction',{key:g.key,actionId:g.pending.id,chain:g.pending.nopeCount}];
    else if(g.canInsert)action=['insertBomb',{key:g.key,revision:g.revision,index:g.deckCount}];
    else if(g.canGive)action=['giveCard',{key:g.key,revision:g.revision,card:g.hand[0].id}];
    else if(g.actor===me&&g.stage==='turn')action=['drawCard',{key:g.key,revision:g.revision}];
    if(action)await ok(page,...action);
    await nextTick(page);
  }
  await expect.poll(()=>page.evaluate(()=>lastState.g.deckCount)).toBeLessThan(initialDeckCount);await shot(page,info,'in-play');
  expect((await roomState(page)).phase).toBe('playing');await ok(page, 'gamePause', {paused:true});await shot(page,info,'paused');await ok(page, 'gamePause', {paused:false});
  await page.reload();await expect(page.locator('.eb-bench, .kg-over').first()).toBeVisible();await shot(page,info,'reconnect');
  if(info.project.name==='desktop')await eachScreen(page, async (size) => { await shot(page,info,`workshop-${size}`); });
  await page.evaluate(()=>I18n.select('en'));await page.locator('[data-kit=help]').first().click();await expect(page.locator('#help-dlg')).toContainText('Play actions, then draw');await page.locator('[data-help-more]').click();await expect(page.locator('.kg-rules')).toContainText('Workshop rules');await shot(page,info,'english-rules');
});
