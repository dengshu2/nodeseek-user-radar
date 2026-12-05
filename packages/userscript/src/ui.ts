import type { L1Analysis, PostContext, RssUserRecord } from './types';

declare function GM_addStyle(css: string): void;

export function injectStyles(): void {
  GM_addStyle(`
    @keyframes nsr-fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    /* 统一同行微胶囊组：直接内联在 .author-info 右侧，零垂直高度增加，零页面抖动 */
    .nsr-cluster {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px;
      margin-left: 6px;
      vertical-align: middle;
      animation: nsr-fade-in 0.16s ease-out;
    }

    /* 数据与标签共享完全一致的几何尺寸、圆角、边框与字体排版 */
    .nsr-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      height: 19px;
      padding: 0 6px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 500;
      line-height: 1;
      letter-spacing: 0.01em;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      cursor: pointer;
      user-select: none;
      box-sizing: border-box;
      border: 1px solid rgba(15, 23, 42, 0.09);
      background: rgba(15, 23, 42, 0.035);
      color: #475569;
      transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
    }
    .nsr-chip:hover {
      background: rgba(15, 23, 42, 0.07);
      border-color: rgba(15, 23, 42, 0.16);
      color: #0f172a;
    }
    .dark-layout .nsr-chip {
      border-color: rgba(255, 255, 255, 0.09);
      background: rgba(255, 255, 255, 0.045);
      color: #9ca3af;
    }
    .dark-layout .nsr-chip:hover {
      background: rgba(255, 255, 255, 0.09);
      border-color: rgba(255, 255, 255, 0.18);
      color: #e5e7eb;
    }

    .nsr-chip-lv {
      font-weight: 600;
      color: #334155;
    }
    .dark-layout .nsr-chip-lv {
      color: #cbd5e1;
    }
    .nsr-chip-sep {
      opacity: 0.35;
      margin: 0 -1px;
    }

    /* 极简状态圆点：克制区分语义，不破坏整体统一质感 */
    .nsr-dot {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      flex-shrink: 0;
      display: inline-block;
    }

    .nsr-chip--positive {
      background: rgba(16, 185, 129, 0.07);
      border-color: rgba(16, 185, 129, 0.22);
      color: #047857;
    }
    .nsr-chip--positive .nsr-dot { background: #10b981; }
    .nsr-chip--positive:hover {
      background: rgba(16, 185, 129, 0.13);
      border-color: rgba(16, 185, 129, 0.36);
      color: #065f46;
    }
    .dark-layout .nsr-chip--positive {
      background: rgba(16, 185, 129, 0.1);
      border-color: rgba(16, 185, 129, 0.24);
      color: #6ee7b7;
    }
    .dark-layout .nsr-chip--positive .nsr-dot { background: #34d399; }

    .nsr-chip--info {
      background: rgba(14, 165, 233, 0.07);
      border-color: rgba(14, 165, 233, 0.22);
      color: #0369a1;
    }
    .nsr-chip--info .nsr-dot { background: #0ea5e9; }
    .nsr-chip--info:hover {
      background: rgba(14, 165, 233, 0.13);
      border-color: rgba(14, 165, 233, 0.36);
      color: #075985;
    }
    .dark-layout .nsr-chip--info {
      background: rgba(56, 189, 248, 0.1);
      border-color: rgba(56, 189, 248, 0.24);
      color: #7dd3fc;
    }
    .dark-layout .nsr-chip--info .nsr-dot { background: #38bdf8; }

    .nsr-chip--medium {
      background: rgba(245, 158, 11, 0.08);
      border-color: rgba(245, 158, 11, 0.24);
      color: #b45309;
    }
    .nsr-chip--medium .nsr-dot { background: #f59e0b; }
    .nsr-chip--medium:hover {
      background: rgba(245, 158, 11, 0.15);
      border-color: rgba(245, 158, 11, 0.38);
      color: #92400e;
    }
    .dark-layout .nsr-chip--medium {
      background: rgba(245, 158, 11, 0.11);
      border-color: rgba(245, 158, 11, 0.26);
      color: #fcd34d;
    }
    .dark-layout .nsr-chip--medium .nsr-dot { background: #fbbf24; }

    .nsr-chip--high {
      background: rgba(225, 29, 72, 0.075);
      border-color: rgba(225, 29, 72, 0.24);
      color: #be123c;
    }
    .nsr-chip--high .nsr-dot { background: #e11d48; }
    .nsr-chip--high:hover {
      background: rgba(225, 29, 72, 0.14);
      border-color: rgba(225, 29, 72, 0.38);
      color: #9f1239;
    }
    .dark-layout .nsr-chip--high {
      background: rgba(244, 63, 94, 0.12);
      border-color: rgba(244, 63, 94, 0.28);
      color: #fda4af;
    }
    .dark-layout .nsr-chip--high .nsr-dot { background: #fb7185; }

    /* 楼主客观提示横幅：更轻盈克制，统一细边框风格 */
    .nsr-banner {
      margin: 8px 0 12px;
      padding: 10px 13px;
      border-radius: 6px;
      font-size: 12.5px;
      line-height: 1.6;
      border: 1px solid rgba(15, 23, 42, 0.08);
      border-left-width: 3px;
      box-sizing: border-box;
      animation: nsr-fade-in 0.18s ease-out;
    }
    .nsr-banner--high { background: rgba(225, 29, 72, 0.045); border-left-color: #e11d48; color: #881337; }
    .nsr-banner--medium { background: rgba(245, 158, 11, 0.06); border-left-color: #f59e0b; color: #78350f; }
    .nsr-banner--info { background: rgba(14, 165, 233, 0.05); border-left-color: #0ea5e9; color: #0c4a6e; }
    .dark-layout .nsr-banner { border-color: rgba(255, 255, 255, 0.08); }
    .dark-layout .nsr-banner--high { background: rgba(244, 63, 94, 0.09); border-left-color: #fb7185; color: #fecdd3; }
    .dark-layout .nsr-banner--medium { background: rgba(245, 158, 11, 0.09); border-left-color: #fbbf24; color: #fde68a; }
    .dark-layout .nsr-banner--info { background: rgba(56, 189, 248, 0.09); border-left-color: #38bdf8; color: #bae6fd; }
    .nsr-banner-title { font-weight: 600; font-size: 12px; opacity: 0.88; margin-bottom: 4px; }
    .nsr-banner-meta { font-size: 11px; opacity: 0.7; margin-top: 5px; }
    .nsr-banner a { color: inherit; text-decoration: underline; text-underline-offset: 2px; }

    .nsr-review-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 4px 10px;
      margin: 8px 0 10px;
      padding: 8px 12px;
      border-radius: 6px;
      background: rgba(14, 165, 233, 0.055);
      border: 1px solid rgba(14, 165, 233, 0.2);
      color: #0369a1;
      font-size: 12px;
      line-height: 1.5;
      animation: nsr-fade-in 0.18s ease-out;
    }
    .dark-layout .nsr-review-bar {
      background: rgba(56, 189, 248, 0.08);
      border-color: rgba(56, 189, 248, 0.22);
      color: #bae6fd;
    }
    .nsr-review-bar a { color: inherit; text-decoration: underline; text-underline-offset: 2px; }
    .nsr-review-sep { opacity: 0.45; }

    /* 详情浮层 */
    .nsr-popover {
      position: fixed;
      z-index: 99999;
      width: 344px;
      max-width: calc(100vw - 24px);
      max-height: calc(100vh - 24px);
      overflow-y: auto;
      padding: 14px 16px;
      border-radius: 10px;
      background: #ffffff;
      color: #1e293b;
      border: 1px solid rgba(15, 23, 42, 0.1);
      box-shadow: 0 14px 36px rgba(15, 23, 42, 0.16);
      font-size: 12px;
      line-height: 1.55;
      animation: nsr-fade-in 0.12s ease-out;
    }
    .dark-layout .nsr-popover {
      background: #181c22;
      color: #e2e8f0;
      border-color: rgba(255, 255, 255, 0.11);
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.55);
    }
    .nsr-popover-head {
      font-weight: 600;
      font-size: 13px;
      margin-bottom: 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .nsr-popover-close { cursor: pointer; opacity: 0.5; padding: 2px 6px; border-radius: 4px; }
    .nsr-popover-close:hover { opacity: 1; background: rgba(148, 163, 184, 0.16); }
    .nsr-pop-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 6px;
      margin-bottom: 8px;
    }
    .nsr-pop-cell {
      padding: 6px 4px;
      border-radius: 6px;
      background: rgba(148, 163, 184, 0.08);
      text-align: center;
    }
    .nsr-pop-cell-k { font-size: 10.5px; opacity: 0.65; display: block; }
    .nsr-pop-cell-v { font-size: 12px; font-weight: 600; display: block; margin-top: 2px; font-variant-numeric: tabular-nums; }
    .nsr-pop-tags { display: flex; flex-wrap: wrap; gap: 4px; margin: 6px 0 8px; }
    .nsr-popover-sec { margin-top: 8px; padding-top: 8px; border-top: 1px solid rgba(148, 163, 184, 0.16); }
    .nsr-popover-note { margin-top: 8px; padding-top: 6px; border-top: 1px dashed rgba(148, 163, 184, 0.18); font-size: 11px; opacity: 0.65; }
    .nsr-popover a { color: #0284c7; text-decoration: underline; text-underline-offset: 2px; }
    .dark-layout .nsr-popover a { color: #38bdf8; }
  `);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safePostId(id: number): number {
  const n = Math.trunc(Number(id));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function formatCompactNum(n: number): string {
  if (n >= 10000) return `${(n / 10000).toFixed(1)}w`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

function formatTradeLine(l2: RssUserRecord): string {
  const t180 = Number(l2.t180 || 0);
  const s180 = Number(l2.s180 || 0);
  const b180 = Number(l2.b180 || 0);
  const a180 = Number(l2.a180 || 0);
  const pct = a180 ? Math.round((t180 / a180) * 100) : 0;
  if (t180 === 0) return `近 180 天交易帖 0`;
  if (s180 === 0 && b180 === 0) {
    return `近 180 天交易帖 ${t180}（占同期 ${pct}%）`;
  }
  return `近 180 天交易帖 ${t180}（出 ${s180} / 收 ${b180}，占同期 ${pct}%）`;
}

function tradeDirText(dir?: 'sell' | 'buy' | 'both'): string {
  if (dir === 'sell') return '·偏出';
  if (dir === 'buy') return '·偏收';
  if (dir === 'both') return '·双边';
  return '';
}

interface PillSpec {
  text: string;
  tone: 'positive' | 'info' | 'medium' | 'high';
}

function collectPills(l1: L1Analysis | null, l2: RssUserRecord | null): PillSpec[] {
  const pills: PillSpec[] = [];
  const isAdmin = Boolean(l1?.isAdmin);
  const hasExpose = !isAdmin && Boolean(l2?.exp && l2.exp.length > 0);

  // 1. 曝光板提及（最高优先级，中性措辞；管理员自动豁免）
  if (hasExpose) {
    pills.push({ text: `曝光提及(${l2!.exp!.length})`, tone: 'high' });
  }

  // 2. L1 成长较快（管理员与注册满 240 天老号已豁免）
  if (l1 && l1.severity === 'high') {
    pills.push({ text: '成长较快', tone: 'high' });
  } else if (l1 && l1.severity === 'medium') {
    pills.push({ text: '成长偏快', tone: 'medium' });
  }

  // 3. 官方推广 / 交易高频（中性画像）
  if (l2?.tags.includes('official_promo')) {
    pills.push({ text: '官方推广', tone: 'info' });
  } else if (l2?.tags.includes('high_freq_trade')) {
    pills.push({ text: `交易高频${tradeDirText(l2.tdir)}`, tone: 'info' });
  }

  // 4. 正向标签（若有曝光板提及，不展示“长期活跃”免产生安全误导）
  if (l2?.tags.includes('content_creator')) {
    pills.push({ text: '测评/技术', tone: 'positive' });
  }
  if (l2?.tags.includes('giveaway_sharer')) {
    pills.push({ text: '福利分享', tone: 'positive' });
  }
  if (!hasExpose && l2?.tags.includes('stable_active')) {
    pills.push({ text: '长期活跃', tone: 'positive' });
  }

  return pills;
}

let activePopover: HTMLElement | null = null;
function closePopover(): void {
  if (activePopover) {
    activePopover.remove();
    activePopover = null;
  }
}

document.addEventListener('click', (e) => {
  if (activePopover && !activePopover.contains(e.target as Node)) {
    closePopover();
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && activePopover) closePopover();
});

function openDetailPopover(
  anchor: HTMLElement,
  username: string,
  l1: L1Analysis | null,
  l2: RssUserRecord | null
): void {
  closePopover();
  const pop = document.createElement('div');
  pop.className = 'nsr-popover';

  const allPills = collectPills(l1, l2);
  const pillsHtml = allPills.length
    ? `<div class="nsr-pop-tags">${allPills
        .map(
          (p) =>
            `<span class="nsr-chip nsr-chip--${p.tone}"><i class="nsr-dot"></i>${escapeHtml(p.text)}</span>`
        )
        .join('')}</div>`
    : '';

  const sections: string[] = [];
  if (l1) {
    sections.push(`
      <div class="nsr-pop-grid">
        <div class="nsr-pop-cell"><span class="nsr-pop-cell-k">等级</span><span class="nsr-pop-cell-v">Lv.${l1.rank}</span></div>
        <div class="nsr-pop-cell"><span class="nsr-pop-cell-k">注册天数</span><span class="nsr-pop-cell-v">${l1.joinDays ?? '?'} 天</span></div>
        <div class="nsr-pop-cell"><span class="nsr-pop-cell-k">鸡腿</span><span class="nsr-pop-cell-v">${l1.coin}</span></div>
        <div class="nsr-pop-cell"><span class="nsr-pop-cell-k">日均净增</span><span class="nsr-pop-cell-v">${l1.netCoinPerDay.toFixed(1)}/天</span></div>
        <div class="nsr-pop-cell"><span class="nsr-pop-cell-k">星辰</span><span class="nsr-pop-cell-v">${l1.stardust}</span></div>
        <div class="nsr-pop-cell"><span class="nsr-pop-cell-k">主题</span><span class="nsr-pop-cell-v">${l1.nPost}</span></div>
        <div class="nsr-pop-cell"><span class="nsr-pop-cell-k">评论</span><span class="nsr-pop-cell-v">${l1.nComment}</span></div>
        <div class="nsr-pop-cell"><span class="nsr-pop-cell-k">粉丝/关注</span><span class="nsr-pop-cell-v">${l1.fans}/${l1.follows}</span></div>
      </div>
      ${l1.reasons.length ? `<div>说明：${escapeHtml(l1.reasons.join('；'))}</div>` : ''}
    `);
  }

  if (l2) {
    const tp = Number(l2.tp || 0);
    const am = Number(l2.am || 0);
    const rv = Number(l2.rv || 0);
    const tc = Number(l2.tc || 0);
    const gw = Number(l2.gw || 0);
    const gap = Number(l2.gap || 0);
    const p30 = Number(l2.p30 || 0);
    const rssLines: string[] = [
      `<div><strong>公开 RSS 归档（2026-02-05 起）</strong></div>`,
      `<div>归档公开帖 ${tp} · 活跃 ${am} 个月 · 测评 ${rv} / 技术 ${tc} / 福利 ${gw}</div>`,
      `<div>${formatTradeLine(l2)}</div>`,
    ];
    if (gap >= 90 && p30 > 0) {
      rssLines.push(
        `<div style="opacity:.78;">近 30 天发帖前静默 ${gap} 天，近 30 天新增 ${p30} 帖（不含权限帖与回帖）</div>`
      );
    }
    if (!l1?.isAdmin && l2.exp && l2.exp.length > 0) {
      const links = l2.exp
        .map(
          (item) =>
            `<div>• <a href="/post-${safePostId(item.id)}-1" target="_blank" rel="noopener">[${escapeHtml(item.d)}] ${escapeHtml(item.t)}</a></div>`
        )
        .join('');
      rssLines.push(
        `<div style="margin-top:4px;"><strong>曝光板提及（含纠纷/澄清/误提及，请自行核实）：</strong>${links}</div>`
      );
    }
    if (l2.rr && l2.rr.length > 0) {
      const links = l2.rr
        .map(
          (item) =>
            `<div>• <a href="/post-${safePostId(item.id)}-1" target="_blank" rel="noopener">[${escapeHtml(item.d)}] ${escapeHtml(item.t)}</a></div>`
        )
        .join('');
      rssLines.push(`<div style="margin-top:4px;"><strong>近 30 天公开测评：</strong>${links}</div>`);
    }
    sections.push(`<div class="nsr-popover-sec">${rssLines.join('')}</div>`);
  } else {
    sections.push(
      `<div class="nsr-popover-sec">暂无公开 RSS 主题帖归档（可能为纯本地模式，或该用户主要以回帖为主）。</div>`
    );
  }

  pop.innerHTML = `
    <div class="nsr-popover-head">
      <span>${escapeHtml(username)} · 统计详情</span>
      <span class="nsr-popover-close" title="关闭">✕</span>
    </div>
    ${pillsHtml}
    ${sections.join('')}
    <div class="nsr-popover-note">
      * L2 仅统计 2026-02-05 起进入公开 RSS 的主题帖（不含权限/私有帖及回帖），仅供浏览参考，不构成任何信用担保或负面定性。
    </div>
  `;

  pop.querySelector('.nsr-popover-close')?.addEventListener('click', closePopover);
  document.body.appendChild(pop);

  const rect = anchor.getBoundingClientRect();
  const top = Math.min(window.innerHeight - pop.offsetHeight - 12, rect.bottom + 6);
  const left = Math.min(window.innerWidth - pop.offsetWidth - 12, Math.max(12, rect.left));
  pop.style.top = `${Math.max(12, top)}px`;
  pop.style.left = `${left}px`;
  activePopover = pop;
}

export function renderInlineBadges(
  linkEl: HTMLElement,
  username: string,
  l1: L1Analysis | null,
  l2: RssUserRecord | null,
  showStatsChip: boolean
): void {
  const authorInfo = linkEl.closest('.author-info') as HTMLElement | null;
  if (!authorInfo) return;

  const pills = collectPills(l1, l2);
  if ((!showStatsChip || !l1) && pills.length === 0) return;

  let cluster = authorInfo.querySelector<HTMLElement>(':scope > .nsr-cluster');
  if (!cluster) {
    cluster = document.createElement('span');
    cluster.className = 'nsr-cluster';
    authorInfo.appendChild(cluster);
  } else {
    cluster.textContent = '';
  }

  const handleClick = (ev: MouseEvent) => {
    ev.stopPropagation();
    openDetailPopover(ev.currentTarget as HTMLElement, username, l1, l2);
  };

  // 1. 精简数据芯片（与标签完全一致的 19px 高度、4px 圆角与细边框）
  if (showStatsChip && l1) {
    const metaChip = document.createElement('span');
    metaChip.className = 'nsr-chip';
    metaChip.innerHTML = [
      `<span class="nsr-chip-lv">Lv.${l1.rank}</span>`,
      `<span class="nsr-chip-sep">·</span>`,
      `<span>${l1.joinDays ?? '?'}天</span>`,
      `<span class="nsr-chip-sep">·</span>`,
      `<span>${formatCompactNum(l1.coin)}鸡腿</span>`,
    ].join('');
    metaChip.title = '点击查看完整 8 项资料与公开 RSS 统计';
    metaChip.addEventListener('click', handleClick);
    cluster.appendChild(metaChip);
  }

  // 2. 同行最多展示 2 个最高优先级微标签，超出部分收进点击浮层，保持版面克制简洁
  const visiblePills = pills.slice(0, 2);
  for (const p of visiblePills) {
    const el = document.createElement('span');
    el.className = `nsr-chip nsr-chip--${p.tone}`;
    el.innerHTML = `<i class="nsr-dot"></i><span>${escapeHtml(p.text)}</span>`;
    el.title = '点击查看统计口径与证据链详情';
    el.addEventListener('click', handleClick);
    cluster.appendChild(el);
  }

  if (pills.length > 2) {
    const moreChip = document.createElement('span');
    moreChip.className = 'nsr-chip';
    moreChip.textContent = `+${pills.length - 2}`;
    moreChip.title = `还有 ${pills.length - 2} 项标签，点击查看全部`;
    moreChip.addEventListener('click', handleClick);
    cluster.appendChild(moreChip);
  }
}

export function renderOpBanners(
  metaInfo: HTMLElement,
  l1: L1Analysis | null,
  l2: RssUserRecord | null,
  postCtx: PostContext
): void {
  if (document.querySelector('.nsr-banner, .nsr-review-bar')) return;

  const postContainer =
    metaInfo.closest('.nsk-post') || metaInfo.closest('article') || metaInfo.parentElement;
  if (!postContainer) return;
  const contentAnchor =
    postContainer.querySelector('.post-content, article.post-content, .content') || metaInfo;

  const insertBeforeContent = (node: HTMLElement) => {
    if (contentAnchor === metaInfo) metaInfo.after(node);
    else contentAnchor.before(node);
  };

  // A. 纯正向/便捷胶囊：交易帖附作者近 30 天测评直达（与风险警示彻底解耦）
  if ((postCtx.isTradeBoard || postCtx.isSellIntent) && l2?.rr && l2.rr.length > 0) {
    const bar = document.createElement('div');
    bar.className = 'nsr-review-bar';
    const links = l2.rr
      .map(
        (r) =>
          `<a href="/post-${safePostId(r.id)}-1" target="_blank" rel="noopener">[${escapeHtml(r.d)}] ${escapeHtml(r.t)}</a>`
      )
      .join('<span class="nsr-review-sep">｜</span>');
    bar.innerHTML = `<span><strong>附：作者近期公开测评</strong>（便捷参考）：</span>${links}`;
    insertBeforeContent(bar);
  }

  // B. 客观提示横幅（仅限交易区/出售帖，避免在日常/技术区给误提及账号刷屏；管理员与已结单/收购帖不弹冗余横幅）
  const alerts: string[] = [];
  let tone: 'high' | 'medium' | 'info' = 'info';
  const isTradeContext = postCtx.isTradeBoard || postCtx.isSellIntent;

  if (isTradeContext && !l1?.isAdmin && l2?.exp && l2.exp.length > 0) {
    tone = 'high';
    const links = l2.exp
      .slice(0, 2)
      .map(
        (e) =>
          `<a href="/post-${safePostId(e.id)}-1" target="_blank" rel="noopener">[${escapeHtml(e.d)}] ${escapeHtml(e.t)}</a>`
      )
      .join(' ｜ ');
    alerts.push(
      `<strong>曝光板有提及（近 365 天，展示 ${l2.exp.length} 帖）</strong>：${links}（含纠纷、澄清或误提及，请点击原帖自行核实）`
    );
  }

  const isFast = l1 && !l1.isAdmin && l1.severity !== 'normal';

  if (isTradeContext && isFast && !postCtx.isBuyIntent && !postCtx.isClosedTrade) {
    if (l1.severity === 'high') tone = 'high';
    else if (tone !== 'high') tone = 'medium';
    alerts.push(
      `<strong>交易辅助提醒</strong>：Lv.${l1.rank} / 注册 ${l1.joinDays} 天 / 日均净增 ${l1.netCoinPerDay.toFixed(1)} 鸡腿。建议点进主页核查历史发帖，大额交易优先走官方认证中介。`
    );
  }

  if (alerts.length === 0) return;

  const banner = document.createElement('div');
  banner.className = `nsr-banner nsr-banner--${tone}`;
  banner.innerHTML = `
    <div class="nsr-banner-title">NodeSeek User Radar · 客观数据提示</div>
    ${alerts.map((a) => `<div>${a}</div>`).join('')}
    <div class="nsr-banner-meta">注：L2 仅统计 2026-02-05 起进入公开 RSS 的主题帖（不含权限/私有帖及回帖），仅供参考，不构成信用担保或负面定性。</div>
  `;
  insertBeforeContent(banner);
}
