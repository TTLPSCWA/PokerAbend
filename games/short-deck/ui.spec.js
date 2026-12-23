import {emit,pokerBrowserCases} from '../omaha-hi-lo/browser-cases.js';
import {test,expect} from '../../test/ui/helpers.js';
import { takeShot } from '../../test/ui/screens.js';
import { hostRoom } from '../../test/ui/table.js';
pokerBrowserCases('short-deck',{ante:10});
test('Short Deck: ante plus blinds and normal straight-over-trips house setting are visible',async({page,app},info)=>{
  await hostRoom(page, app, 'short-deck', { sit: false });await emit(page,'settings',{mode:'ante-blinds',tripsBeatStraight:false,ante:10,smallBlind:5,bigBlind:10,turnTime:0});await emit(page,'sit');await emit(page,'addBot');await emit(page,'start');await emit(page,'gamePause',{paused:true});await expect(page.locator('.pw-heading')).toContainText('5/10');expect(await page.evaluate(()=>lastState.settings.tripsBeatStraight)).toBe(false);expect(await page.evaluate(()=>lastState.g.hand.every(c=>'6789TJQKA'.includes(c[0])))).toBe(true);await takeShot(page,info,'house',{keep:'CLASSIC_CAPTURE_EVIDENCE',dir:'public/games/short-deck/evidence',projectLast:true});
});
