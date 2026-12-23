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

test('declined clips stay strictly locked in catalog and cannot be re-selected', () => {
  const s0 = createInitialGameState();
  const edited = updateEditingSelection(
    s0,
    ['k1_a', 'k3_a'],
    buildCh5ClipCatalog(s0),
    'honest'
  );
  const afterDecline = applyConsentRoundDecision(edited, 'k3_a', false);
  const catalog = buildCh5ClipCatalog(afterDecline);
  const declinedClip = catalog.find((c) => c.id === 'k3_a')!;
  assert.equal(declinedClip.consentState, 'red');
  assert.ok(declinedClip.lockedReason);

  const reEdited = updateEditingSelection(
    afterDecline,
    ['k1_a', 'k3_a'],
    catalog,
    'honest'
  );
  assert.deepEqual(reEdited.selectedClipIds, ['k1_a']);
  assert.equal(reEdited.vars.CI, 1);
});

test('ch1 full path reaches PROMISE_SCREEN epilogue after open_door ending', () => {
  let s = createInitialGameState();
  s = advanceLine(s).state; // ch1_1_mahfuz
  s = chooseOption(s, getNodeById('ch1_1_mahfuz')!.choices![0]).state; // ch1_1_after_a (T=2, cameraOff)
  s = advanceLine(s).state; // ch1_1_promise
  s = chooseOption(s, getNodeById('ch1_1_promise')!.choices![0]).state; // PROMISE_SCREEN=true, T=3
  assert.equal(s.flags.PROMISE_SCREEN, true);
  assert.equal(s.vars.T, 3);

  // Reach ending with T=6
  s = { ...s, vars: { ...s.vars, T: 6 }, nodeId: 'ch1_5_route' };
  s = advanceLine(s).state;
  assert.equal(s.nodeId, 'ch1_5_end_open');

  // Ending chains cleanly to ch1_5_promise_check when PROMISE_SCREEN is true
  s = advanceLine(s).state;
  assert.equal(s.nodeId, 'ch1_5_promise_check');
  assert.equal(getNodeById(s.nodeId)?.nextChapter, 2);

  // Advancing from promise epilogue transitions cleanly to Chapter 2
  const toCh2 = advanceLine(s);
  assert.equal(toCh2.state.chapter, 2);
});

test('ch2 continuity, privacy choices, and all endings transition cleanly to ch3', () => {
  // 1. Open door Ch1 ending grants +1 Sohel Trust bonus at Ch2 start
  let s = createInitialGameState();
  s.chapterEndings[1] = { endingId: 'open_door', title: 'খোলা দরজা' };
  s.flags.SEED_BETTING = true;
  s = jumpToChapter(s, 2).state;
  assert.equal(s.nodeId, 'ch2_1_start');
  s = advanceLine(s).state;
  assert.equal(s.nodeId, 'ch2_1_open_bonus');
  assert.equal(s.vars.S, 1);

  // 2. Join volunteers & gently approach Rafiq
  s = advanceLine(s).state; // ch2_1_shirin
  s = chooseOption(s, getNodeById('ch2_1_shirin')!.choices![0]).state; // join
  s = advanceLine(s).state; // ch2_2_bazaar
  s = advanceLine(s).state; // ch2_2_jalil
  s = chooseOption(s, getNodeById('ch2_2_jalil')!.choices![1]).state; // gentle Jalil
  assert.equal(s.flags.JALIL_TALKED, true);
  s = advanceLine(s).state; // ch2_2_rafiq_check (SEED_BETTING is true!)
  assert.equal(s.nodeId, 'ch2_2_rafiq_check');
  s = chooseOption(s, getNodeById('ch2_2_rafiq_check')!.choices![0]).state; // approach Rafiq
  assert.equal(s.flags.RAFIQ_APPROACHED, true);

  // 3. Tea stall confession & privacy
  s = advanceLine(s).state; // ch2_3_tea_stall
  s = chooseOption(s, getNodeById('ch2_3_tea_stall')!.choices![2]).state; // consent -> SOHEL_PRIVACY
  assert.equal(s.flags.SOHEL_PRIVACY, true);
  s = advanceLine(s).state; // ch2_3_confess_1
  s = advanceLine(s).state; // ch2_3_partial_open (S=2 < 3)
  s = chooseOption(s, getNodeById('ch2_3_partial_open')!.choices![0]).state; // S+2 -> ch2_3_confess_2
  assert.equal(s.flags.SOHEL_CONFESSED, true);
  s = chooseOption(s, getNodeById('ch2_3_confess_2')!.choices![0]).state; // support S+2
  s = advanceLine(s).state; // ch2_4_school
  s = advanceLine(s).state; // ch2_4_boy
  s = advanceLine(s).state; // ch2_4_camera_choice

  // 4. School privacy: film all flags amber clip requiring blur
  s = chooseOption(s, getNodeById('ch2_4_camera_choice')!.choices![1]).state;
  assert.equal(s.clips.find((c) => c.id === 'k2_a')?.requiresBlur, true);
  assert.equal(s.nodeId, 'ch2_4_rafiq_check');
  assert.equal(s.flags.RAFIQ_RESOLVED, true);

  // 5. Sohel mother voice-only consent keeps privacy and adds amber k2_g
  s = advanceLine(s).state; // ch2_5_check
  s = advanceLine(s).state; // ch2_5_dilemma
  s = chooseOption(s, getNodeById('ch2_5_dilemma')!.choices![1]).state; // voice only
  assert.equal(s.flags.MOTHER_MET, true);
  assert.equal(s.flags.SOHEL_PRIVACY, true);
  assert.equal(s.clips.find((c) => c.id === 'k2_g')?.consentState, 'amber');

  // 6. Because we filmed minors (T -1), final T=5 < 6 routes accurately to quiet_respect (and transitions to Ch3)
  s = advanceLine(s).state; // ch2_6_route
  s = advanceLine(s).state; // ending node
  assert.equal(s.nodeId, 'ch2_6_end_respect');
  assert.equal(getNodeById(s.nodeId)?.nextChapter, 3);
});

