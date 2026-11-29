// Gemeinsamer Ablauf der Stichspiel-Serien Skat und Doppelkopf (QC-FULL-AUDIT-REFACTOR-01 / QC-04).
// Beide Spiele spielen eine Serie aus `settings.deals` Spielen, prüfen Spielerzüge gleich und beenden die Serie gleich.
// Spielregeln (Reizen, Vorbehalte, Ansagen, Wertung, erlaubte Karten, Bot-Entscheidung) bleiben in den Spielen selbst.
// Die Unterklasse liefert beginDeal(), reset(), gameView() sowie stage/dealKey/revision/dealNo/totals/order.
import { TurnRoom } from '../server/turn-room.js';

export class TrickSeriesRoom extends TurnRoom {
  setupRound() {
    this.reset();
    this.base = [...this.order];
    this.totals = Object.fromEntries(this.order.map((id) => [id, 0]));
    this.beginDeal();
  }
  onTurnStart() {}

  // ---------- Prüfungen ----------
  check(id, d, stage) {
    if (this.gamePaused) throw new Error('Das Spiel ist angehalten');
    if (this.phase !== 'playing' || !this.order.includes(id)) throw new Error('Du spielst nicht in dieser Partie');
    if (!d || d.key !== this.dealKey) throw new Error('Dieses Spiel ist nicht mehr aktuell');
    if (this.stage !== stage) throw new Error('Das geht gerade nicht');
    if (this.currentId !== id) throw new Error('Du bist nicht dran');
    if (d.revision !== this.revision) throw new Error('Dieser Spielstand ist nicht mehr aktuell');
  }
  bump(id, text) { this.revision++; if (text) this.act(id, text); const at = this.order.indexOf(this.currentId); if (at >= 0) this.turn = at; }

  // ---------- Serienende ----------
  afterDeal() {
    this.stage = 'deal-over'; this.revision++;
    if (this.dealNo >= this.settings.deals) {
      const best = Math.max(...Object.values(this.totals));
      this.stage = 'match-over';
      this.finishRound(this.order.filter((id) => this.totals[id] === best), 'Serie beendet – die meisten Punkte gewinnen', { ...this.totals });
    }
  }
  nextDeal(id) {
    this.requireHost(id);
    if (this.gamePaused) throw new Error('Das Spiel ist angehalten');
    if (this.phase !== 'playing' || this.stage !== 'deal-over') throw new Error('Dieses Spiel ist noch nicht beendet');
    this.beginDeal();
    this.act(id, 'Nächstes Spiel');
  }
  onDropOut(p) { this.order = this.order.filter((i) => i !== p.id); this.stage = 'match-over'; this.finishRound([], 'Serie wegen Aussteigen abgebrochen – keine Wertung'); }
  onAbort() { this.reset(); }

  // ---------- Bots ----------
  botDue() {
    if (this.phase !== 'playing') return null;
    const id = this.currentId;
    return id && this.players.get(id)?.bot ? id : null;
  }

  static restore(data, onChange) { return TurnRoom.restoreInto(new this(data.code, data.settings, onChange), data); }
}
