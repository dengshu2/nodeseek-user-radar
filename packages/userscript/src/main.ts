import { analyzeL1, detectPostContext } from './l1-analyzer';
import { RadarDataClient } from './l2-client';
import type { RadarConfig } from './types';
import { injectStyles, renderInlineBadges, renderOpBanners } from './ui';

declare function GM_getValue<T>(key: string, fallback: T): T;
declare function GM_setValue(key: string, value: unknown): void;
declare function GM_registerMenuCommand(name: string, fn: () => void): void;

const DEFAULT_DATA_BASE_URL = ''; // 发布到 GitHub Pages / Cloudflare Pages 后填入例如 https://your-site.pages.dev/data

const config: RadarConfig = {
  dataBaseUrl: GM_getValue<string>('cfg_data_base_url', DEFAULT_DATA_BASE_URL),
  enableRssEnrichment: GM_getValue<boolean>('cfg_enable_rss', true),
  opOnly: GM_getValue<boolean>('cfg_op_only', false),
  showTopStatsLine: GM_getValue<boolean>('cfg_show_top_stats', true),
  requestIntervalMs: 400,
  cacheTtlMs: 12 * 60 * 60 * 1000,
};

injectStyles();

const client = new RadarDataClient(config);
const postCtx = detectPostContext();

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

  const [l1Raw, l2Record] = await Promise.all([
    client.fetchL1(uid),
    client.fetchL2(username),
  ]);

  const l1Analysis = l1Raw ? analyzeL1(l1Raw) : null;
  renderInlineBadges(linkEl, username, l1Analysis, l2Record, config.showTopStatsLine);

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
  { rootMargin: '200px 0px' }
);

function scanAuthors(): void {
  const links = document.querySelectorAll<HTMLElement>(
    '.nsk-content-meta-info .author-info > a[href*="/space/"]'
  );
  links.forEach((link) => {
    if (link.dataset.nsrObserved || link.dataset.nsrProcessed) return;
    link.dataset.nsrObserved = '1';

    const isComment = link.closest('.comment-item, .comments > li') !== null;
    if (!isComment) {
      void processAuthorLink(link);
    } else if (!config.opOnly) {
      io.observe(link);
    }
  });
}

let scanTimer: number | null = null;
const mo = new MutationObserver(() => {
  if (scanTimer) window.clearTimeout(scanTimer);
  scanTimer = window.setTimeout(scanAuthors, 250);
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
    '请输入静态数据目录 URL（如 https://your-site.pages.dev/data，留空则仅用纯本地模式）：',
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
  `顶部公开资料行：当前${config.showTopStatsLine ? '显示' : '隐藏'}`,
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