test('ch3 conditional Rafiq/Sohel repair, 2-of-3 tasks, TANIA_PRIVACY, all 4 endings, and Ch4/Ch5 continuity', () => {
  // 1. Entering Ch3 with RAFIQ_RESOLVED and S=2 triggers Rafiq welcome AND Sohel trust-repair beat
  let s = createInitialGameState();
  s.flags.RAFIQ_RESOLVED = true;
  s.vars.S = 2;
  s = jumpToChapter(s, 3).state;
  assert.equal(s.nodeId, 'ch3_1_start');
  s = advanceLine(s).state; // ch3_1_minhaj
  s = advanceLine(s).state; // ch3_1_rafiq_check
  assert.equal(s.nodeId, 'ch3_1_rafiq_check');
  s = advanceLine(s).state; // ch3_1_sohel_repair_check (S=2 <= 2)
  assert.equal(s.nodeId, 'ch3_1_sohel_repair_check');

  // Apologize repairs S (+3 -> 5) and opens 3.2 token allocation
  s = chooseOption(s, getNodeById('ch3_1_sohel_repair_check')!.choices![0]).state;
  assert.equal(s.vars.S, 5);
  assert.equal(s.nodeId, 'ch3_2_allocate');

  // 2. Spend 2 tokens (task_shelves + task_books) -> L=6
  const allocNode = getNodeById('ch3_2_allocate')!;
  s = toggleAllocationTask(s, allocNode, 'task_shelves');
  s = toggleAllocationTask(s, allocNode, 'task_books');
  s = confirmAllocation(s, allocNode).state;
  assert.equal(s.nodeId, 'ch3_3_tania');
  assert.equal(s.vars.L, 6);

  // 3. Hand science book -> TN +3, advance to 3.4 night lantern
  s = chooseOption(s, getNodeById('ch3_3_tania')!.choices![2]).state;
  assert.equal(s.vars.TN, 3);
  s = advanceLine(s).state; // ch3_4_lantern
  s = advanceLine(s).state; // ch3_4_mother

  // 4. Choose "Do both with family consent" -> sets TANIA_PRIVACY, TANIA_SCHOLAR, amber k3_b requiring blur
  s = chooseOption(s, getNodeById('ch3_4_mother')!.choices![2]).state;
  assert.equal(s.flags.TANIA_PRIVACY, true);
  assert.equal(s.flags.TANIA_SCHOLAR, true);
  const k3b = s.clips.find((c) => c.id === 'k3_b');
  assert.ok(k3b);
  assert.equal(k3b!.consentState, 'amber');
  assert.equal(k3b!.requiresBlur, true);

  // 5. Advance to 3.5 harvest conflict -> offer practical help -> FATHER_AGREED + ch3_5_laugh -> ch3_5_habib -> ch3_6_opening -> ending 1 (lamp_lit)
  s = advanceLine(s).state; // ch3_5_harvest
  s = chooseOption(s, getNodeById('ch3_5_harvest')!.choices![1]).state;
  assert.equal(s.flags.FATHER_AGREED, true);
  assert.equal(s.nodeId, 'ch3_5_laugh');
  s = advanceLine(s).state; // ch3_5_habib
  assert.equal(s.nodeId, 'ch3_5_habib');
  s = chooseOption(s, getNodeById('ch3_5_habib')!.choices![0]).state;
  assert.equal(s.flags.HABIB_VISIT, true);
  assert.equal(s.nodeId, 'ch3_6_opening');

  // Opening routes to Ending 1 (lamp_lit, TN >= 6 and L >= 5) and transitions to Ch4
  s = advanceLine(s).state;
  assert.equal(s.nodeId, 'ch3_6_end_lamp');
  assert.equal(s.chapterEndings[3]?.endingId, 'lamp_lit');
  assert.equal(getNodeById(s.nodeId)?.nextChapter, 4);

  // 6. Ch4 & Ch5 continuity check: TN < 0 routes to ch4_0_entry; TN >= 0 skips to ch4_1_start; k3_b appears in Ch5 catalog
  const catalog = buildCh5ClipCatalog(s);
  assert.ok(catalog.some((c) => c.id === 'k3_b' && c.requiresBlur));

  const toCh4Good = jumpToChapter(s, 4).state;
  assert.equal(toCh4Good.nodeId, 'ch4_1_intro');

  const negTaniaState = { ...s, vars: { ...s.vars, TN: -1 } };
  const toCh4Repair = jumpToChapter(negTaniaState, 4).state;
  assert.equal(toCh4Repair.nodeId, 'ch4_0_entry');

  // Verify remaining Ch3 endings route cleanly from ch3_6_opening
  const flameState = advanceLine({ ...s, nodeId: 'ch3_6_opening', vars: { ...s.vars, TN: 4, L: 2 } }).state;
  assert.equal(flameState.nodeId, 'ch3_6_end_flame');

  const shelfState = advanceLine({ ...s, nodeId: 'ch3_6_opening', vars: { ...s.vars, TN: 1, L: 2 } }).state;
  assert.equal(shelfState.nodeId, 'ch3_6_end_shelf');

  const emptyState = advanceLine({ ...s, nodeId: 'ch3_6_opening', vars: { ...s.vars, TN: -2, L: 2 } }).state;
  assert.equal(emptyState.nodeId, 'ch3_6_end_empty');
});

