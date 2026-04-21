const STORAGE_KEY = 'liubai-card-state-v1';

const defaultCommunityEntries = [
  { leaveMode: '读书', note: '读完了两章小说，又顺手写了几句笔记。', allowAnonymous: true },
  { leaveMode: '散步', note: '在小区里慢慢走了四十分钟，风很舒服。', allowAnonymous: true },
  { leaveMode: '整理房间', note: '把桌面和椅子上的衣服都收拾好了。', allowAnonymous: true },
  { leaveMode: '安静休息', note: '没有做什么特别的，只是终于安静地躺了一会儿。', allowAnonymous: true },
  { leaveMode: '做笔记', note: '把今天脑子里乱糟糟的事情写了下来。', allowAnonymous: true },
];

function createId(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export function createInitialState() {
  return {
    activity: {
      title: '留白计划 🌙',
      issueNo: 1,
      dateLabel: '今晚 21:00 - 22:00',
      durationLabel: '断网留白 1 小时',
      participantCount: 6,
    },
    currentCard: null,
    album: [],
    communityEntries: [...defaultCommunityEntries],
    updatedAt: new Date().toISOString(),
  };
}

export function claimCard(state, { leaveMode, preNote }) {
  if (!leaveMode || !preNote?.trim()) {
    throw new Error('leaveMode and preNote are required');
  }

  return {
    ...state,
    currentCard: {
      id: createId('card'),
      leaveMode,
      preNote: preNote.trim(),
      status: 'claimed',
      startedAt: null,
      completedAt: null,
      postNote: '',
      feeling: '',
      allowAnonymous: true,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function startSession(state, { startedAt = new Date().toISOString() } = {}) {
  if (!state.currentCard) {
    throw new Error('no current card to start');
  }

  return {
    ...state,
    currentCard: {
      ...state.currentCard,
      status: 'started',
      startedAt,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function buildCommunitySummary(entries = []) {
  const modeCounts = entries.reduce((acc, entry) => {
    acc[entry.leaveMode] = (acc[entry.leaveMode] || 0) + 1;
    return acc;
  }, {});

  const highlights = entries
    .filter((entry) => entry.allowAnonymous !== false && entry.note)
    .slice(0, 4)
    .map((entry) => `有人${entry.note}`);

  const modeLabel = Object.entries(modeCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([mode]) => mode)
    .join('、');

  const blurb = entries.length
    ? `今天有 ${entries.length} 位朋友一起留白，大家分别用${modeLabel || '不同方式'}把一小时从信息流里拿了回来。`
    : '今晚的留白还在等待被写下来。';

  return {
    participantCount: entries.length,
    modeCounts,
    highlights,
    blurb,
  };
}

export function completeSession(
  state,
  { postNote, feeling, allowAnonymous = true, completedAt = new Date().toISOString() },
) {
  if (!state.currentCard) {
    throw new Error('no current card to complete');
  }
  if (!postNote?.trim()) {
    throw new Error('postNote is required');
  }

  const completedCard = {
    ...state.currentCard,
    status: 'completed',
    postNote: postNote.trim(),
    feeling: feeling || '安静了一点',
    allowAnonymous,
    completedAt,
  };

  const communityEntry = {
    leaveMode: completedCard.leaveMode,
    note: completedCard.postNote,
    allowAnonymous,
  };

  const communityEntries = [...state.communityEntries, communityEntry];
  const summary = buildCommunitySummary(communityEntries);
  const albumCard = { ...completedCard, summary };

  return {
    ...state,
    currentCard: { ...completedCard, summary },
    album: [albumCard, ...state.album],
    communityEntries,
    updatedAt: new Date().toISOString(),
  };
}

export function deriveCurrentStage(state) {
  if (!state.currentCard) return 'claim';
  if (state.currentCard.status === 'claimed') return 'front';
  if (state.currentCard.status === 'started') return 'offline';
  if (state.currentCard.status === 'completed') return 'summary';
  return 'claim';
}

export function resetForNextCard(state) {
  return {
    ...state,
    currentCard: null,
    updatedAt: new Date().toISOString(),
  };
}

export function saveState(storage, state) {
  storage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function loadState(storage) {
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return createInitialState();

  try {
    const parsed = JSON.parse(raw);
    return {
      ...createInitialState(),
      ...parsed,
      album: Array.isArray(parsed.album) ? parsed.album : [],
      communityEntries: Array.isArray(parsed.communityEntries)
        ? parsed.communityEntries
        : [...defaultCommunityEntries],
    };
  } catch {
    return createInitialState();
  }
}
