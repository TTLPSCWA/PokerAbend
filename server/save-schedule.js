// Wann der Spielstand geschrieben wird: kurz nach einer Änderung (mehrere werden gebündelt), nach einem Fehler erneut, auf Wunsch sofort.
// Was geschrieben wird, bestimmt der Aufrufer mit write().
export function createSaveSchedule({ write, onFailure = () => {}, delayMs = 300, retryMs = 2000 }) {
  let timer = null, failing = false, closed = false;
  const plan = (ms) => { clearTimeout(timer); timer = setTimeout(tick, ms); return timer; };
  function tick() {
    try { now(); }
    catch { /* now() hat die Störung gemeldet und den nächsten Versuch geplant */ }
  }
  /** Sofort schreiben. Ein Fehler geht an den Aufrufer; onFailure erfährt nur den ersten einer Störung. */
  function now() {
    clearTimeout(timer);
    timer = null;
    try { write(); failing = false; }
    catch (error) {
      if (!failing) onFailure(error);
      failing = true;
      if (!closed) plan(retryMs).unref();
      throw error;
    }
  }
  return {
    now,
    /** Änderung vormerken. Steht nach einem Fehler schon ein neuer Versuch an, bleibt es bei dessen Zeitpunkt. */
    soon() { if (!failing || !timer) plan(delayMs); },
    /** Vor dem Beenden: nach einem Fehler keinen weiteren Versuch mehr planen */
    close() { closed = true; },
  };
}
