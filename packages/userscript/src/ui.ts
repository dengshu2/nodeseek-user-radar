import type { L1Analysis, PostContext, RssUserRecord } from './types';

declare function GM_addStyle(css: string): void;

export function injectStyles(): void {
  GM_addStyle(`
    @keyframes nsr-fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    /* 原生无框元信息行：直接融入 .content-info（时间/版块行末尾），零边框零底色，彻底无感不抢戏 */
    .nsr-meta {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 5px;
      margin-left: 8px;
      font-size: 11px;
      font-weight: 400;
      line-height: 1.4;
      color: inherit;
      opacity: 0.78;
      font-variant-numeric: tabular-nums;
      cursor: pointer;
      user-select: none;
      transition: opacity 0.14s ease;
    }
    .nsr-meta:hover {
      opacity: 1;
    }
    .nsr-meta-item {
      display: inline-flex;
      align-items: center;
      gap: 3.5px;
      white-space: nowrap;
    }
    .nsr-meta:hover .nsr-meta-stats {
      text-decoration: underline;
      text-underline-offset: 2px;
    }
    .nsr-meta-sep {
      opacity: 0.42;
      user-select: none;
    }
    .nsr-meta-item--high {
      color: #be123c;
      opacity: 0.95;
    }
    .dark-layout .nsr-meta-item--high {
      color: #fda4af;
      opacity: 0.95;
    }

    /* 仅靠 4.5px 低饱和微点区分语义 */
    .nsr-dot {
      width: 4.5px;
      height: 4.5px;
      border-radius: 50%;
      flex-shrink: 0;
      display: inline-block;
    }
    .nsr-dot--positive { background: #10b981; opacity: 0.7; }
    .nsr-dot--info { background: #0ea5e9; opacity: 0.72; }
    .nsr-dot--warn { background: #d97706; opacity: 0.78; }
    .nsr-dot--high { background: #e11d48; opacity: 0.88; }
    .dark-layout .nsr-dot--positive { background: #34d399; opacity: 0.68; }
    .dark-layout .nsr-dot--info { background: #38bdf8; opacity: 0.72; }
    .dark-layout .nsr-dot--warn { background: #fbbf24; opacity: 0.78; }
    .dark-layout .nsr-dot--high { background: #fb7185; opacity: 0.88; }

    /* 详情浮层内的小胶囊（仅在主动点击展开时出现） */
    .nsr-pop-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      height: 20px;
      padding: 0 7px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 500;
      border: 1px solid rgba(15, 23, 42, 0.1);
      background: rgba(15, 23, 42, 0.04);
      color: #475569;
    }
    .dark-layout .nsr-pop-chip {
      border-color: rgba(255, 255, 255, 0.1);
      background: rgba(255, 255, 255, 0.05);
      color: #cbd5e1;
    }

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

function tradeDirText(dir?: 'sell' | 'buy' | 'both'): string {
  if (dir === 'sell') return '·偏出';
  if (dir === 'buy') return '·偏收';
  if (dir === 'both') return '·双边';
  return '';
}

interface PillSpec {
  text: string;
  tone: 'positive' | 'info' | 'warn' | 'high';
}

function collectPills(
  l1: L1Analysis | null,
  l2: RssUserRecord | null,
  postCtx?: PostContext
): PillSpec[] {
  const pills: PillSpec[] = [];
  const isAdmin = Boolean(l1?.isAdmin);
  const hasExpose = !isAdmin && Boolean(l2?.exp && l2.exp.length > 0);
  const isTradeContext = postCtx ? postCtx.isTradeBoard || postCtx.isSellIntent : true;
  const allowFastInline = postCtx
    ? isTradeContext && !postCtx.isBuyIntent && !postCtx.isClosedTrade
    : true;

  // 1. 曝光板提及（最高优先级，中性措辞；管理员自动豁免）
  if (hasExpose) {
    pills.push({ text: `曝光提及(${l2!.exp!.length})`, tone: 'high' });
  }

  // 2. L1 成长较快（仅在交易/拼车区未结单出售/发车帖内联展示，采用温和琥珀微点+中性灰字，红色仅留给曝光提及）
  if (allowFastInline && l1 && l1.severity === 'fast') {
    pills.push({ text: '成长较快', tone: 'warn' });
  }

  // 3. 交易高频（仅在交易/拼车场景内联展示，日常刷帖更清爽）
  if (isTradeContext && l2?.tags.includes('high_freq_trade')) {
    pills.push({ text: `交易高频${tradeDirText(l2.tdir)}`, tone: 'info' });
  }

  // 4. 正向标签（若有曝光板提及，不展示“长期活跃”免产生安全误导）
  if (l2?.tags.includes('content_creator')) {
    pills.push({ text: '测评/技术', tone: 'positive' });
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
            `<span class="nsr-pop-chip"><i class="nsr-dot nsr-dot--${p.tone}"></i>${escapeHtml(p.text)}</span>`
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
    const am = Number(l2.am || 0);
    const rv = Number(l2.rv || 0);
    const tc = Number(l2.tc || 0);
    const t180 = Number(l2.t180 || 0);
    const a180 = Number(l2.a180 || 0);
    const pct180 = a180 ? Math.round((t180 / a180) * 100) : 0;

    const summaryParts: string[] = [];
    if (am > 0) summaryParts.push(`跨 ${am} 个月有公开主题帖`);
    if (t180 > 0) summaryParts.push(`近半年发过 ${t180} 篇交易帖（占同期 ${pct180}%）`);

    const contribParts: string[] = [];
    if (rv > 0) contribParts.push(`测评 ${rv} 篇`);
    if (tc > 0) contribParts.push(`技术 ${tc} 篇`);
    if (contribParts.length > 0) {
      summaryParts.push(`内容贡献：${contribParts.join(' · ')}`);
    }

    const rssLines: string[] = [`<div><strong>近期公开动态</strong></div>`];
    if (summaryParts.length > 0) {
      for (const line of summaryParts) {
        rssLines.push(`<div>· ${line}</div>`);
      }
    } else {
      rssLines.push(`<div style="opacity:.78;">近期公开主题帖较少（以日常浏览或回帖为主）</div>`);
    }

    if (!l1?.isAdmin && l2.exp && l2.exp.length > 0) {
      const links = l2.exp
        .map(
          (item) =>
            `<div>· <a href="/post-${safePostId(item.id)}-1" target="_blank" rel="noopener">[${escapeHtml(item.d)}] ${escapeHtml(item.t)}</a></div>`
        )
        .join('');
      rssLines.push(
        `<div style="margin-top:6px;"><strong>曝光板提及（含纠纷/澄清/误提及，请核实）：</strong>${links}</div>`
      );
    }
    sections.push(`<div class="nsr-popover-sec">${rssLines.join('')}</div>`);
  } else {
    sections.push(
      `<div class="nsr-popover-sec" style="opacity:.78;">暂无近期公开主题帖记录（可能为纯本地模式，或平时以回帖为主）。</div>`
    );
  }

  pop.innerHTML = `
    <div class="nsr-popover-head">
      <span>${escapeHtml(username)} · 公开资料</span>
      <span class="nsr-popover-close" title="关闭">✕</span>
    </div>
    ${pillsHtml}
    ${sections.join('')}
    <div class="nsr-popover-note">
      * 仅统计近阶段公开主题帖（不含回帖与权限帖），仅供浏览参考，不构成信用担保或负面定性。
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
  postCtx: PostContext,
  showStatsChip: boolean
): void {
  const metaInfo = linkEl.closest('.nsk-content-meta-info') as HTMLElement | null;
  if (!metaInfo) return;

  // 优先融入第二行 .content-info（时间/版块元信息行），无边框无底色，彻底零视觉干扰
  const host =
    (metaInfo.querySelector('.content-info') as HTMLElement | null) ||
    (linkEl.closest('.author-info') as HTMLElement | null);
  if (!host) return;

  const pills = collectPills(l1, l2, postCtx);
  if ((!showStatsChip || !l1) && pills.length === 0) return;

  let container = host.querySelector<HTMLElement>(':scope > .nsr-meta');
  if (!container) {
    container = document.createElement('span');
    container.className = 'nsr-meta';
    container.title = '点击查看公开资料与近期动态';
    host.appendChild(container);
  } else {
    container.textContent = '';
  }

  container.onclick = (ev: MouseEvent) => {
    ev.stopPropagation();
    openDetailPopover(container!, username, l1, l2);
  };

  let hasPrev = false;
  const appendSep = () => {
    if (!hasPrev) {
      hasPrev = true;
      return;
    }
    const sep = document.createElement('span');
    sep.className = 'nsr-meta-sep';
    sep.textContent = '·';
    container!.appendChild(sep);
  };

  if (showStatsChip && l1) {
    appendSep();
    const statsEl = document.createElement('span');
    statsEl.className = 'nsr-meta-item nsr-meta-stats';
    statsEl.textContent = `Lv.${l1.rank} · ${l1.joinDays ?? '?'}天 · ${formatCompactNum(l1.coin)}鸡腿`;
    container.appendChild(statsEl);
  }

  const visiblePills = pills.slice(0, 2);
  for (const p of visiblePills) {
    appendSep();
    const el = document.createElement('span');
    el.className = `nsr-meta-item${p.tone === 'high' ? ' nsr-meta-item--high' : ''}`;
    el.innerHTML = `<i class="nsr-dot nsr-dot--${p.tone}"></i><span>${escapeHtml(p.text)}</span>`;
    container.appendChild(el);
  }

  if (pills.length > 2) {
    appendSep();
    const more = document.createElement('span');
    more.className = 'nsr-meta-item';
    more.textContent = `+${pills.length - 2}`;
    container.appendChild(more);
  }
}

export function renderOpBanners(
  metaInfo: HTMLElement,
  l1: L1Analysis | null,
  l2: RssUserRecord | null,
  postCtx: PostContext
): void {
  if (document.querySelector('.nsr-banner')) return;

  const postContainer =
    metaInfo.closest('.nsk-post') || metaInfo.closest('article') || metaInfo.parentElement;
  if (!postContainer) return;
  const contentAnchor =
    postContainer.querySelector('.post-content, article.post-content, .content') || metaInfo;

  const insertBeforeContent = (node: HTMLElement) => {
    if (contentAnchor === metaInfo) metaInfo.after(node);
    else contentAnchor.before(node);
  };

  // 客观提示横幅（仅限交易区/拼车区/出售帖，避免在日常/技术区刷屏；管理员与已结单/收购帖不弹冗余横幅）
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

  const isFast = l1 && !l1.isAdmin && l1.severity === 'fast';

  if (isTradeContext && isFast && !postCtx.isBuyIntent && !postCtx.isClosedTrade) {
    if (tone !== 'high') tone = 'medium';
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
