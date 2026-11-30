import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {evidenceSource} from './evidence-sources.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url)),json=p=>JSON.parse(read(p)),hash=data=>createHash('sha256').update(data).digest('hex');
test('V2-13/V2-14 proof: only these two task records changed, actual feature commit and passing evidence',()=>{const p=json('docs/roadmap/plan.json'),e=json('docs/roadmap/V2-13_V2-14_EVIDENCE.json');assert.equal(hash(JSON.stringify(p.tasks.filter(t=>!e.packages.includes(t.id)))),e.unchanged_other_tasks_sha256);assert.deepEqual(e.packages,['V2-13','V2-14']);assert.match(e.implementation_commit,/^[a-f0-9]{40}$/);for(const id of e.packages){const t=p.tasks.find(t=>t.id===id);assert.equal(t.status,'done');assert.equal(t.implementation_commit,e.implementation_commit);assert.ok(t.test_results.every(t=>t.result&&!t.failed));}});
test('V2-13/V2-14 proof: original desktop, mobile and WebKit images and exact LF source hashes',()=>{const e=json('docs/roadmap/V2-13_V2-14_EVIDENCE.json');assert.equal(e.screenshots.length,15);for(const s of e.screenshots)assert.equal(hash(read(s.path)),s.sha256,s.path);for(const prefix of ['desktop','mobil','webkit'])for(const state of ['secret-locked','secret-unlocked','lobby-presence','private-presence','away-presence'])assert.ok(e.screenshots.some(s=>s.path.endsWith(`${prefix}-${state}.png`)));for(const s of e.source_audit)evidenceSource(s);});
