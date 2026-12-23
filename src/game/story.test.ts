import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAPTER_META,
  buildCh5ClipCatalog,
  computeCommunityMeter,
  computeConsentIntegrity,
  createInitialGameState,
  resolveCh1Ending,
  resolveCh2Ending,
  resolveCh3Ending,
  resolveCh4Ending,
  resolveCh5Ending,
} from './state';
import { ALL_CHAPTER_NODES, getNodeById } from './data/index';
import { cleanSpeechText, resolveVoiceProfile } from '../engine/voiceOver';
import {
  advanceLine,
  applyConsentRoundDecision,
  chooseOption,
  confirmAllocation,
  jumpToChapter,
  toggleAllocationTask,
  updateEditingSelection,
} from './storyRunner';
import type { ChapterNumber } from './types';

test('every goto, next, fallbackGoto, and nextByCondition target exists across all 5 chapters', () => {
  const missing: string[] = [];
  for (const [ch, nodes] of Object.entries(ALL_CHAPTER_NODES)) {
    for (const node of nodes) {
      if (node.next && !getNodeById(node.next)) {
        missing.push(`Ch${ch} ${node.id}.next -> ${node.next}`);
      }
      if (node.fallbackGoto && !getNodeById(node.fallbackGoto)) {
        missing.push(`Ch${ch} ${node.id}.fallbackGoto -> ${node.fallbackGoto}`);
      }
      if (node.allocationDoneGoto && !getNodeById(node.allocationDoneGoto)) {
        missing.push(`Ch${ch} ${node.id}.allocationDoneGoto -> ${node.allocationDoneGoto}`);
      }
      if (node.nextByCondition) {
        for (const branch of node.nextByCondition) {
          if (!getNodeById(branch.goto)) {
            missing.push(`Ch${ch} ${node.id}.nextByCondition -> ${branch.goto}`);
          }
        }
      }
      if (node.choices) {
        for (const choice of node.choices) {
          if (!getNodeById(choice.goto)) {
            missing.push(`Ch${ch} ${node.id}.choice(${choice.id}) -> ${choice.goto}`);
          }
        }
      }
    }
  }
  assert.deepEqual(missing, []);
});

test('every chapter 1-5 is reachable from chapter select', () => {
  const state = createInitialGameState();
  for (const ch of [1, 2, 3, 4, 5] as ChapterNumber[]) {
    const startId = CHAPTER_META[ch].startNode;
    assert.ok(getNodeById(startId), `Chapter ${ch} start node ${startId} should exist`);
    const jumped = jumpToChapter(state, ch);
    assert.equal(jumped.state.chapter, ch);
    assert.ok(getNodeById(jumped.state.nodeId));
  }
});

test('all chapter endings are reachable by variable thresholds', () => {
  // Ch1
  assert.equal(resolveCh1Ending(6).id, 'open_door');
  assert.equal(resolveCh1Ending(4).id, 'cautious_welcome');
  assert.equal(resolveCh1Ending(1).id, 'closed_door');
  assert.equal(resolveCh1Ending(-1).id, 'fracture');

  // Ch2
  assert.equal(resolveCh2Ending(6, 6).id, 'shared_light');
  assert.equal(resolveCh2Ending(4, 2).id, 'quiet_respect');
  assert.equal(resolveCh2Ending(1, 1).id, 'silent_distance');
  assert.equal(resolveCh2Ending(-1, 0).id, 'broken_trust');

  // Ch3
  assert.equal(resolveCh3Ending(6, 5).id, 'lamp_lit');
  assert.equal(resolveCh3Ending(4, 2).id, 'small_flame');
  assert.equal(resolveCh3Ending(1, 2).id, 'quiet_shelf');
  assert.equal(resolveCh3Ending(-1, 0).id, 'empty_door');

  // Ch4
  assert.equal(resolveCh4Ending(6, 5, false, false).id, 'ch4_open_door');
  assert.equal(resolveCh4Ending(3, 2, false, false).id, 'postponed_date');
  assert.equal(resolveCh4Ending(3, -1, true, false).id, 'protected_at_cost');
  assert.equal(resolveCh4Ending(1, 0, false, true).id, 'unresolved');

  // Ch5
  const base = createInitialGameState();
  const alokitoState = {
    ...base,
    vars: { ...base.vars, T: 6, S: 4, TN: 3, R: 2, E: 2 },
    selectedClipIds: ['k1_a', 'k3_a', 'k4_g', 'k5_a'],
  };
  assert.equal(resolveCh5Ending(alokitoState).id, 'alokito');

  const loudState = {
    ...base,
    vars: { ...base.vars, E: 12 },
    selectedClipIds: ['k1_g'],
  };
  assert.equal(resolveCh5Ending(loudState).id, 'loud_film');

  const mirrorState = {
    ...base,
    vars: { ...base.vars, T: 4, S: 2, TN: 0, R: 0, E: 2 },
    selectedClipIds: ['k1_a', 'k3_a'],
  };
  assert.equal(resolveCh5Ending(mirrorState).id, 'honest_mirror');

  const silentState = {
    ...base,
    vars: { ...base.vars, T: 0, S: 0, TN: 0, R: 0, E: 0 },
    selectedClipIds: [],
  };
  assert.equal(resolveCh5Ending(silentState).id, 'silent_reel');
});

