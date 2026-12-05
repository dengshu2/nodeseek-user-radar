interface MetaJson {
  schema_version: number;
  generated_at: string;
  source: string;
  archive_start: string;
  archive_end: string;
  total_posts: number;
  total_authors: number;
  shard_count: number;
  total_shards_bytes: number;
  tag_counts: Record<string, number>;
  recent_review_authors_30d?: number;
  is_demo?: boolean;
}

interface PostLinkRef {
  id: number;
  t: string;
  d: string;
}

interface RssUserRecord {
  u: string;
  tp: number;
  am: number;
  tc: number;
  rv: number;
  gw: number;
  t180: number;
  b180: number;
  s180: number;
  a180: number;
  p30: number;
  tr30: number;
  gap: number;
  tags: string[];
  tdir?: 'sell' | 'buy' | 'both';
  rr?: PostLinkRef[];
  exp?: PostLinkRef[];
}

const TAG_DISPLAY: Record<string, { label: string; cls: string }> = {
  stable_active: { label: '⏳ 长期稳定活跃', cls: 'tag-pos' },
  content_creator: { label: '📚 测评/技术活跃', cls: 'tag-pos' },
  giveaway_sharer: { label: '🎁 福利分享', cls: 'tag-pos' },
  official_promo: { label: '🏢 官方推广账号', cls: 'tag-info' },
  high_freq_trade: { label: '🔁 交易高频', cls: 'tag-info' },
  expose_mentioned: { label: '📌 曝光板有提及', cls: 'tag-high' },
};

