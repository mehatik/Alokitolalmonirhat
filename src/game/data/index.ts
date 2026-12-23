import type { ChapterNumber, StoryNode } from '../types';
import { CHAPTER_1_NODES } from './chapter1';
import { CHAPTER_2_NODES } from './chapter2';
import { CHAPTER_3_NODES } from './chapter3';
import { CHAPTER_4_NODES } from './chapter4';
import { CHAPTER_5_NODES } from './chapter5';

export const ALL_CHAPTER_NODES: Record<ChapterNumber, StoryNode[]> = {
  1: CHAPTER_1_NODES,
  2: CHAPTER_2_NODES,
  3: CHAPTER_3_NODES,
  4: CHAPTER_4_NODES,
  5: CHAPTER_5_NODES,
};

export const NODE_MAP: Record<string, StoryNode> = {};
for (const nodes of Object.values(ALL_CHAPTER_NODES)) {
  for (const node of nodes) {
    NODE_MAP[node.id] = node;
  }
}

export function getNodeById(id: string): StoryNode | undefined {
  return NODE_MAP[id];
}