test('consent integrity ignores red clips and unblurred required-blur clips', () => {
  const base = createInitialGameState();
  base.flags.ELDER_CONSENT = true;
  const catalog = buildCh5ClipCatalog(base);
  // k1_a (green, no blur), k1_b (amber, requiresBlur=true, blurred=false)
  assert.equal(computeConsentIntegrity(catalog, ['k1_a', 'k1_b']), 1);

  const blurredCatalog = catalog.map((c) =>
    c.id === 'k1_b' ? { ...c, blurred: true } : c
  );
  assert.equal(computeConsentIntegrity(blurredCatalog, ['k1_a', 'k1_b']), 2);

  // Declined clip removed from CI
  assert.equal(computeConsentIntegrity(blurredCatalog, ['k1_a', 'k1_b'], ['k1_b']), 1);
});

test('community meter computes Trust, Awareness, and Youth Engagement accurately', () => {
  const state = createInitialGameState();
  state.vars.T = 4;
  state.vars.S = 3;
  state.vars.TN = 2;
  state.vars.R = 1;
  state.vars.A = 5;
  state.vars.L = 4;
  state.vars.G = 3;
  state.flags.RAFIQ_RESOLVED = true;
  state.flags.SOHEL_CONFESSED = true;

  const meter = computeCommunityMeter(state);
  assert.equal(meter.trust, 10);
  assert.equal(meter.awareness, 9);
  assert.equal(meter.youthEngagement, 7);
});

test('token allocation in Ch3 spends exactly 2 of 3 tokens and advances', () => {
  const start = jumpToChapter(createInitialGameState(), 3).state;
  const allocNode = getNodeById('ch3_2_allocate')!;
  let s = { ...start, nodeId: allocNode.id };
  s = toggleAllocationTask(s, allocNode, 'task_shelves');
  s = toggleAllocationTask(s, allocNode, 'task_books');
  s = toggleAllocationTask(s, allocNode, 'task_circle'); // replaces oldest so max 2
  assert.equal(s.allocatedTaskIds[allocNode.id].length, 2);

  const done = confirmAllocation(s, allocNode);
  assert.equal(done.state.nodeId, 'ch3_3_tania');
  assert.ok(done.state.vars.L >= 5);
});

test('ch1 opening choice updates Trust, flags, and consent round removes declined clips', () => {
  const s0 = createInitialGameState();
  const s1 = advanceLine(s0).state;
  assert.equal(s1.nodeId, 'ch1_1_mahfuz');
  const node = getNodeById('ch1_1_mahfuz')!;
  const optA = node.choices!.find((c) => c.id === 'ch1_1_a')!;
  const r = chooseOption(s1, optA);
  assert.equal(r.state.vars.T, 2);
  assert.equal(r.state.flags.MAHFUZ_OPEN, true);
  assert.equal(r.state.cameraOn, false);

  const edited = updateEditingSelection(
    r.state,
    ['k1_a', 'k3_a'],
    buildCh5ClipCatalog(r.state),
    'honest'
  );
  assert.equal(edited.vars.CI, 2);
  const afterDecline = applyConsentRoundDecision(edited, 'k3_a', false);
  assert.deepEqual(afterDecline.selectedClipIds, ['k1_a']);
});

test('voice-over strips stage directions and matches character profiles', () => {
  assert.equal(
    cleanSpeechText('(হালকা হেসে) [ক্যামেরা বন্ধ] তুমি কেমন আছো?'),
    'তুমি কেমন আছো?'
  );
  assert.equal(cleanSpeechText('[archival clip - to be sourced and cleared]'), '');
  const elder = resolveVoiceProfile('abdul_karim', 'আব্দুল করিম');
  const tania = resolveVoiceProfile(undefined, 'তানিয়া');
  assert.ok(elder.pitch < tania.pitch);
  assert.ok(elder.rate < tania.rate);
});
