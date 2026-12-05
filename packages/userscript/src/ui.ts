import type { L1Analysis, PostContext, RssUserRecord } from './types';

declare function GM_addStyle(css: string): void;

export function injectStyles(): void {
  GM_addStyle(`
    .nsr-top-strip {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 8px;
      margin: 0 0 6px 0;
      padding: 4px 8px;
      border-radius: 6px;
      background: rgba(15, 23, 42, 0.035);
      border: 1px solid rgba(15, 23, 42, 0.06);
      font-size: 11px;
      line-height: 1.4;
      color: #64748b;
    }
    .dark-layout .nsr-top-strip {
      background: rgba(255, 255, 255, 0.035);
      border-color: rgba(255, 255, 255, 0.07);
      color: #8b949e;
    }
    .nsr-stats-text {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      font-variant-numeric: tabular-nums;
      cursor: pointer;
      user-select: text;
    }
    .nsr-stat-kv {
      display: inline-flex;
      align-items: baseline;
      gap: 2px;
    }
    .nsr-stat-k { opacity: 0.72; }
    .nsr-stat-v { color: #334155; font-weight: 600; }
    .dark-layout .nsr-stat-v { color: #d1d5db; }
    .nsr-lv-chip {
      display: inline-flex;
      align-items: center;
      padding: 0 5px;
      border-radius: 4px;
      font-weight: 700;
      font-size: 10.5px;
      background: rgba(14, 165, 233, 0.12);
      color: #0369a1;
    }
    .dark-layout .nsr-lv-chip {
      background: rgba(56, 189, 248, 0.16);
      color: #7dd3fc;
    }
    .nsr-wrap {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 5px;
    }
    .nsr-pill {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 1px 8px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
      line-height: 1.5;
      cursor: pointer;
      user-select: none;
      text-decoration: none !important;
      border: 1px solid transparent;
      transition: filter 0.15s ease, transform 0.12s ease;
    }
    .nsr-pill:hover { filter: brightness(1.08); transform: translateY(-0.5px); }
    .nsr-pill--normal { background: rgba(100,116,139,.1); color: #475569; border-color: rgba(100,116,139,.2); font-weight: 500; }
    .nsr-pill--positive { background: rgba(16,185,129,.12); color: #047857; border-color: rgba(16,185,129,.28); }
    .nsr-pill--info { background: rgba(14,165,233,.12); color: #0369a1; border-color: rgba(14,165,233,.28); }
    .nsr-pill--medium { background: rgba(245,158,11,.14); color: #b45309; border-color: rgba(245,158,11,.32); }
    .nsr-pill--high { background: rgba(239,68,68,.13); color: #b91c1c; border-color: rgba(239,68,68,.32); }

    .dark-layout .nsr-pill--normal { background: rgba(148,163,184,.12); color: #cbd5e1; border-color: rgba(148,163,184,.2); }
    .dark-layout .nsr-pill--positive { background: rgba(16,185,129,.16); color: #6ee7b7; border-color: rgba(16,185,129,.32); }
    .dark-layout .nsr-pill--info { background: rgba(56,189,248,.16); color: #7dd3fc; border-color: rgba(56,189,248,.32); }
    .dark-layout .nsr-pill--medium { background: rgba(245,158,11,.18); color: #fcd34d; border-color: rgba(245,158,11,.35); }
    .dark-layout .nsr-pill--high { background: rgba(248,113,113,.18); color: #fca5a5; border-color: rgba(248,113,113,.38); }

    .nsr-banner {
      margin: 10px 0 12px;
      padding: 11px 14px;
      border-radius: 8px;
      font-size: 13px;
      line-height: 1.6;
      border-left: 3px solid;
      box-sizing: border-box;
    }
    .nsr-banner--high { background: #fff5f5; border-color: #ef4444; color: #7f1d1d; }
    .nsr-banner--medium { background: #fffbeb; border-color: #f59e0b; color: #78350f; }
    .nsr-banner--info { background: #f0f9ff; border-color: #0ea5e9; color: #0c4a6e; }
    .dark-layout .nsr-banner--high { background: rgba(239,68,68,.12); color: #fecaca; }
    .dark-layout .nsr-banner--medium { background: rgba(245,158,11,.12); color: #fde68a; }
    .dark-layout .nsr-banner--info { background: rgba(14,165,233,.12); color: #bae6fd; }
    .nsr-banner-title { font-weight: 700; margin-bottom: 4px; }
    .nsr-banner-meta { font-size: 11.5px; opacity: .82; margin-top: 6px; }
    .nsr-banner a { color: inherit; text-decoration: underline; }

    .nsr-review-bar {
      margin: 8px 0 12px;
      padding: 9px 12px;
      border-radius: 8px;
      background: rgba(14,165,233,.08);
      border: 1px solid rgba(14,165,233,.25);
      color: #0369a1;
      font-size: 12.5px;
      line-height: 1.5;
    }
    .dark-layout .nsr-review-bar {
      background: rgba(56,189,248,.1);
      border-color: rgba(56,189,248,.28);
      color: #bae6fd;
    }
    .nsr-review-bar a { color: inherit; text-decoration: underline; margin-right: 10px; }

    .nsr-popover {
      position: fixed;
      z-index: 99999;
      width: 340px;
      max-width: calc(100vw - 24px);
      padding: 14px 16px;
      border-radius: 12px;
      background: #ffffff;
      color: #1e293b;
      border: 1px solid rgba(15,23,42,.1);
      box-shadow: 0 16px 40px rgba(15,23,42,.18);
      font-size: 12px;
      line-height: 1.55;
    }
    .dark-layout .nsr-popover {
      background: #181c22;
      color: #e2e8f0;
      border-color: rgba(255,255,255,.12);
      box-shadow: 0 18px 44px rgba(0,0,0,.55);
    }
    .nsr-popover-head { font-weight: 700; font-size: 13.5px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: center; }
    .nsr-popover-close { cursor: pointer; opacity: .55; padding: 2px 6px; border-radius: 4px; }
    .nsr-popover-close:hover { opacity: 1; background: rgba(148,163,184,.16); }
    .nsr-pop-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 6px;
      margin-bottom: 8px;
    }
    .nsr-pop-cell {
      padding: 6px 4px;
      border-radius: 6px;
      background: rgba(148,163,184,.08);
      text-align: center;
    }
    .nsr-pop-cell-k { font-size: 10.5px; opacity: .68; display: block; }
    .nsr-pop-cell-v { font-size: 12.5px; font-weight: 700; display: block; margin-top: 1px; font-variant-numeric: tabular-nums; }
    .nsr-popover-sec { margin-top: 8px; padding-top: 8px; border-top: 1px solid rgba(148,163,184,.18); }
    .nsr-popover-note { margin-top: 8px; padding-top: 6px; border-top: 1px dashed rgba(148,163,184,.18); font-size: 11px; opacity: .68; }
    .nsr-popover a { color: #0284c7; text-decoration: underline; }
    .dark-layout .nsr-popover a { color: #38bdf8; }
  `);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function tradeDirText(dir?: 'sell' | 'buy' | 'both'): string {
  if (dir === 'sell') return '偏出售';
  if (dir === 'buy') return '偏收购';
  return '双边活跃';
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

function openDetailPopover(
  anchor: HTMLElement,
  username: string,
  l1: L1Analysis | null,
  l2: RssUserRecord | null
): void {
  closePopover();
  const pop = document.createElement('div');
  pop.className = 'nsr-popover';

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
    const rssLines: string[] = [
      `<div><strong>公开 RSS 主题帖归档（L2 统计）</strong></div>`,
      `<div>总主题帖 ${l2.tp} · 活跃月份 ${l2.am} 个月 · 测评 ${l2.rv} / 技术 ${l2.tc} / 福利 ${l2.gw}</div>`,
      `<div>近 180 天交易帖 ${l2.t180}（出 ${l2.s180} / 收 ${l2.b180}，占同期 ${l2.a180 ? Math.round((l2.t180 / l2.a180) * 100) : 0}%）</div>`,
    ];
    if (l2.tags.includes('dormant_revival')) {
      rssLines.push(
        `<div>🔄 此前 ${l2.gap} 天无公开主题帖，近 30 天新增 ${l2.p30} 帖（含交易 ${l2.tr30} 帖；注：RSS 不含回帖）</div>`
      );
    }
    if (l2.exp && l2.exp.length > 0) {
      const links = l2.exp
        .map(
          (item) =>
            `<div>• <a href="/post-${item.id}-1" target="_blank" rel="noopener">[${escapeHtml(item.d)}] ${escapeHtml(item.t)}</a></div>`
        )
        .join('');
      rssLines.push(
        `<div style="margin-top:4px;"><strong>📌 曝光板提及（含纠纷/澄清/误提及，请自行核实）：</strong>${links}</div>`
      );
    }
    if (l2.rr && l2.rr.length > 0) {
      const links = l2.rr
        .map(
          (item) =>
            `<div>• <a href="/post-${item.id}-1" target="_blank" rel="noopener">[${escapeHtml(item.d)}] ${escapeHtml(item.t)}</a></div>`
        )
        .join('');
      rssLines.push(`<div style="margin-top:4px;"><strong>📊 近 30 天公开测评：</strong>${links}</div>`);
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
    ${sections.join('')}
    <div class="nsr-popover-note">
      * 基于公开资料与公开 RSS 主题帖归档（不含回帖与私信），仅供浏览参考，不构成任何信用担保或负面定性。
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
  showTopStatsLine: boolean
): void {
  const metaInfo = linkEl.closest('.nsk-content-meta-info');
  if (!metaInfo) return;
  const prevSibling = metaInfo.previousElementSibling;
  if (prevSibling && prevSibling.classList.contains('nsr-top-strip')) return;

  const pills: Array<{ text: string; tone: 'normal' | 'positive' | 'info' | 'medium' | 'high' }> = [];
  const hasExpose = Boolean(l2?.exp && l2.exp.length > 0);

  // 1. 曝光板提及（最高优先级，中性措辞）
  if (hasExpose) {
    pills.push({ text: `📌 曝光板有提及(${l2!.exp!.length})`, tone: 'high' });
  }

  // 2. L1 成长较快
  if (l1 && l1.severity === 'high') {
    pills.push({ text: `⚡ 成长较快`, tone: 'high' });
  } else if (l1 && l1.severity === 'medium') {
    pills.push({ text: `⚡ 成长偏快`, tone: 'medium' });
  }

  // 3. L2 长期静默后活跃
  if (l2?.tags.includes('dormant_revival')) {
    pills.push({ text: `🔄 静默${l2.gap}天后活跃`, tone: 'medium' });
  }

  // 4. 交易高频 / 官方推广（中性画像）
  if (l2?.tags.includes('official_promo')) {
    pills.push({ text: '🏢 官方推广账号', tone: 'info' });
  } else if (l2?.tags.includes('high_freq_trade')) {
    pills.push({ text: `🔁 交易高频·${tradeDirText(l2.tdir)}`, tone: 'info' });
  }

  // 5. 正向标签（若有曝光板提及，不展示“长期稳定活跃”免产生安全误导）
  if (l2?.tags.includes('content_creator')) {
    pills.push({ text: '📚 测评/技术活跃', tone: 'positive' });
  }
  if (l2?.tags.includes('giveaway_sharer')) {
    pills.push({ text: '🎁 福利分享', tone: 'positive' });
  }
  if (!hasExpose && l2?.tags.includes('stable_active') && pills.length < 3) {
    pills.push({ text: '⏳ 长期稳定活跃', tone: 'positive' });
  }

  if (!showTopStatsLine && pills.length === 0) return;

  const strip = document.createElement('div');
  strip.className = 'nsr-top-strip';

  if (showTopStatsLine && l1) {
    const statsSpan = document.createElement('span');
    statsSpan.className = 'nsr-stats-text';
    statsSpan.innerHTML = [
      `<span class="nsr-lv-chip">Lv.${l1.rank}</span>`,
      `<span class="nsr-stat-kv"><span class="nsr-stat-k">加入</span><span class="nsr-stat-v">${l1.joinDays ?? '?'}天</span></span>`,
      `<span class="nsr-stat-kv"><span class="nsr-stat-k">鸡腿</span><span class="nsr-stat-v">${l1.coin}</span></span>`,
      `<span class="nsr-stat-kv"><span class="nsr-stat-k">星辰</span><span class="nsr-stat-v">${l1.stardust}</span></span>`,
      `<span class="nsr-stat-kv"><span class="nsr-stat-k">主题</span><span class="nsr-stat-v">${l1.nPost}</span></span>`,
      `<span class="nsr-stat-kv"><span class="nsr-stat-k">评论</span><span class="nsr-stat-v">${l1.nComment}</span></span>`,
      `<span class="nsr-stat-kv"><span class="nsr-stat-k">粉丝</span><span class="nsr-stat-v">${l1.fans}</span></span>`,
    ].join('');
    statsSpan.title = '点击查看完整统计口径与 RSS 归档详情';
    statsSpan.addEventListener('click', (ev) => {
      ev.stopPropagation();
      openDetailPopover(statsSpan, username, l1, l2);
    });
    strip.appendChild(statsSpan);
  }

  if (pills.length > 0) {
    const wrap = document.createElement('span');
    wrap.className = 'nsr-wrap';
    for (const p of pills.slice(0, 4)) {
      const el = document.createElement('span');
      el.className = `nsr-pill nsr-pill--${p.tone}`;
      el.textContent = p.text;
      el.title = '点击查看统计口径与数据详情';
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        openDetailPopover(el, username, l1, l2);
      });
      wrap.appendChild(el);
    }
    strip.appendChild(wrap);
  }

  // 插入在头像/用户名行的正上方（正常文档流，不遮挡楼层号、不挤占右侧按钮）
  metaInfo.before(strip);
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

  // A. 纯正向/便捷胶囊：交易帖附作者近 30 天测评直达（与风险警示彻底解耦！）
  if ((postCtx.isTradeBoard || postCtx.isSellIntent) && l2?.rr && l2.rr.length > 0) {
    const bar = document.createElement('div');
    bar.className = 'nsr-review-bar';
    const links = l2.rr
      .map(
        (r) =>
          `<a href="/post-${r.id}-1" target="_blank" rel="noopener">[${escapeHtml(r.d)}] ${escapeHtml(r.t)}</a>`
      )
      .join('');
    bar.innerHTML = `<strong>📊 附：作者近期公开测评</strong>（便捷参考）：${links}`;
    insertBeforeContent(bar);
  }

  // B. 客观提示横幅（合并曝光板提及 / 成长较快 / 静默复出 / 高争议品类）
  const alerts: string[] = [];
  let tone: 'high' | 'medium' | 'info' = 'info';

  if (l2?.exp && l2.exp.length > 0) {
    tone = 'high';
    const links = l2.exp
      .slice(0, 2)
      .map(
        (e) =>
          `<a href="/post-${e.id}-1" target="_blank" rel="noopener">[${escapeHtml(e.d)}] ${escapeHtml(e.t)}</a>`
      )
      .join(' ｜ ');
    alerts.push(
      `<strong>📌 曝光板有提及（${l2.exp.length} 帖）</strong>：${links}（含纠纷、澄清或误提及，请点击原帖自行核实）`
    );
  }

  const isFast = l1 && l1.severity !== 'normal';
  const isRevival = Boolean(l2?.tags.includes('dormant_revival'));

  if ((isFast || isRevival) && (postCtx.isTradeBoard || postCtx.isSellIntent)) {
    if (postCtx.isBuyIntent) {
      if (tone === 'info') tone = 'info';
      alerts.push(
        `<strong>ℹ️ 收购帖提示</strong>：楼主账号近期成长较快或长期静默后恢复发帖；当前为收购场景，可正常评估，仍请注意先鸡/先款顺序。`
      );
    } else {
      if (l1?.severity === 'high') tone = 'high';
      else if (tone !== 'high') tone = 'medium';
      const detailParts: string[] = [];
      if (isFast && l1) detailParts.push(`Lv.${l1.rank} / 注册 ${l1.joinDays} 天 / 日均净增 ${l1.netCoinPerDay.toFixed(1)} 鸡腿`);
      if (isRevival && l2) detailParts.push(`此前 ${l2.gap} 天无公开主题帖，近 30 天新增 ${l2.p30} 帖`);
      alerts.push(
        `<strong>⚡ 交易辅助提醒</strong>：${detailParts.join('；')}。建议点进主页核查历史发帖，大额交易优先走官方认证中介。`
      );
    }
  }

  if (postCtx.isHighDisputeAsset) {
    if (tone === 'info') tone = 'medium';
    alerts.push(
      `<strong>🧩 高争议品类提示（仅针对帖子品类）</strong>：本帖涉及 <em>${escapeHtml(postCtx.disputeAssetLabels.join(' / '))}</em>，此类虚拟资产易出现封号或质保争议，建议交易前明确质保条款并走中介。`
    );
  }

  if (alerts.length === 0) return;

  const banner = document.createElement('div');
  banner.className = `nsr-banner nsr-banner--${tone}`;
  banner.innerHTML = `
    <div class="nsr-banner-title">NodeSeek User Radar · 客观数据提示</div>
    ${alerts.map((a) => `<div>${a}</div>`).join('')}
    <div class="nsr-banner-meta">注：基于公开资料与公开 RSS 主题帖归档统计（不含回帖），仅供参考，不构成信用担保或负面定性。</div>
  `;
  insertBeforeContent(banner);
}
