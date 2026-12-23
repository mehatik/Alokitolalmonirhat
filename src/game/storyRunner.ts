import type {
  ChapterNumber,
  ChoiceOption,
  DocumentaryTone,
  GameState,
  NumericVar,
  StateEffect,
  StoryNode,
} from './types';
import {
  CHAPTER_META,
  buildCh5ClipCatalog,
  clampVar,
  computeConsentIntegrity,
  evaluateCondition,
  resolveCh5Ending,
} from './state';
import { getNodeById } from './data/index';

export interface StepResult {
  state: GameState;
  toasts: Array<{ text: string; tone: 'positive' | 'negative' | 'neutral' }>;
  enteredEnding?: StoryNode;
  transitionedChapter?: ChapterNumber;
}

function classifyToastTone(text: string): 'positive' | 'negative' | 'neutral' {
  if (text.includes('+') || text.includes('সম্মতি মিলেছে')) return 'positive';
  if (text.includes('-') || text.includes('ভঙ্গ') || text.includes('লাল ক্লিপ')) return 'negative';
  return 'neutral';
}

export function applyEffect(
  state: GameState,
  effect?: StateEffect
): { state: GameState; toasts: Array<{ text: string; tone: 'positive' | 'negative' | 'neutral' }> } {
  if (!effect) return { state, toasts: [] };
  const nextVars = { ...state.vars };
  const nextFlags = { ...state.flags };
  let nextClips = [...state.clips];
  let nextInterviews = [...state.interviewsDone];
  let nextCameraOn = state.cameraOn;
  let nextCountdown = state.countdownDays;
  const nextEndings = { ...state.chapterEndings };
  const toasts: Array<{ text: string; tone: 'positive' | 'negative' | 'neutral' }> = [];

  if (effect.vars) {
    for (const [k, delta] of Object.entries(effect.vars)) {
      if (delta === undefined) continue;
      const key = k as NumericVar;
      nextVars[key] = clampVar(key, nextVars[key] + delta);
    }
  }

  if (effect.setFlags) {
    for (const [k, val] of Object.entries(effect.setFlags)) {
      if (val !== undefined) {
        nextFlags[k as keyof typeof nextFlags] = val;
      }
    }
  }

  if (effect.addClip) {
    const idx = nextClips.findIndex((c) => c.id === effect.addClip!.id);
    const clipRecord = { ...effect.addClip, blurred: false };
    if (idx >= 0) {
      nextClips[idx] = clipRecord;
    } else {
      nextClips.push(clipRecord);
    }
  }

  if (effect.interviewCompleted && !nextInterviews.includes(effect.interviewCompleted)) {
    nextInterviews.push(effect.interviewCompleted);
  }

  if (effect.cameraOff) nextCameraOn = false;
  if (effect.cameraOn) nextCameraOn = true;

  if (effect.countdownDays !== undefined) {
    nextCountdown = effect.countdownDays <= 0 ? null : effect.countdownDays;
  }

  if (effect.markChapterEnding) {
    nextEndings[effect.markChapterEnding.chapter] = {
      endingId: effect.markChapterEnding.endingId,
      title: effect.markChapterEnding.title,
    };
  }

  if (effect.toast) {
    toasts.push({ text: effect.toast, tone: classifyToastTone(effect.toast) });
  }

  return {
    state: {
      ...state,
      vars: nextVars,
      flags: nextFlags,
      clips: nextClips,
      interviewsDone: nextInterviews,
      cameraOn: nextCameraOn,
      countdownDays: nextCountdown,
      chapterEndings: nextEndings,
    },
    toasts,
  };
}

export function appendHistory(state: GameState, node: StoryNode): GameState {
  const entry = {
    nodeId: node.id,
    chapter: node.chapter,
    speaker: node.speaker,
    text: node.text,
    timestamp: Date.now(),
  };
  const next = [...state.history, entry];
  return {
    ...state,
    history: next.slice(-30),
  };
}

export function navigateToNode(
  initialState: GameState,
  targetNodeId: string,
  depth = 0
): StepResult {
  if (depth > 12) {
    return { state: initialState, toasts: [] };
  }
  const node = getNodeById(targetNodeId);
  if (!node) {
    return { state: initialState, toasts: [] };
  }

  // Condition gate with fallback
  if (node.condition && !evaluateCondition(initialState, node.condition)) {
    if (node.fallbackGoto) {
      return navigateToNode(initialState, node.fallbackGoto, depth + 1);
    }
    if (node.next) {
      return navigateToNode(initialState, node.next, depth + 1);
    }
    if (node.nextChapter) {
      return jumpToChapter(initialState, node.nextChapter);
    }
  }

  // Dynamic final ending resolver for Ch5
  if (node.id === 'ch5_6_end_resolve') {
    const resolved = resolveCh5Ending(initialState);
    const catalog = buildCh5ClipCatalog(initialState);
    const ci = computeConsentIntegrity(
      catalog,
      initialState.selectedClipIds,
      initialState.declinedClipIds
    );
    const updatedState: GameState = {
      ...initialState,
      vars: { ...initialState.vars, CI: ci },
      finalEndingId: resolved.id,
      chapterEndings: {
        ...initialState.chapterEndings,
        5: { endingId: resolved.id, title: resolved.title },
      },
    };
    return navigateToNode(updatedState, resolved.goto, depth + 1);
  }

  const entered = applyEffect(initialState, node.effectsOnEnter);
  const withNode: GameState = appendHistory(
    {
      ...entered.state,
      chapter: node.chapter,
      nodeId: node.id,
    },
    node
  );

  return {
    state: withNode,
    toasts: entered.toasts,
    enteredEnding: node.type === 'ending' ? node : undefined,
  };
}