function fnv1aShard(username: string): string {
  const bytes = new TextEncoder().encode(username.trim().toLowerCase());
  let h = 0x811c9dc5;
  for (const b of bytes) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return (h & 0xff).toString(16).padStart(2, '0');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function loadMeta(): Promise<void> {
  const grid = document.getElementById('stats-grid')!;
  const footnote = document.getElementById('stats-footnote')!;
  try {
    const res = await fetch('./data/meta.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const meta = (await res.json()) as MetaJson;

    const items = [
      { label: '归档公开主题帖', value: meta.total_posts.toLocaleString() },
      { label: '覆盖发帖作者', value: meta.total_authors.toLocaleString() },
      { label: '归档时间范围', value: `${meta.archive_start} ~ ${meta.archive_end.slice(0, 10)}` },
      { label: '交易高频（180天）', value: (meta.tag_counts.high_freq_trade ?? 0).toLocaleString() },
      { label: '测评/技术活跃', value: (meta.tag_counts.content_creator ?? 0).toLocaleString() },
      { label: '曝光板有提及', value: (meta.tag_counts.expose_mentioned ?? 0).toLocaleString() },
    ];

    grid.innerHTML = items
      .map(
        (it) =>
          `<div class="stat-item"><span class="stat-label">${escapeHtml(it.label)}</span><span class="stat-value">${escapeHtml(it.value)}</span></div>`
      )
      .join('');

    footnote.textContent = `${meta.is_demo ? '[演示快照] ' : ''}数据来源：${meta.source} ｜ 生成时间：${meta.generated_at} ｜ 静态分片数：${meta.shard_count}`;
  } catch {
    grid.innerHTML =
      '<div class="stat-item"><span class="stat-label">统计数据暂时不可用</span><span class="stat-value">请稍后刷新重试</span></div>';
  }
}

const form = document.getElementById('lookup-form') as HTMLFormElement;
const input = document.getElementById('lookup-input') as HTMLInputElement;
const resultBox = document.getElementById('lookup-result')!;

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const raw = input.value.trim();
  if (!raw) return;

  resultBox.classList.remove('hidden');
  resultBox.textContent = '正在拉取对应静态分片...';

  const shardId = fnv1aShard(raw);
  try {
    const res = await fetch(`./data/shards/${shardId}.json`);
    if (!res.ok) throw new Error('shard not found');
    const shard = (await res.json()) as Record<string, RssUserRecord>;
    const rec = shard[raw.toLowerCase()];

    if (!rec) {
      resultBox.innerHTML = `
        <strong>未在公开 RSS 主题帖归档中检索到 <code>${escapeHtml(raw)}</code></strong>（分片 <code>${shardId}</code>）。
        <div class="muted" style="margin-top:6px;">
          注：RSS 归档仅统计公开发布的主题帖，不含回帖记录；未检索到不代表新号或异常账号。
        </div>
      `;
      return;
    }

    const tagHtml =
      rec.tags.length > 0
        ? rec.tags
            .map((code) => {
              const info = TAG_DISPLAY[code] || { label: code, cls: 'tag-info' };
              return `<span class="tag ${info.cls}" style="margin-right:6px;">${escapeHtml(info.label)}</span>`;
            })
            .join('')
        : '<span class="muted">无特殊统计标签（常规活跃用户）</span>';

    const reviewHtml =
      rec.rr && rec.rr.length > 0
        ? `<div style="margin-top:8px;"><strong>📊 近 30 天公开测评：</strong>${rec.rr
            .map(
              (r) =>
                `<div>• <a href="https://www.nodeseek.com/post-${r.id}-1" target="_blank" rel="noopener">[${escapeHtml(r.d)}] ${escapeHtml(r.t)}</a></div>`
            )
            .join('')}</div>`
        : '';

    const exposeHtml =
      rec.exp && rec.exp.length > 0
        ? `<div style="margin-top:8px;"><strong>📌 曝光板提及（含纠纷/澄清/误提及，请自行核实）：</strong>${rec.exp
            .map(
              (e) =>
                `<div>• <a href="https://www.nodeseek.com/post-${e.id}-1" target="_blank" rel="noopener">[${escapeHtml(e.d)}] ${escapeHtml(e.t)}</a></div>`
            )
            .join('')}</div>`
        : '';

    const tp = Number(rec.tp || 0);
    const am = Number(rec.am || 0);
    const tc = Number(rec.tc || 0);
    const rv = Number(rec.rv || 0);
    const gw = Number(rec.gw || 0);
    const t180 = Number(rec.t180 || 0);
    const s180 = Number(rec.s180 || 0);
    const b180 = Number(rec.b180 || 0);
    const a180 = Number(rec.a180 || 0);
    const p30 = Number(rec.p30 || 0);
    const tr30 = Number(rec.tr30 || 0);
    const gap = Number(rec.gap || 0);

    const pct180 = a180 ? Math.round((t180 / a180) * 100) : 0;
    const tradeDetail =
      t180 === 0
        ? `近 180 天交易帖：<strong>0</strong>`
        : s180 === 0 && b180 === 0
          ? `近 180 天交易帖：<strong>${t180}</strong>（占同期 ${pct180}%）`
          : `近 180 天交易帖：<strong>${t180}</strong>（出 ${s180} / 收 ${b180}，占同期 ${pct180}%）`;
    const gapDetail =
      gap >= 90 && p30 > 0 ? ` ｜ 近 30 天发帖前静默：<strong>${gap} 天</strong>` : '';

    resultBox.innerHTML = `
      <div style="font-size:15px;font-weight:700;margin-bottom:6px;">${escapeHtml(rec.u)} <span class="muted" style="font-weight:400;">(分片 ${shardId})</span></div>
      <div style="margin-bottom:8px;">${tagHtml}</div>
      <div>归档公开帖（2026-02-05 起）：<strong>${tp}</strong> ｜ 活跃跨度：<strong>${am} 个月</strong> ｜ 技术 ${tc} / 测评 ${rv} / 福利 ${gw}</div>
      <div>${tradeDetail}</div>
      <div>近 30 天公开帖：<strong>${p30}</strong>（交易 ${tr30}）${gapDetail}</div>
      ${reviewHtml}
      ${exposeHtml}
      <div class="muted" style="margin-top:8px;">* 仅统计 2026-02-05 起进入公开 RSS 的主题帖（不含等级权限帖、私有帖与回帖），因此可能少于主页总发帖数，仅供参考。</div>
    `;
  } catch {
    resultBox.innerHTML = `无法读取静态分片 <code>${shardId}.json</code>（若为本地开发环境，请先运行 <code>npm run pipeline:export</code> 生成分片数据）。`;
  }
});

void loadMeta();

const copyBtn = document.getElementById('copy-script-url');
if (copyBtn) {
  copyBtn.addEventListener('click', async () => {
    const scriptUrl = new URL('./nodeseek-user-radar.user.js', window.location.href).href;
    try {
      await navigator.clipboard.writeText(scriptUrl);
      const orig = copyBtn.textContent;
      copyBtn.textContent = '已复制安装链接 ✓';
      window.setTimeout(() => {
        copyBtn.textContent = orig;
      }, 2000);
    } catch {
      window.prompt('请复制以下安装链接到 Tampermonkey → Utilities → Install from URL：', scriptUrl);
    }
  });
}

// 支持 URL 参数直查：例如 https://radar.dengshu.ovh/?u=酒神
const initialUser = new URLSearchParams(window.location.search).get('u')?.trim();
if (initialUser) {
  input.value = initialUser;
  form.requestSubmit();
  document.getElementById('self-check')?.scrollIntoView({ behavior: 'smooth' });
}
