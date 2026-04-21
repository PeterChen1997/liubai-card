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

const leaveModes = ['读书', '做笔记', '散步', '整理房间', '安静休息', '放松自己'];
const feelings = ['安静了一点', '放松了一点', '有一点完成感', '没那么焦虑了', '还想继续'];
const stageMap = {
  claim: { title: '领取今日限定留白卡', pill: '未开始' },
  front: { title: '我的今日留白', pill: '待留白' },
  offline: { title: '本期留白已开始', pill: '留白中' },
  summary: { title: '欢迎回来，今天的留白已经翻面', pill: '已完成' },
};

const activityOverview = document.querySelector('#activity-overview');
const appView = document.querySelector('#app-view');
const communityPanel = document.querySelector('#community-panel');
const albumPanel = document.querySelector('#album-panel');
const stageTitle = document.querySelector('#stage-title');
const stagePill = document.querySelector('#stage-pill');
const timeline = document.querySelector('#timeline');
const resetButton = document.querySelector('#reset-app');

function persist() {
  saveState(storage, state);
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function escapeHtml(value = '') {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderActivityOverview() {
  const { activity, currentCard } = state;
  activityOverview.innerHTML = `
    <article class="mini-stat">
      <span>本期</span>
      <strong>第 ${activity.issueNo.toString().padStart(3, '0')} 期</strong>
      <small>${activity.dateLabel}</small>
    </article>
    <article class="mini-stat">
      <span>共同人数</span>
      <strong>${activity.participantCount} 人</strong>
      <small>${activity.durationLabel}</small>
    </article>
    <article class="mini-stat">
      <span>当前卡片</span>
      <strong>${currentCard ? currentCard.leaveMode : '未领取'}</strong>
      <small>${currentCard ? '本地已保存' : '还没有开始'}</small>
    </article>
  `;
}

function renderTimeline(stage) {
  const items = [
    ['claim', '领取'],
    ['front', '生成卡片'],
    ['offline', '离线中'],
    ['summary', '翻面'],
  ];
  const activeIndex = items.findIndex(([key]) => key === stage);
  timeline.innerHTML = items
    .map(([key, label], index) => `
      <div class="timeline__item ${index <= activeIndex ? 'is-active' : ''}">
        <span>${index + 1}</span>
        <strong>${label}</strong>
      </div>
    `)
    .join('');
}

function renderClaimView() {
  appView.innerHTML = `
    <form class="flow-card" id="claim-form">
      <div class="soft-card soft-card--hero">
        <p class="eyebrow">今晚 21:00 - 22:00</p>
        <h4>和 ${state.activity.participantCount} 位朋友一起，把 1 小时留给自己。</h4>
        <p>这是今天的限定留白卡。活动中页面会退场，结束后才会翻面。</p>
      </div>

      <label class="field-block">
        <span>今晚你想怎么留白？</span>
        <div class="choice-grid">
          ${leaveModes
            .map(
              (mode, index) => `
              <label class="choice-pill ${index === 0 ? 'is-selected' : ''}">
                <input ${index === 0 ? 'checked' : ''} type="radio" name="leaveMode" value="${mode}" />
                <span>${mode}</span>
              </label>
            `,
            )
            .join('')}
        </div>
      </label>

      <label class="field-block">
        <span>开始前的一句话</span>
        <textarea name="preNote" rows="4" placeholder="比如：学习了一天，想安静读一会儿书。"></textarea>
      </label>

      <button class="soft-button soft-button--primary" type="submit">领取今日留白卡</button>
    </form>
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
    } catch (error) {
      window.alert('请先选择留白方式，并写一句开始前状态。');
    }
  });
}

function renderFrontView() {
  const card = state.currentCard;
  appView.innerHTML = `
    <div class="flow-card">
      <article class="live-card">
        <div class="live-card__moon">☾</div>
        <p class="card-badge">今日限定卡｜第 ${state.activity.issueNo.toString().padStart(3, '0')} 期</p>
        <h4>${state.activity.dateLabel}</h4>
        <p>和 ${state.activity.participantCount} 位朋友一起 ${state.activity.durationLabel}</p>
        <div class="meta-list">
          <div><span>我的留白方式</span><strong>${escapeHtml(card.leaveMode)}</strong></div>
          <div><span>开始前的我</span><strong>“${escapeHtml(card.preNote)}”</strong></div>
        </div>
      </article>
      <div class="action-row">
        <button class="soft-button soft-button--secondary" type="button" id="edit-card">重新填写</button>
        <button class="soft-button soft-button--primary" type="button" id="start-session">开始留白</button>
      </div>
    </div>
  `;

  document.querySelector('#edit-card').addEventListener('click', () => {
    state = resetForNextCard(state);
    persist();
    render();
  });
  document.querySelector('#start-session').addEventListener('click', () => {
    state = startSession(state);
    persist();
    render();
  });
}

function renderOfflineView() {
  const card = state.currentCard;
  appView.innerHTML = `
    <div class="flow-card">
      <div class="offline-panel">
        <p class="eyebrow">本期留白已开始</p>
        <h4>现在不用再看页面了。</h4>
        <p>请回到你的书、房间、路上，或者安静的自己。等这一小时过去，再回来翻面就好。</p>
        <div class="fade-card">
          <p class="card-badge">${state.activity.dateLabel}</p>
          <strong>${escapeHtml(card.leaveMode)}</strong>
          <small>卡片正在慢慢变白，提醒产品退场。</small>
        </div>
      </div>

      <form class="reflection-form" id="reflect-form">
        <label class="field-block">
          <span>这一小时，你做了什么？</span>
          <textarea name="postNote" rows="4" placeholder="比如：读了一会儿书，也整理了桌面。"></textarea>
        </label>

        <label class="field-block">
          <span>现在的感受</span>
          <div class="choice-grid">
            ${feelings
              .map(
                (feeling, index) => `
                  <label class="choice-pill ${index === 0 ? 'is-selected' : ''}">
                    <input ${index === 0 ? 'checked' : ''} type="radio" name="feeling" value="${feeling}" />
                    <span>${feeling}</span>
                  </label>
                `,
              )
              .join('')}
          </div>
        </label>

        <label class="toggle-line">
          <input type="checkbox" name="allowAnonymous" checked />
          <span>允许匿名用于“今天的大家”总结</span>
        </label>

        <button class="soft-button soft-button--primary" type="submit">完成今日留白卡</button>
      </form>
    </div>
  `;

  const form = document.querySelector('#reflect-form');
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
      render();
    } catch (error) {
      window.alert('回来以后，至少写下一句这一小时做了什么。');
    }
  });
}

function renderSummaryView() {
  const card = state.currentCard;
  const summary = card.summary || buildCommunitySummary(state.communityEntries);
  appView.innerHTML = `
    <div class="flow-card">
      <div class="summary-layout">
        <article class="summary-card summary-card--frontdone">
          <p class="card-badge">我的留白卡</p>
          <h4>${escapeHtml(card.leaveMode)}</h4>
          <p>开始前：${escapeHtml(card.preNote)}</p>
          <p>结束后：${escapeHtml(card.postNote)}</p>
          <div class="meta-row">
            <span>${escapeHtml(card.feeling)}</span>
            <span>${formatDate(card.completedAt)}</span>
          </div>
        </article>

        <article class="summary-card">
          <p class="card-badge">今天的大家</p>
          <h4>${summary.participantCount} 位朋友一起完成了 1 小时留白</h4>
          <p>${escapeHtml(summary.blurb)}</p>
          <ul>
            ${summary.highlights.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
          </ul>
        </article>
      </div>
      <div class="action-row">
        <button class="soft-button soft-button--secondary" id="save-copy" type="button">这张卡已自动收藏</button>
        <button class="soft-button soft-button--primary" id="new-card" type="button">开始下一张留白卡</button>
      </div>
    </div>
  `;

  document.querySelector('#save-copy').addEventListener('click', () => {
    window.alert('已经自动收藏到右侧卡册了。');
  });
  document.querySelector('#new-card').addEventListener('click', () => {
    state = resetForNextCard(state);
    persist();
    render();
  });
}

function renderCommunityPanel() {
  const summary = buildCommunitySummary(state.communityEntries);
  const modeItems = Object.entries(summary.modeCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([mode, count]) => `<li><span>${mode}</span><strong>${count} 次</strong></li>`)
    .join('');

  communityPanel.innerHTML = `
    <div class="community-box">
      <p>${escapeHtml(summary.blurb)}</p>
      <div class="community-columns">
        <div>
          <span class="mini-title">大家都在做什么</span>
          <ul class="metric-list">${modeItems}</ul>
        </div>
        <div>
          <span class="mini-title">匿名片段</span>
          <ul class="quote-list">
            ${summary.highlights.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
          </ul>
        </div>
      </div>
    </div>
  `;
}

function renderAlbumPanel() {
  if (!state.album.length) {
    albumPanel.innerHTML = `
      <div class="empty-state">
        <p>你还没有翻面完成的卡。</p>
        <small>完成第一张后，这里会自动保存你的留白卡册。</small>
      </div>
    `;
    return;
  }

  albumPanel.innerHTML = `
    <div class="album-list">
      ${state.album
        .map(
          (card, index) => `
            <article class="album-card">
              <div>
                <p class="card-badge">第 ${(state.activity.issueNo - index).toString().padStart(3, '0')} 期</p>
                <h4>${escapeHtml(card.leaveMode)}</h4>
              </div>
              <p>${escapeHtml(card.postNote)}</p>
              <div class="meta-row">
                <span>${escapeHtml(card.feeling)}</span>
                <span>${formatDate(card.completedAt)}</span>
              </div>
            </article>
          `,
        )
        .join('')}
    </div>
  `;
}

function renderMainView() {
  const stage = deriveCurrentStage(state);
  stageTitle.textContent = stageMap[stage].title;
  stagePill.textContent = stageMap[stage].pill;
  renderTimeline(stage);

  if (stage === 'claim') renderClaimView();
  if (stage === 'front') renderFrontView();
  if (stage === 'offline') renderOfflineView();
  if (stage === 'summary') renderSummaryView();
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

function render() {
  renderActivityOverview();
  renderMainView();
  renderCommunityPanel();
  renderAlbumPanel();
}

resetButton.addEventListener('click', () => {
  state = createInitialState();
  persist();
  render();
});

render();
