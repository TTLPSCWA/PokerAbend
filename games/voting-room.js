// Partyspiele, in denen erst alle schreiben und danach über jede Antwort einzeln abgestimmt wird (Schlagfertig, Wer hat das gesagt?).
import { PartyRoom } from './party-room.js';

/** Unterklassen liefern wrote(id), mayVote(id, schritt) und votesOf(schritt); die Schritte öffnet closeStage('write') mit openVoting(). */
export class VotingRoom extends PartyRoom {
  resetVoting() { this.steps = []; this.hasVotes = null; this.results = []; this.gains = {}; }
  openVoting(steps) { this.steps = steps; this.hasVotes = steps.length > 0; }
  // Hat niemand etwas geschrieben, entfällt die Abstimmung.
  get flow() { return this.hasVotes === false ? ['write', 'reveal'] : ['write', 'vote', 'reveal']; }
  step() { return this.steps[this.sub]; }
  moreSteps(stage) { return stage === 'vote' && this.sub + 1 < this.steps.length; }
  /** Zuschauer stimmen nur mit, wenn der Host es erlaubt. */
  spectatorVotes(id) { const p = this.players.get(id); return !!this.settings.spectators && !!p && !p.kicked; }

  waiting(stage) {
    if (stage === 'write') return this.order.filter((id) => !this.wrote(id));
    const step = stage === 'vote' && this.step();
    return step ? this.order.filter((id) => this.mayVote(id, step) && this.votesOf(step)[id] === undefined) : [];
  }
  isReady(id) {
    if (!this.order.includes(id)) return false;
    if (this.stage === 'write') return this.wrote(id);
    const step = this.stage === 'vote' && this.step();
    return !!step && this.votesOf(step)[id] !== undefined; // Autoren gelten nicht als „fertig“: so verrät die Anzeige nicht, wer geschrieben hat
  }
  fallback(id) { this.botStep(id, Math.random); }
}