test('Chapter 4: TN < 0 repair, courtyard consent, persuasion loop, example family, open door ending & Ch5 callback', () => {
  // Start with carry-over flags: TN=-1, SEED_MARRIAGE, FATHER_AGREED, MAHFUZ_OPEN
  let s = createInitialGameState();
  s = {
    ...s,
    flags: {
      ...s.flags,
      SEED_MARRIAGE: true,
      FATHER_AGREED: true,
      MAHFUZ_OPEN: true,
    },
    vars: { ...s.vars, TN: -1 },
  };
  s = jumpToChapter(s, 4).state;
  assert.equal(s.nodeId, 'ch4_0_entry');

  // 4.0 Repair with apology (+3 TN) -> 4.1 intro -> neighbor cameo -> Rina
  s = chooseOption(s, getNodeById('ch4_0_entry')!.choices![1]).state;
  assert.equal(s.vars.TN, 2);
  s = advanceLine(s).state; // ch4_0_after_ok -> ch4_1_intro
  assert.equal(s.nodeId, 'ch4_1_intro');
  s = advanceLine(s).state; // ch4_1_neighbor (SEED_MARRIAGE)
  assert.equal(s.nodeId, 'ch4_1_neighbor');
  s = advanceLine(s).state; // ch4_1_rina
  assert.equal(s.nodeId, 'ch4_1_rina');

  // Turn camera off -> R+3 -> affirm -> countdown 3 -> Tania cameo -> 4.2 school
  s = chooseOption(s, getNodeById('ch4_1_rina')!.choices![0]).state;
  assert.equal(s.flags.RINA_CAMERA_OFF, true);
  assert.equal(s.vars.R, 3);
  s = chooseOption(s, getNodeById('ch4_1_open')!.choices![0]).state; // ch4_1_countdown (R=5)
  assert.equal(s.vars.R, 5);
  assert.equal(s.countdownDays, 3);
  s = advanceLine(s).state; // ch4_1_tania_cameo
  assert.equal(s.nodeId, 'ch4_1_tania_cameo');
  s = advanceLine(s).state; // ch4_1_tania_reply
  s = advanceLine(s).state; // ch4_2_corridor
  assert.equal(s.nodeId, 'ch4_2_corridor');

  // 4.2 Salma + Headmaster allies -> F=0 -> 4.3 verandah
  s = chooseOption(s, getNodeById('ch4_2_corridor')!.choices![0]).state; // TEACHER_ALLY
  assert.equal(s.flags.TEACHER_ALLY, true);
  s = advanceLine(s).state; // ch4_2_headmaster
  s = chooseOption(s, getNodeById('ch4_2_headmaster')!.choices![0]).state; // HEADMASTER_ALLY (+1 F -> F=0)
  assert.equal(s.flags.HEADMASTER_ALLY, true);
  s = advanceLine(s).state; // ch4_2_hm_yes -> ch4_3_verandah
  s = advanceLine(s).state; // ch4_3_persuade_1
  assert.equal(s.nodeId, 'ch4_3_persuade_1');
  assert.equal(s.countdownDays, 2);

  // 4.3 Persuasion loop: arg_example (+2 F -> F=2) + arg_fear (+2 F -> F=4, hits early exit threshold!)
  const p1 = getNodeById('ch4_3_persuade_1')!;
  const exChoice = p1.choices!.find((c) => c.persuasionKey === 'arg_example')!;
  s = chooseOption(s, exChoice).state;
  assert.ok(s.persuasionUsed.includes('arg_example'));
  assert.equal(s.flags.EXAMPLE_UNLOCKED, true);
  assert.equal(s.nodeId, 'ch4_3_persuade_2');

  const p2 = getNodeById('ch4_3_persuade_2')!;
  const fearChoice = p2.choices!.find((c) => c.persuasionKey === 'arg_fear')!;
  s = chooseOption(s, fearChoice).state;
  assert.ok(s.persuasionUsed.includes('arg_fear'));
  assert.equal(s.vars.F, 4);
  // Early exit at F >= 4 skips ch4_3_persuade_3 -> routes to ch4_3_verdict!
  assert.equal(s.nodeId, 'ch4_3_verdict');

  // 4.4 Example family -> step back -> EXAMPLE_FAMILY_VISITED + k4_a
  s = advanceLine(s).state; // ch4_4_example
  assert.equal(s.nodeId, 'ch4_4_example');
  s = advanceLine(s).state; // ch4_4_father
  s = advanceLine(s).state; // ch4_4_anwar_ask
  s = advanceLine(s).state; // ch4_4_father_ans
  s = chooseOption(s, getNodeById('ch4_4_father_ans')!.choices![0]).state;
  assert.equal(s.flags.EXAMPLE_FAMILY_VISITED, true);
  assert.ok(s.clips.some((c) => c.id === 'k4_a' && c.consentState === 'green'));
  s = advanceLine(s).state; // ch4_4_anwar_shift -> ch4_5_crisis
  assert.equal(s.nodeId, 'ch4_5_crisis');
  assert.equal(s.countdownDays, 1);

  // 4.5 Social mediation (HEADMASTER_ALLY) -> 4.6 wedding -> ending ch4_open_door (R >= 5, F >= 4)
  const mediateChoice = getNodeById('ch4_5_crisis')!.choices!.find((c) => c.id === 'ch4_5_mediate_hm')!;
  s = chooseOption(s, mediateChoice).state;
  s = advanceLine(s).state; // ch4_5_after_mediate
  s = advanceLine(s).state; // ch4_5_after_mediate_boyfather
  assert.equal(s.nodeId, 'ch4_6_wedding');
  assert.equal(s.countdownDays, null);
  s = advanceLine(s).state; // ch4_6_groom_father
  s = advanceLine(s).state; // ch4_6_bride_mother
  s = advanceLine(s).state; // ch4_6_end_open
  assert.equal(s.nodeId, 'ch4_6_end_open');
  assert.equal(s.chapterEndings[4]?.endingId, 'ch4_open_door');
  assert.ok(s.clips.some((c) => c.id === 'k4_b' && c.consentState === 'amber' && c.requiresBlur));

  // Optional Tania & Salma beats fire cleanly at 4.6 end
  s = advanceLine(s).state;
  assert.equal(s.nodeId, 'ch4_6_tania_opt');
  s = advanceLine(s).state;
  assert.equal(s.nodeId, 'ch4_6_salma_opt');

  // Carry-over into Chapter 5 skips follow-up (open door) and enters ch5_1_planting
  const ch5State = jumpToChapter(s, 5).state;
  assert.equal(ch5State.nodeId, 'ch5_1_planting');
});

