import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { test, expect, openTable, configure, emit, drawn } from './card-ux-helpers.js';

const games = [
  { id: 'stapelrennen', worlds: ['SB-01', 'SB-09', 'SB-02'], focus: '.st-shared',
    elements: '.st-build, .st-need, .st-build progress, .st-goal-stock, .kg-hand .kc-st, .kg-hand .v',
    hand: [1, 2, 8, 0, 12] },
  { id: 'zehnetappen', worlds: ['P-03', 'P-10', 'P-07'], focus: '.ze-phase',
    elements: '.ze-phase, .ze-progress i, .ze-slot, .ze-slot-head, .kc-back, .kg-hand .kc-ze, .kg-hand .v',
    hand: ['r7', 'g7', 'b7', 'r3', 'g4', 'b5', 'y6', 'j0', 'r8', 'b12', 's0'], phase: 3 },
];

function sourceStyles(file, revision) {
  const read = name => revision ? execFileSync('git', ['show', revision + ':public' + name], { encoding: 'utf8' }) :
    readFileSync('public' + name, 'utf8');
  function flatten(name) {
    return read(name).replace(/^@import url\(['"]([^'"]+)['"]\);/gm, (_, child) => flatten(child));
  }
  return flatten(file);
}

async function applyStyles(page, name, content) {
  await page.evaluate(({ name, content }) => {
    let css = document.getElementById('qc-deck-style');
    if (!css) {
      const original = document.querySelector('link[href="' + name + '"]');
      if (!original?.sheet) throw Error('Game stylesheet missing');
      original.disabled = true;
      css = document.createElement('style');
      css.id = 'qc-deck-style';
      original.after(css);
    }
    css.textContent = content;
  }, { name, content });
}

for (const game of games) {
  test(game.id + ' world groups keep the stage, progress and card layout', async ({ page, browser, app }, info) => {
    test.setTimeout(150_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const room = await openTable(page, browser, app, info, game.id, 'classic', info.project.name === 'mobil' ? 2 : 3);
    const reference = process.env.QC_CARD_WORLD_BASELINE;
    const cssPath = '/games/' + game.id + '/' + game.id + '.css';
    const styles = reference ? [['before', sourceStyles(cssPath, reference)], ['after', sourceStyles(cssPath)]] : [];
    try {
      await configure(page, app, room.code, { hand: game.hand, phase: game.phase });
      const stage = page.locator(game.focus).first();
      const views = info.project.name === 'mobil' ? [[390, 844], [844, 390]] : [[1440, 900], [768, 1024], [2560, 1080]];
      for (const [width, height] of views) {
        await page.setViewportSize({ width, height });
        await page.evaluate(night => { document.documentElement.dataset.theme = night ? 'night' : 'classic'; }, height > width);
        for (const world of game.worlds) {
          await emit(page, 'setCardWorld', { world });
          await expect(page.locator('body')).toHaveAttribute('data-card-world', world);
          await drawn(page);
          await expect(stage).toBeVisible();
          await expect(page.locator('.kg-hand .kc').first()).toBeVisible();
          await expect(stage).toHaveCSS('color', /rgb/);
          if (!styles.length) continue;
          mkdirSync(info.outputPath(), { recursive: true });
          const snapshots = [];
          for (const [mode, content] of styles) {
            await applyStyles(page, cssPath, content);
            await drawn(page);
            snapshots.push(await page.locator(game.elements).evaluateAll(elements => elements.map(el => {
              const css = getComputedStyle(el);
              const properties = ['display', 'position', 'color', 'background', 'border', 'box-shadow',
                'font-size', 'border-radius', 'padding', 'gap', 'width', 'height', 'min-width', 'bottom'];
              return { box: [el.offsetWidth, el.offsetHeight, el.offsetLeft, el.offsetTop],
                styles: properties.map(property => css.getPropertyValue(property)),
                before: getComputedStyle(el, '::before').content, after: getComputedStyle(el, '::after').content };
            })));
            const prefix = world + '-' + width + 'x' + height + '-' + mode;
            await stage.screenshot({ path: info.outputPath(prefix + '-stage.png'), animations: 'disabled' });
            await page.locator('.kg-hand').first().screenshot({ path: info.outputPath(prefix + '-hand.png'), animations: 'disabled' });
          }
          expect(snapshots[0].length).toBeGreaterThan(5);
          expect(snapshots[1], world + ' ' + width + 'x' + height).toEqual(snapshots[0]);
        }
      }
    } finally { await room.close(); }
  });
}