export function advanceLine(state: GameState): StepResult {
  const node = getNodeById(state.nodeId);
  if (!node) return { state, toasts: [] };

  if (node.nextByCondition) {
    for (const branch of node.nextByCondition) {
      if (evaluateCondition(state, branch.condition)) {
        return navigateToNode(state, branch.goto);
      }
    }
  }

  if (node.next) {
    return navigateToNode(state, node.next);
  }

  if (node.nextChapter) {
    return jumpToChapter(state, node.nextChapter);
  }

  return { state, toasts: [] };
}

export function chooseOption(state: GameState, option: ChoiceOption): StepResult {
  const withPersuasion: GameState =
    option.persuasionKey && !state.persuasionUsed.includes(option.persuasionKey)
      ? { ...state, persuasionUsed: [...state.persuasionUsed, option.persuasionKey] }
      : state;
  const applied = applyEffect(withPersuasion, option.effects);
  const result = navigateToNode(applied.state, option.goto);
  return {
    ...result,
    toasts: [...applied.toasts, ...result.toasts],
  };
}

export function jumpToChapter(state: GameState, chapter: ChapterNumber): StepResult {
  const meta = CHAPTER_META[chapter];
  const baseState: GameState =
    chapter === 4
      ? {
          ...state,
          chapter,
          nodeId: meta.startNode,
          vars: {
            ...state.vars,
            R: 0,
            F: -1,
          },
          flags: {
            ...state.flags,
            RINA_CAMERA_OFF: false,
            RINA_PRIVACY: false,
            RINA_PRESSURE: false,
            RINA_PRIVACY_VIOLATED: false,
            CH4_COUNTDOWN_EXPIRED: false,
            EXAMPLE_UNLOCKED: false,
            HELPLINE_USED: false,
            EXAMPLE_FAMILY_VISITED: false,
            HEADMASTER_ALLY: false,
            TEACHER_ALLY: false,
            SHAME_FLAG: false,
          },
          persuasionUsed: [],
          countdownDays: null,
        }
      : {
          ...state,
          chapter,
          nodeId: meta.startNode,
        };
  const result = navigateToNode(baseState, meta.startNode);
  return {
    ...result,
    transitionedChapter: chapter,
  };
}

export function toggleAllocationTask(
  state: GameState,
  node: StoryNode,
  taskId: string
): GameState {
  const budget = node.allocationBudget ?? 2;
  const current = state.allocatedTaskIds[node.id] ?? [];
  let next: string[];
  if (current.includes(taskId)) {
    next = current.filter((id) => id !== taskId);
  } else {
    if (current.length >= budget) {
      next = [...current.slice(1), taskId];
    } else {
      next = [...current, taskId];
    }
  }
  return {
    ...state,
    allocatedTaskIds: {
      ...state.allocatedTaskIds,
      [node.id]: next,
    },
  };
}

export function confirmAllocation(state: GameState, node: StoryNode): StepResult {
  const picked = state.allocatedTaskIds[node.id] ?? [];
  let cur = state;
  const allToasts: Array<{ text: string; tone: 'positive' | 'negative' | 'neutral' }> = [];
  for (const task of node.allocationTasks ?? []) {
    if (picked.includes(task.id)) {
      const applied = applyEffect(cur, task.effects);
      cur = applied.state;
      allToasts.push(...applied.toasts);
    }
  }
  if (node.allocationDoneGoto) {
    const moved = navigateToNode(cur, node.allocationDoneGoto);
    return {
      ...moved,
      toasts: [...allToasts, ...moved.toasts],
    };
  }
  return { state: cur, toasts: allToasts };
}

export function toggleCameraConsent(state: GameState): StepResult {
  const nextCameraOn = !state.cameraOn;
  const nextState: GameState = { ...state, cameraOn: nextCameraOn };
  return {
    state: nextState,
    toasts: [
      {
        text: nextCameraOn
          ? 'ক্যামেরা চালু (REC) · সম্মতি যাচাই করুন'
          : 'ক্যামেরা বন্ধ · নিরাপদ কথোপকথন',
        tone: nextCameraOn ? 'neutral' : 'positive',
      },
    ],
  };
}

export function updateEditingSelection(
  state: GameState,
  selectedClipIds: string[],
  clips: GameState['clips'],
  filmTone: DocumentaryTone
): GameState {
  const trimmed = selectedClipIds
    .filter((id) => !state.declinedClipIds.includes(id))
    .slice(0, 8);
  const ci = computeConsentIntegrity(clips, trimmed, state.declinedClipIds);
  return {
    ...state,
    clips,
    selectedClipIds: trimmed,
    filmTone,
    vars: {
      ...state.vars,
      CI: ci,
    },
  };
}

export function applyConsentRoundDecision(
  state: GameState,
  clipId: string,
  approved: boolean
): GameState {
  const nextDeclined = approved
    ? state.declinedClipIds.filter((id) => id !== clipId)
    : Array.from(new Set([...state.declinedClipIds, clipId]));
  const nextSelected = approved
    ? state.selectedClipIds
    : state.selectedClipIds.filter((id) => id !== clipId);
  const catalog = buildCh5ClipCatalog(state);
  const ci = computeConsentIntegrity(catalog, nextSelected, nextDeclined);
  return {
    ...state,
    selectedClipIds: nextSelected,
    declinedClipIds: nextDeclined,
    vars: {
      ...state.vars,
      CI: ci,
    },
  };
}
