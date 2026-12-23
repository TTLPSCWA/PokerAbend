import { test, expect, openRoomPeer } from '../../test/ui/helpers.js';
import { applyMove, positionValue } from './rules.js';
import { eachScreen, expectDockInView, takeShot } from '../../test/ui/screens.js';
import { pace } from '../../test/ui/room-state.js';
import { expectRoomAction as emit } from '../../test/ui/room-action.js';
import { hostRoom } from '../../test/ui/table.js';

const EVIDENCE = { keep: 'CLASSIC_CAPTURE_EVIDENCE', dir: 'public/games/backgammon/evidence' };
test.use({ createLimit: '100' });

const state = (page) => page.evaluate(() => lastState);
const firstMove = (page) => page.locator('[data-g=bgm-move]').first();

async function waitForRevision(page, previous, revision, action) {
  const { code, g: { roundKey } } = previous;
  const view = await page.waitForFunction(({ code, roundKey, revision }) => {
    const st = lastState;
    return st?.code === code && st.g?.roundKey === roundKey && st.g.revision === revision ? st : false;
  }, { code, roundKey, revision }, { timeout: 10_000 }).catch((error) => {
    throw new Error(`${action}: keine Serveransicht für ${code}/${roundKey} mit Revision ${revision}`, { cause: error });
  });
  try {
    return await view.jsonValue();
  } finally {
    await view.dispose();
  }
}

async function clickAndAdvance(page, button, before, action) {
  await expect(button, action).toBeEnabled();
  await button.click();
  return waitForRevision(page, before, before.g.revision + 1, action);
}

