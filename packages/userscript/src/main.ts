import { analyzeL1, detectPostContext } from './l1-analyzer';
import { RadarDataClient } from './l2-client';
import type { L1Analysis, RadarConfig, RssUserRecord } from './types';
import { injectStyles, renderInlineBadges, renderOpBanners } from './ui';

declare function GM_getValue<T>(key: string, fallback: T): T;
declare function GM_setValue(key: string, value: unknown): void;
declare function GM_registerMenuCommand(name: string, fn: () => void): void;

const DEFAULT_DATA_BASE_URL = 'https://radar.dengshu.ovh/data';

const config: RadarConfig = {
  dataBaseUrl: GM_getValue<string>('cfg_data_base_url', DEFAULT_DATA_BASE_URL) || DEFAULT_DATA_BASE_URL,
  enableRssEnrichment: GM_getValue<boolean>('cfg_enable_rss', true),
  opOnly: GM_getValue<boolean>('cfg_op_only', false),
  showTopStatsLine: GM_getValue<boolean>('cfg_show_top_stats', true),
  requestIntervalMs: 160,
  cacheTtlMs: 12 * 60 * 60 * 1000,
};

injectStyles();

const client = new RadarDataClient(config);
const postCtx = detectPostContext();

// 批量合帧渲染队列：把短时间内陆续返回的多层楼合并成 1~2 波一起淡入，避免逐个蹦出的视觉割裂
interface PendingRender {
  linkEl: HTMLElement;
  username: string;
  l1: L1Analysis | null;
  l2: RssUserRecord | null;
}
const pendingRenders = new Map<HTMLElement, PendingRender>();
let batchTimer: number | null = null;

function flushPendingRenders(): void {
  batchTimer = null;
  if (pendingRenders.size === 0) return;
  const items = Array.from(pendingRenders.values());
  pendingRenders.clear();
  window.requestAnimationFrame(() => {
    for (const it of items) {
      renderInlineBadges(it.linkEl, it.username, it.l1, it.l2, postCtx, config.showTopStatsLine);
    }
  });
}

function enqueueRender(
  linkEl: HTMLElement,
  username: string,
  l1: L1Analysis | null,
  l2: RssUserRecord | null,
  immediate = false
): void {
  if (immediate) {
    renderInlineBadges(linkEl, username, l1, l2, postCtx, config.showTopStatsLine);
    return;
  }
  pendingRenders.set(linkEl, { linkEl, username, l1, l2 });
  if (batchTimer === null) {
    batchTimer = window.setTimeout(flushPendingRenders, 150);
  }
}

async function processAuthorLink(linkEl: HTMLElement): Promise<void> {
  if (linkEl.dataset.nsrProcessed) return;
  linkEl.dataset.nsrProcessed = '1';

  const metaInfo = linkEl.closest('.nsk-content-meta-info') as HTMLElement | null;
  if (!metaInfo) return;

  const isComment = linkEl.closest('.comment-item, .comments > li') !== null;
  if (isComment && config.opOnly) return;

  const href = linkEl.getAttribute('href') || '';
  const match = href.match(/\/space\/(\d+)/);
  if (!match) return;
  const uid = match[1];
  const username = (linkEl.textContent || '').trim();

  // 1. 缓存命中时同步首帧渲染（刷新页面 0ms 直出）
  const cachedL1 = client.getL1Cached(uid);
  const cachedL2 = client.getL2Cached(username);
  let l1Analysis: L1Analysis | null = cachedL1 ? analyzeL1(cachedL1) : null;
  let l2Record: RssUserRecord | null = cachedL2 === undefined ? null : cachedL2;

  if (l1Analysis || l2Record) {
    enqueueRender(linkEl, username, l1Analysis, l2Record, true);
  }

  // 2. 并发拉取未命中的 L1 / L2（L1 为 2 并发温和限流，L2 为 CDN 静态分片并发拉取）
  const l1Promise = cachedL1 ? Promise.resolve(cachedL1) : client.fetchL1(uid);
  const l2Promise = cachedL2 !== undefined ? Promise.resolve(cachedL2) : client.fetchL2(username);

  const [l1Raw, l2Final] = await Promise.all([l1Promise, l2Promise]);
  l1Analysis = l1Raw ? analyzeL1(l1Raw) : null;
  l2Record = l2Final;

  // 楼主立即渲染，评论楼层走 150ms 批量合帧淡入，视觉更整体自然
  enqueueRender(linkEl, username, l1Analysis, l2Record, !isComment || Boolean(cachedL1));

  if (!isComment) {
    renderOpBanners(metaInfo, l1Analysis, l2Record, postCtx);
  }
}

const io = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      io.unobserve(entry.target);
      void processAuthorLink(entry.target as HTMLElement);
    }
  },
  { rootMargin: '320px 0px' }
);

function scanAuthors(): void {
  const links = document.querySelectorAll<HTMLElement>(
    '.nsk-content-meta-info .author-info > a[href*="/space/"]'
  );
  links.forEach((link) => {
    if (link.dataset.nsrObserved || link.dataset.nsrProcessed) return;
    link.dataset.nsrObserved = '1';

    const isComment = link.closest('.comment-item, .comments > li') !== null;
    const uid = (link.getAttribute('href') || '').match(/\/space\/(\d+)/)?.[1];
    const hasL1Cache = Boolean(uid && client.getL1Cached(uid));

    // 楼主或已命中本地缓存的楼层直接跳过 IntersectionObserver 同步渲染
    if (!isComment || hasL1Cache) {
      void processAuthorLink(link);
    } else if (!config.opOnly) {
      io.observe(link);
    }
  });
}

let scanTimer: number | null = null;
const mo = new MutationObserver(() => {
  if (scanTimer) window.clearTimeout(scanTimer);
  scanTimer = window.setTimeout(scanAuthors, 200);
});
mo.observe(document.body, { childList: true, subtree: true });

GM_registerMenuCommand(
  `运行模式：当前${config.enableRssEnrichment ? '双轨(本地+公开RSS)' : '纯本地模式'}`,
  () => {
    GM_setValue('cfg_enable_rss', !config.enableRssEnrichment);
    location.reload();
  }
);
GM_registerMenuCommand('设置公开 RSS 静态数据源地址', () => {
  const next = window.prompt(
    '请输入静态数据目录 URL（默认 https://radar.dengshu.ovh/data）：',
    config.dataBaseUrl
  );
  if (next !== null) {
    GM_setValue('cfg_data_base_url', next.trim());
    location.reload();
  }
});
GM_registerMenuCommand(
  `检测范围：当前${config.opOnly ? '仅楼主' : '楼主+评论区'}`,
  () => {
    GM_setValue('cfg_op_only', !config.opOnly);
    location.reload();
  }
);
GM_registerMenuCommand(
  `用户名旁精简资料：当前${config.showTopStatsLine ? '显示' : '隐藏'}`,
  () => {
    GM_setValue('cfg_show_top_stats', !config.showTopStatsLine);
    location.reload();
  }
);
GM_registerMenuCommand('清空本地缓存', () => {
  client.clearCache();
  window.alert('已清空 NodeSeek User Radar 缓存，刷新页面生效。');
});

scanAuthors();
