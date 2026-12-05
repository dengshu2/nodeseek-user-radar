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
  requestIntervalMs: 0, // 楼主优先直出；评论区由视口懒加载 + 2 并发 450ms 批次节流控制
  cacheTtlMs: 24 * 60 * 60 * 1000,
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

const BATCH_SIZE = 2;
const BATCH_DELAY_MS = 450;
let isBatchRunning = false;
const pendingQueue: AuthorEntry[] = [];
const observedEntries = new WeakMap<Element, AuthorEntry>();

const commentObserver: IntersectionObserver | null =
  typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver(
        (items) => {
          let added = false;
          for (const item of items) {
            if (!item.isIntersecting) continue;
            const entry = observedEntries.get(item.target);
            commentObserver?.unobserve(item.target);
            if (!entry) continue;
            observedEntries.delete(item.target);

            // 再次检查缓存（可能同 uid 已在前序楼层拉取完成）
            const cachedL1 = client.getL1Cached(entry.uid);
            const cachedL2 = client.getL2Cached(entry.username);
            if (cachedL1 && cachedL2 !== undefined) {
              renderEntry(entry, analyzeL1(cachedL1), cachedL2);
              continue;
            }
            if (cachedL1) {
              const l1Analysis = analyzeL1(cachedL1);
              void client.fetchL2(entry.username).then((l2Rec) => {
                renderEntry(entry, l1Analysis, l2Rec);
              });
              continue;
            }

            pendingQueue.push(entry);
            added = true;
          }
          if (added) {
            void drainQueue();
          }
        },
        { rootMargin: '250px 0px' }
      )
    : null;

function enqueueEntry(entry: AuthorEntry, highPriority = false): void {
  if (highPriority) {
    pendingQueue.unshift(entry);
  } else {
    pendingQueue.push(entry);
  }
  void drainQueue();
}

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

    // 1. L1 与 L2 均命中本地缓存时 0ms 同步直出
    const cachedL1 = client.getL1Cached(entry.uid);
    const cachedL2 = client.getL2Cached(entry.username);
    if (cachedL1 && cachedL2 !== undefined) {
      renderEntry(entry, analyzeL1(cachedL1), cachedL2);
      continue;
    }
    if (cachedL1) {
      // L1 已命中、L2 走 CF 边缘仅需 ~40ms：合并一次原子渲染，消除先出数据再出标签的二段跳变
      const l1Analysis = analyzeL1(cachedL1);
      void client.fetchL2(entry.username).then((l2Rec) => {
        renderEntry(entry, l1Analysis, l2Rec);
      });
      continue;
    }

    // 2. 楼主 0ms 优先直出；评论区交由视口懒加载（提前 250px 预加载），大幅降低站内 API 请求量
    if (!entry.isComment || !commentObserver) {
      enqueueEntry(entry, !entry.isComment);
    } else {
      observedEntries.set(entry.metaInfo, entry);
      commentObserver.observe(entry.metaInfo);
    }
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
