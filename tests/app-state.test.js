import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialState,
  claimCard,
  startSession,
  completeSession,
  deriveCurrentStage,
  buildCommunitySummary,
  saveState,
  loadState,
} from '../src/app-state.js';

test('createInitialState seeds an activity and album', () => {
  const state = createInitialState();
  assert.equal(state.currentCard, null);
  assert.ok(state.activity);
  assert.equal(Array.isArray(state.album), true);
  assert.equal(Array.isArray(state.communityEntries), true);
});

test('claimCard creates a pending card from pre-note input', () => {
  const state = createInitialState();
  const next = claimCard(state, {
    leaveMode: '读书',
    preNote: '今晚想安静读一会儿书。',
  });

  assert.equal(next.currentCard.leaveMode, '读书');
  assert.equal(next.currentCard.preNote, '今晚想安静读一会儿书。');
  assert.equal(next.currentCard.status, 'claimed');
  assert.match(next.currentCard.id, /^card_/);
});

test('deriveCurrentStage reflects lifecycle changes', () => {
  let state = createInitialState();
  assert.equal(deriveCurrentStage(state), 'claim');

  state = claimCard(state, { leaveMode: '散步', preNote: '出去走走。' });
  assert.equal(deriveCurrentStage(state), 'front');

  state = startSession(state, { startedAt: '2026-04-21T21:00:00.000Z' });
  assert.equal(deriveCurrentStage(state), 'offline');

  state = completeSession(state, {
    postNote: '走了四十分钟，脑子清了。',
    feeling: '安静了一点',
    allowAnonymous: true,
    completedAt: '2026-04-21T22:00:00.000Z',
  });
  assert.equal(deriveCurrentStage(state), 'summary');
});

test('completeSession archives the card into album and enriches summary data', () => {
  let state = createInitialState();
  state = claimCard(state, { leaveMode: '整理房间', preNote: '把桌子清掉。' });
  state = startSession(state, { startedAt: '2026-04-21T21:00:00.000Z' });
  state = completeSession(state, {
    postNote: '整理了桌面和书架。',
    feeling: '有一点完成感',
    allowAnonymous: true,
    completedAt: '2026-04-21T22:00:00.000Z',
  });

  assert.equal(state.currentCard.status, 'completed');
  assert.equal(state.album.length, 1);
  assert.equal(state.album[0].postNote, '整理了桌面和书架。');
  assert.equal(state.communityEntries.at(-1).note, '整理了桌面和书架。');
});

test('buildCommunitySummary merges community entries with concrete details', () => {
  const summary = buildCommunitySummary([
    { leaveMode: '读书', note: '读完了两章小说。', allowAnonymous: true },
    { leaveMode: '散步', note: '在小区里走了半小时。', allowAnonymous: true },
    { leaveMode: '整理房间', note: '收拾了衣服和桌面。', allowAnonymous: false },
  ]);

  assert.equal(summary.participantCount, 3);
  assert.equal(summary.modeCounts['读书'], 1);
  assert.equal(summary.highlights.length, 2);
  assert.match(summary.blurb, /一起/);
});

test('saveState and loadState roundtrip via storage adapter', () => {
  const memoryStorage = new Map();
  const storage = {
    setItem(key, value) {
      memoryStorage.set(key, value);
    },
    getItem(key) {
      return memoryStorage.get(key) ?? null;
    },
  };

  const state = claimCard(createInitialState(), {
    leaveMode: '安静休息',
    preNote: '不刷手机了。',
  });
  saveState(storage, state);
  const loaded = loadState(storage);

  assert.equal(loaded.currentCard.leaveMode, '安静休息');
  assert.equal(loaded.currentCard.preNote, '不刷手机了。');
});