test('Backgammon: two real players, legal preview, undo, pause, reconnect, spectator and six viewports', async ({ page, browser, app }, info) => {
  test.setTimeout(240_000);
  await hostRoom(page, app, 'backgammon');
  const code = (await state(page)).code;
  const contexts = [];
  async function add(name, sit = true) {
    const { page: peer, context } = await openRoomPeer(browser, app, {
      code, name, mode: sit ? 'sit' : 'watch', contextOptions: info.project.use,
    });
    contexts.push(context);
    return peer;
  }

  try {
    const guest = await add('Ben', true);
    const spectator = await add('Robin', false);
    await emit(page, 'start');
    await expect(page.locator('.bgm-board')).toBeVisible();
    const opening = await state(page);
    const actor = opening.turnId === opening.you.id ? page : guest;
    let current = await waitForRevision(actor, opening, opening.g.revision, 'Eröffnung');
    const oldBoard = current.g.board;
    current = await clickAndAdvance(actor, firstMove(actor), current, 'Teilzug');
    current = await clickAndAdvance(actor, actor.locator('[data-g=bgm-undo]'), current, 'Teilzug zurücknehmen');
    expect(current.g.board).toEqual(oldBoard);
    const spectatorView = await waitForRevision(spectator, current, current.g.revision, 'Zuschauer nach Undo');
    expect(spectatorView.g.legal).toEqual([]);

    // Die Ansicht muss über die neue Verbindung eintreffen. lastState allein kann noch vom alten Socket stammen.
    const reconnectView = await actor.evaluate(({ code, roundKey, revision, player }) => new Promise((resolve, reject) => {
      const previousSocket = socket.id;
      const timeout = setTimeout(() => {
        socket.off('state', receive);
        reject(new Error('Keine bestätigte Backgammon-Ansicht nach Reconnect'));
      }, 10_000);
      function receive(st) {
        if (!socket.id || socket.id === previousSocket || st.code !== code || st.you?.id !== player ||
            st.g?.roundKey !== roundKey || st.g.revision !== revision) return;
        clearTimeout(timeout);
        socket.off('state', receive);
        resolve(st);
      }
      socket.on('state', receive);
      socket.disconnect();
      socket.connect();
    }), { code, roundKey: current.g.roundKey, revision: current.g.revision, player: current.you.id });
    await expect(firstMove(actor)).toBeEnabled();
    expect(reconnectView.g.board).toEqual(oldBoard);

    await emit(page, 'gamePause', { paused: true });
    await expect.poll(async () => (await state(actor))?.gamePaused).toBe(true);
    await expect(firstMove(actor)).toBeDisabled();
    await actor.reload();
    await expect(actor.locator('#game-pause-banner')).toBeVisible();
    const restored = await waitForRevision(actor, current, current.g.revision, 'Wiederherstellung im pausierten Spiel');
    expect(restored.you.id).toBe(current.you.id);
    expect(restored.gamePaused).toBe(true);
    expect(restored.g.board).toEqual(oldBoard);
    await emit(page, 'gamePause', { paused: false });
    await expect.poll(async () => (await state(actor))?.gamePaused).toBe(false);
    await expect(firstMove(actor)).toBeEnabled();
    await takeShot(actor,info,'playing',{...EVIDENCE,projectLast:true});
    if (info.project.name === 'desktop') {
      await eachScreen(actor, async (size, { width, height }) => {
        await expect(actor.locator('.bgm-heading')).toBeVisible({ visible: height > 550 }); // im niedrigen Querformat macht die Überschrift Platz für das Brett
        await expectDockInView(actor);
        await takeShot(actor,info,size,{...EVIDENCE,project:false});
      });
    }

    current = await waitForRevision(actor, current, current.g.revision, 'Fortsetzen der Eröffnung');
    while (current.g.legal.length > 0) {
      current = await clickAndAdvance(actor, firstMove(actor), current, 'Legal angezeigten Teilzug spielen');
    }
    await expect(firstMove(actor)).toHaveCount(0);
    current = await clickAndAdvance(actor, actor.locator('[data-g=bgm-confirm]'), current, 'Zug bestätigen');
    expect(current.g.stage).toBe('roll');

    const ids = await Promise.all([page, guest].map((peer) => peer.evaluate(() => lastState.you.id)));
    const peers = new Map([[ids[0], page], [ids[1], guest]]);
    let steps = 0;
    let cubeShot = false;
    while (current.phase === 'playing' && steps++ < 2500) {
      const turnPage = current.g.stage === 'between' ? page : peers.get(current.turnId);
      expect(turnPage, 'Aktiver Spieler gehört zu diesem Match').toBeDefined();
      current = await waitForRevision(turnPage, current, current.g.revision, 'Serveransicht des aktiven Spielers');
      const g = current.g;
      let event;
      const data = { revision: g.revision, roundKey: g.roundKey };
      if (g.stage === 'between') {
        event = 'nextGame';
      } else if (g.pending) {
        event = 'cubeAnswer';
        data.accept = true;
        if (!cubeShot) {
          await takeShot(turnPage,info,'double',{...EVIDENCE,projectLast:true});
          cubeShot = true;
        }
      } else if (g.stage === 'roll') {
        event = g.canDouble ? 'double' : 'roll';
      } else if (!g.legal.length) {
        event = 'confirm';
      } else {
        event = 'move';
        const color = g.colors.indexOf(current.turnId);
        const best = [...g.legal].sort((a, b) => positionValue(applyMove(g.board, color, b), color) -
          positionValue(applyMove(g.board, color, a), color))[0];
        Object.assign(data, best);
      }
      await pace(turnPage);
      await emit(turnPage, event, data);
      current = await waitForRevision(turnPage, current, g.revision + 1, event);
    }
    expect(current.phase).toBe('over');
    const finalView = await waitForRevision(spectator, current, current.g.revision, 'Matchende beim Zuschauer');
    expect(finalView.phase).toBe('over');
    await expect(spectator.locator('.kg-over')).toBeVisible();
    await takeShot(page,info,'match-end',{...EVIDENCE,projectLast:true});
  } finally {
    for (const context of contexts) await context.close();
  }
});
