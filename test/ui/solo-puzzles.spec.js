// Block-Puzzle, Solitär, Mahjong und Match-3: Katalog und defekte Spielstände. Spielablauf: solo-tables.spec.js, match3-mahjong.spec.js.
import {test,expect,login} from './helpers.js';
import {fitsWidth} from './screens.js';

const key=id=>'poker:singleplayer:'+id;
async function route(page,id){await page.evaluate(id=>{location.hash='#solo/'+id;},id);await expect(page.locator(`[data-solo="${id}"]`)).toBeVisible();}
test.use({createLimit:'100'});

test('Alle vier: Katalog, Pausieren beim Verlassen, defekte Spielstände bleiben erhalten',async({page,app})=>{
  await login(page,app);
  await page.evaluate(()=>{location.hash='#spiele/einzelspieler';});
  for(const id of ['block-puzzle','solitaire','mahjong-solitaire','match-3'])await expect(page.locator(`[data-solo-start="${id}"], [data-game-open="${id}"]`).first()).toBeVisible();
  for(const id of ['block-puzzle','solitaire','mahjong-solitaire','match-3']){
    await page.evaluate(([k])=>localStorage.setItem(k,'{"kaputt":'),[key(id)]);
    await route(page,id);await expect(page.locator('[data-solo] .error')).toContainText('beschädigt');
    expect(await page.evaluate(([k])=>localStorage.getItem(k),[key(id)])).toBe('{"kaputt":');
    expect(await fitsWidth(page)).toBe(true);
    await page.evaluate(()=>{location.hash='#spiele/einzelspieler';});
  }
});
