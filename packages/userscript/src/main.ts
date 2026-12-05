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
  opOnly: false,
  showTopStatsLine: true,
  requestIntervalMs: 0, // 改由 3 并发批次间节流控制，首屏前 3 楼 0ms 并发直出
  cacheTtlMs: 12 * 60 * 60 * 1000,
};

injectStyles();

const client = new RadarDataClient(config);
const postCtx = detectPostContext();

interface AuthorEntry {
  linkEl: HTMLElement;
  metaInfo: HTMLElement;
  isComment: boolean;
  uid: string;
  username: string;
}

const BATCH_SIZE = 3;
const BATCH_DELAY_MS = 180;
let isBatchRunning = false;
const pendingQueue: AuthorEntry[] = [];

function renderEntry(entry: AuthorEntry, l1: L1Analysis | null, l2: RssUserRecord | null): void {
  renderInlineBadges(entry.linkEl, entry.username, l1, l2, postCtx, config.showTopStatsLine);
  if (!entry.isComment) {
    renderOpBanners(entry.metaInfo, l1, l2, postCtx);
  }
}

async function drainQueue(): Promise<void> {
  if (isBatchRunning) return;
  isBatchRunning = true;
  try {
    while (pendingQueue.length > 0) {
      // 按唯一 uid 收集当前批次（每批 3 个不同用户同时并发拉取，首屏瞬间就绪）
      const batchByUid = new Map<string, AuthorEntry[]>();
      while (pendingQueue.length > 0 && batchByUid.size < BATCH_SIZE) {
        const entry = pendingQueue.shift()!;
        const list = batchByUid.get(entry.uid) || [];
        list.push(entry);
        batchByUid.set(entry.uid, list);
      }

      const tasks = Array.from(batchByUid.entries()).map(async ([uid, entries]) => {
        const username = entries[0].username;
        const [l1Raw, l2Rec] = await Promise.all([
          client.fetchL1(uid),
          client.fetchL2(username),
        ]);
        const l1Analysis = l1Raw ? analyzeL1(l1Raw) : null;
        for (const e of entries) {
          renderEntry(e, l1Analysis, l2Rec);
        }
      });

      await Promise.all(tasks);

      if (pendingQueue.length > 0) {
        await new Promise((r) => setTimeout(r, BATCH_DELAY_MS));
      }
    }
  } finally {
    isBatchRunning = false;
  }
}

function scanAuthors(): void {
  const links = document.querySelectorAll<HTMLElement>(
    '.nsk-content-meta-info .author-info > a[href*="/space/"]'
  );

  for (const linkEl of links) {
    if (linkEl.dataset.nsrProcessed) continue;
    linkEl.dataset.nsrProcessed = '1';

    const metaInfo = linkEl.closest('.nsk-content-meta-info') as HTMLElement | null;
    if (!metaInfo) continue;

    const href = linkEl.getAttribute('href') || '';
    const match = href.match(/\/space\/(\d+)/);
    if (!match) continue;

    const entry: AuthorEntry = {
      linkEl,
      metaInfo,
      isComment: linkEl.closest('.comment-item, .comments > li') !== null,
      uid: match[1],
      username: (linkEl.textContent || '').trim(),
    };

    // 1. 命中本地缓存的用户 0ms 同步直出（刷新零延迟）
    const cachedL1 = client.getL1Cached(entry.uid);
    const cachedL2 = client.getL2Cached(entry.username);
    if (cachedL1 && cachedL2 !== undefined) {
      renderEntry(entry, analyzeL1(cachedL1), cachedL2);
      continue;
    }
    if (cachedL1) {
      // L1 已命中先同步渲染，L2 后台静默补齐
      const l1Analysis = analyzeL1(cachedL1);
      renderEntry(entry, l1Analysis, null);
      void client.fetchL2(entry.username).then((l2Rec) => {
        if (l2Rec) renderEntry(entry, l1Analysis, l2Rec);
      });
      continue;
    }

    // 2. 未命中的按 DOM 顺序入队，3 并发分批极速拉取
    pendingQueue.push(entry);
  }

  if (pendingQueue.length > 0) {
    void drainQueue();
  }
}

let scanTimer: number | null = null;
const mo = new MutationObserver(() => {
  if (scanTimer) window.clearTimeout(scanTimer);
  scanTimer = window.setTimeout(scanAuthors, 150);
});
mo.observe(document.body, { childList: true, subtree: true });

GM_registerMenuCommand(
  `运行模式：当前${config.enableRssEnrichment ? '双轨（本地+公开归档）' : '纯本地模式'}`,
  () => {
    GM_setValue('cfg_enable_rss', !config.enableRssEnrichment);
    location.reload();
  }
);
GM_registerMenuCommand('清空本地缓存', () => {
  client.clearCache();
  window.alert('已清空 NodeSeek User Radar 缓存，刷新页面生效。');
});

scanAuthors();