test('Chapter 4: crisis helpline placeholder, public harm clip k4_violation, countdown expiry & Ch5 follow-up', () => {
  const base = jumpToChapter(createInitialGameState(), 4).state;

  // 1. Helpline path -> exact placeholder text & protected_at_cost ending -> Ch5 ch5_0_entry
  const crisisNode = getNodeById('ch4_5_crisis')!;
  const helplineLowF = crisisNode.choices!.find((c) => c.id === 'ch4_5_helpline_low_f')!;
  let sHelp = chooseOption({ ...base, nodeId: 'ch4_5_crisis', vars: { ...base.vars, F: -1, R: 1 } }, helplineLowF).state;
  assert.equal(sHelp.flags.HELPLINE_USED, true);
  assert.equal(sHelp.nodeId, 'ch4_5_after_helpline');
  assert.ok(getNodeById(sHelp.nodeId)!.text.includes('[আনুষ্ঠানিক হেল্পলাইন নম্বর ও বার্তা স্থানীয় অংশীদারদের দ্বারা যাচাই করে বসাতে হবে]'));
  sHelp = advanceLine(sHelp).state; // ch4_5_after_helpline_mahfuz
  sHelp = advanceLine(sHelp).state; // ch4_6_wedding
  sHelp = advanceLine(sHelp).state; // ch4_6_groom_father
  sHelp = advanceLine(sHelp).state; // ch4_6_bride_mother
  sHelp = advanceLine(sHelp).state; // ch4_6_end_protected
  assert.equal(sHelp.nodeId, 'ch4_6_end_protected');
  assert.equal(sHelp.chapterEndings[4]?.endingId, 'protected_at_cost');
  assert.equal(jumpToChapter(sHelp, 5).state.nodeId, 'ch5_0_entry');

  // 2. Public violation -> k4_violation red clip -> Ch5 harm reflection in editing suite
  const pubChoice = crisisNode.choices!.find((c) => c.id === 'ch4_5_public')!;
  const sPub = chooseOption({ ...base, nodeId: 'ch4_5_crisis', vars: { ...base.vars, R: 3, F: 1 } }, pubChoice).state;
  assert.equal(sPub.flags.RINA_PRIVACY_VIOLATED, true);
  assert.ok(sPub.clips.some((c) => c.id === 'k4_violation' && c.consentState === 'red'));
  assert.ok(buildCh5ClipCatalog(sPub).some((c) => c.id === 'k4_violation'));

  // 3. Wait/countdown expiry -> blackout transition -> ch4_5_dawn_ghat -> unresolved ending -> Ch5 ch5_0_entry
  const waitChoice = crisisNode.choices!.find((c) => c.id === 'ch4_5_wait')!;
  let sWait = chooseOption({ ...base, nodeId: 'ch4_5_crisis', vars: { ...base.vars, R: 4, F: 3 } }, waitChoice).state;
  assert.equal(sWait.flags.CH4_COUNTDOWN_EXPIRED, true);
  assert.equal(sWait.nodeId, 'ch4_5_after_wait');
  sWait = advanceLine(sWait).state;
  assert.equal(sWait.nodeId, 'ch4_5_dawn_ghat');
  sWait = advanceLine(sWait).state; // ch4_6_wedding
  sWait = advanceLine(sWait).state; // ch4_6_groom_father
  sWait = advanceLine(sWait).state; // ch4_6_bride_mother
  sWait = advanceLine(sWait).state; // ch4_6_end_unresolved
  assert.equal(sWait.nodeId, 'ch4_6_end_unresolved');
  assert.equal(sWait.chapterEndings[4]?.endingId, 'unresolved');
  assert.equal(jumpToChapter(sWait, 5).state.nodeId, 'ch5_0_entry');

  // 4. Postponed date ending (R in 2..4, F in 2..3, not expired/helpline)
  const sPostponed = advanceLine({
    ...base,
    nodeId: 'ch4_6_bride_mother',
    vars: { ...base.vars, R: 3, F: 2 },
  }).state;
  assert.equal(sPostponed.nodeId, 'ch4_6_end_postponed');
  assert.equal(sPostponed.chapterEndings[4]?.endingId, 'postponed_date');
});

