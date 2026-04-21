import {
  buildCommunitySummary,
  claimCard,
  completeSession,
  createInitialState,
  deriveCurrentStage,
  loadState,
  resetForNextCard,
  saveState,
  startSession,
} from './src/app-state.js';

const storage = window.localStorage;
let state = loadState(storage);
let activeTab = 'today';

const leaveModes = ['读书', '做笔记', '散步', '整理房间', '安静休息', '放松自己'];
const feelings = ['安静了一点', '放松了一点', '有一点完成感', '没那么焦虑了', '还想继续'];
const tabbar = document.querySelector('#tabbar');
const appContent = document.querySelector('#app-content');
const heroCard = document.querySelector('#hero-card');
const resetButton = document.querySelector('#reset-app');

function persist() {
  saveState(storage, state);
}

function escapeHtml(value = '') {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatDate(iso) {
  if (!iso) return '刚刚';
  return new Date(iso).toLocaleString('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function setTab(tab) {
  activeTab = tab;
  render();
}

function renderTabbar() {
  tabbar.querySelectorAll('[data-tab]').forEach((button) => {
    button.classList.toggle('is-active', button.dataset.tab === activeTab);
  });
}

function renderHero() {
  const { activity, currentCard, album } = state;
  const stage = deriveCurrentStage(state);
  const stageLabel = {
    claim: '今晚还没有开始',
    front: '你的卡已经领好',
    offline: '正在留白中',
    summary: '今天这张卡已完成',
  }[stage];

  heroCard.innerHTML = `
    <div>
      <p class="eyebrow">${activity.dateLabel}</p>
      <h2>${stageLabel}</h2>
      <p class="hero-card__desc">和 ${activity.participantCount} 位朋友一起，给自己留出 ${activity.durationLabel}。</p>
    </div>
    <div class="hero-stats">
      <div>
        <span>当前状态</span>
        <strong>${currentCard ? escapeHtml(currentCard.leaveMode) : '未领取'}</strong>
      </div>
      <div>
        <span>已收藏</span>
        <strong>${album.length} 张</strong>
      </div>
    </div>
  `;
}

function bindChoicePills(scope) {
  scope.querySelectorAll('.choice-pill input').forEach((input) => {
    input.addEventListener('change', () => {
      scope.querySelectorAll(`input[name="${input.name}"]`).forEach((peer) => {
        peer.closest('.choice-pill')?.classList.toggle('is-selected', peer.checked);
      });
    });
  });
}

function renderTodayTab() {
  const stage = deriveCurrentStage(state);

  if (stage === 'claim') {
    appContent.innerHTML = `
      <section class="card-section">
        <div class="section-head">
          <div>
            <p class="eyebrow">今天</p>
            <h3>先领一张今天的留白卡</h3>
          </div>
        </div>

        <form id="claim-form" class="stack-form">
          <label class="field-block">
            <span>今晚你想怎么留白？</span>
            <div class="choice-grid">
              ${leaveModes.map((mode, index) => `
                <label class="choice-pill ${index === 0 ? 'is-selected' : ''}">
                  <input ${index === 0 ? 'checked' : ''} type="radio" name="leaveMode" value="${mode}" />
                  <span>${mode}</span>
                </label>
              `).join('')}
            </div>
          </label>

          <label class="field-block">
            <span>开始前的一句话</span>
            <textarea name="preNote" rows="4" placeholder="比如：今天信息太多了，想安静看会儿书。"></textarea>
          </label>

          <button class="primary-button" type="submit">领取今日留白卡</button>
        </form>
      </section>
    `;

    const form = document.querySelector('#claim-form');
    bindChoicePills(form);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(form);
      try {
        state = claimCard(state, {
          leaveMode: data.get('leaveMode'),
          preNote: data.get('preNote'),
        });
        persist();
        render();
      } catch {
        window.alert('先选一种留白方式，再写一句现在的状态。');
      }
    });
    return;
  }

  if (stage === 'front') {
    const card = state.currentCard;
    appContent.innerHTML = `
      <section class="card-section">
        <div class="liubai-card liubai-card--front">
          <p class="card-badge">今日限定卡 · 第 ${state.activity.issueNo.toString().padStart(3, '0')} 期</p>
          <h3>${escapeHtml(card.leaveMode)}</h3>
          <p class="card-main-copy">“${escapeHtml(card.preNote)}”</p>
          <div class="card-meta">
            <span>${state.activity.dateLabel}</span>
            <span>${state.activity.participantCount} 人一起</span>
          </div>
        </div>

        <div class="button-stack">
          <button class="secondary-button" type="button" id="rewrite-card">重新写</button>
          <button class="primary-button" type="button" id="start-session">开始留白</button>
        </div>
      </section>
    `;

    document.querySelector('#rewrite-card').addEventListener('click', () => {
      state = resetForNextCard(state);
      persist();
      render();
    });

    document.querySelector('#start-session').addEventListener('click', () => {
      state = startSession(state);
      persist();
      render();
    });
    return;
  }

  if (stage === 'offline') {
    const card = state.currentCard;
    appContent.innerHTML = `
      <section class="card-section">
        <div class="liubai-card liubai-card--offline">
          <p class="card-badge">本期留白已开始</p>
          <h3>现在不用再看页面了</h3>
          <p class="card-main-copy">去做你的 ${escapeHtml(card.leaveMode)}。这一页只是替你记住：这 1 小时已经开始了。</p>
        </div>

        <form id="complete-form" class="stack-form">
          <label class="field-block">
            <span>回来以后，写一句这一小时做了什么</span>
            <textarea name="postNote" rows="4" placeholder="比如：读了几页书，也把桌面整理干净了。"></textarea>
          </label>

          <label class="field-block">
            <span>现在的感受</span>
            <div class="choice-grid">
              ${feelings.map((feeling, index) => `
                <label class="choice-pill ${index === 0 ? 'is-selected' : ''}">
                  <input ${index === 0 ? 'checked' : ''} type="radio" name="feeling" value="${feeling}" />
                  <span>${feeling}</span>
                </label>
              `).join('')}
            </div>
          </label>

          <label class="toggle-line">
            <input type="checkbox" name="allowAnonymous" checked />
            <span>允许匿名加入“今天的大家”</span>
          </label>

          <button class="primary-button" type="submit">完成今日留白卡</button>
        </form>
      </section>
    `;

    const form = document.querySelector('#complete-form');
    bindChoicePills(form);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(form);
      try {
        state = completeSession(state, {
          postNote: data.get('postNote'),
          feeling: data.get('feeling'),
          allowAnonymous: data.get('allowAnonymous') === 'on',
        });
        persist();
        activeTab = 'today';
        render();
      } catch {
        window.alert('至少写下一句这一小时做了什么。');
      }
    });
    return;
  }

  if (stage === 'summary') {
    const card = state.currentCard;
    const summary = card.summary || buildCommunitySummary(state.communityEntries);
    appContent.innerHTML = `
      <section class="card-section">
        <div class="liubai-card liubai-card--done">
          <p class="card-badge">今天的留白已翻面</p>
          <h3>${escapeHtml(card.leaveMode)}</h3>
          <p class="card-main-copy">开始前：${escapeHtml(card.preNote)}</p>
          <p class="card-sub-copy">结束后：${escapeHtml(card.postNote)}</p>
          <div class="card-meta">
            <span>${escapeHtml(card.feeling)}</span>
            <span>${formatDate(card.completedAt)}</span>
          </div>
        </div>

        <div class="echo-card">
          <p class="eyebrow">今天的大家</p>
          <h4>${summary.participantCount} 位朋友一起完成了 1 小时留白</h4>
          <p>${escapeHtml(summary.blurb)}</p>
        </div>

        <div class="button-stack">
          <button class="secondary-button" type="button" id="open-album">去看看卡册</button>
          <button class="primary-button" type="button" id="next-card">开始下一张卡</button>
        </div>
      </section>
    `;

    document.querySelector('#open-album').addEventListener('click', () => setTab('album'));
    document.querySelector('#next-card').addEventListener('click', () => {
      state = resetForNextCard(state);
      persist();
      render();
    });
  }
}

