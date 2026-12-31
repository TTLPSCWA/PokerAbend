import {Room} from './room.js';
import {turnGame} from '../../server/turn-game.js';
import {expeditionEvents} from '../expedition-room.js';
export const CONTENT={
  "id": "puzzle-panik",
  "name": "Puzzle-Panik",
  "en": "Puzzle Panic",
  "kind": "puzzle",
  "bauart": "B",
  "bg": "#21364e",
  "accent": "#e3c48a",
  "tag": "Mosaik",
  "description": "Dasselbe Schiebepuzzle für alle: verschiebe die Teile und sei zuerst fertig.",
  "enDescription": "The same sliding puzzle for everyone: shift the tiles and finish first.",
  "hint": [
    "Tippe ein Teil neben der Lücke oder verschiebe die Lücke mit Pfeiltasten/WASD.",
    "Tap a tile beside the blank or move the blank with arrows/WASD."
  ],
  "rules": [
    [
      "Alle bekommen dasselbe zufällige, lösbare Schiebepuzzle. Standard: 3 × 3, optional 4 × 4.",
      "Everyone gets the same random, solvable sliding puzzle. Default: 3 × 3; optional: 4 × 4."
    ],
    [
      "Nur ein waagerecht oder senkrecht an die Lücke grenzendes Teil lässt sich verschieben. Ziel: Zahlen aufsteigend, Lücke unten rechts.",
      "Only a tile horizontally or vertically beside the blank can move. Goal: ascending numbers, blank at bottom right."
    ],
    [
      "Wer zuerst fertig ist, gewinnt sofort. Nicht Fertige bekommen 100 Punkte je richtig platziertem Zahlenteil; gelöst gibt 10.000 Zusatzpunkte.",
      "The first solver wins immediately. Unfinished players get 100 points per correctly placed numbered tile; solving adds 10,000 points."
    ],
    [
      "Löst bis zum Zeitende niemand, entscheidet dieser Fortschritt. Gleiche Punkte teilen den Sieg; null Punkte ergeben ein Remis.",
      "If nobody solves before time expires, this progress decides. Equal points share victory; zero points is a draw."
    ],
    [
      "Server prüft jeden Zug und die Uhr. Pause und Neuladen bewahren dein eigenes Brett. Zuschauer sehen keine fremden Bretter.",
      "The server checks every move and the clock. Pause and reload preserve your own board. Spectators cannot see other boards."
    ]
  ]
};
const {id,name,description,bauart}=CONTENT;
export default turnGame(Room,{id,name,description,bauart,category:'party',minPlayers:2,maxPlayers:8,players:'2–8 Spieler',duration:5,art:'<svg class="game-art" viewBox="0 0 240 150" aria-hidden="true">'+CONTENT.art+'</svg>',rules:CONTENT.rules.map(r=>r[0]),createFields:[],events:expeditionEvents});