function renderEchoTab() {
  const summary = buildCommunitySummary(state.communityEntries);
  appContent.innerHTML = `
    <section class="card-section">
      <div class="section-head">
        <div>
          <p class="eyebrow">回声</p>
          <h3>今天的大家把时间放回了哪里</h3>
        </div>
      </div>

      <div class="echo-card echo-card--large">
        <p>${escapeHtml(summary.blurb)}</p>
      </div>

      <div class="stats-list">
        ${Object.entries(summary.modeCounts)
          .sort((a, b) => b[1] - a[1])
          .map(([mode, count]) => `
            <article class="stats-item">
              <span>${escapeHtml(mode)}</span>
              <strong>${count} 次</strong>
            </article>
          `)
          .join('')}
      </div>

      <div class="quotes-list">
        ${summary.highlights.map((item) => `<article class="quote-item">${escapeHtml(item)}</article>`).join('')}
      </div>
    </section>
  `;
}

function renderAlbumTab() {
  if (!state.album.length) {
    appContent.innerHTML = `
      <section class="card-section">
        <div class="empty-box">
          <h3>你的卡册还是空的</h3>
          <p>完成今天这张留白卡后，这里会自动收藏你的离线时刻。</p>
          <button class="primary-button" type="button" id="back-today">去做今天这张卡</button>
        </div>
      </section>
    `;
    document.querySelector('#back-today').addEventListener('click', () => setTab('today'));
    return;
  }

  appContent.innerHTML = `
    <section class="card-section">
      <div class="section-head">
        <div>
          <p class="eyebrow">卡册</p>
          <h3>你已经为自己留下了 ${state.album.length} 段时间</h3>
        </div>
      </div>

      <div class="album-list">
        ${state.album.map((card, index) => `
          <article class="album-entry">
            <div class="album-entry__head">
              <p class="card-badge">第 ${(state.activity.issueNo - index).toString().padStart(3, '0')} 期</p>
              <strong>${escapeHtml(card.leaveMode)}</strong>
            </div>
            <p>${escapeHtml(card.postNote)}</p>
            <div class="card-meta">
              <span>${escapeHtml(card.feeling)}</span>
              <span>${formatDate(card.completedAt)}</span>
            </div>
          </article>
        `).join('')}
      </div>
    </section>
  `;
}

function renderContent() {
  if (activeTab === 'today') renderTodayTab();
  if (activeTab === 'echo') renderEchoTab();
  if (activeTab === 'album') renderAlbumTab();
}

function render() {
  renderTabbar();
  renderHero();
  renderContent();
}

tabbar.addEventListener('click', (event) => {
  const button = event.target.closest('[data-tab]');
  if (!button) return;
  setTab(button.dataset.tab);
});

resetButton.addEventListener('click', () => {
  state = createInitialState();
  activeTab = 'today';
  persist();
  render();
});

render();