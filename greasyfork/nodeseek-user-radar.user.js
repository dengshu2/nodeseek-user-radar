// ==UserScript==
// @name         NodeSeek User Radar (公开 RSS 画像与交易辅助雷达)
// @name:zh-CN   NodeSeek User Radar (公开 RSS 画像与交易辅助雷达)
// @namespace    https://github.com/dengshu2/nodeseek-user-radar
// @version      0.2.3
// @description  基于公开资料与公开 RSS 主题帖归档的客观统计标签与交易辅助提示（可一键切换纯本地模式，仅供浏览参考）
// @description:zh-CN 基于公开资料与公开 RSS 主题帖归档的客观统计标签与交易辅助提示（可一键切换纯本地模式，仅供浏览参考）
// @author       dengshu2
// @license      MIT
// @icon         https://radar.dengshu.ovh/favicon.svg
// @homepageURL  https://radar.dengshu.ovh
// @supportURL   https://github.com/dengshu2/nodeseek-user-radar/issues
// @match        https://www.nodeseek.com/post-*
// @match        https://nodeseek.com/post-*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addStyle
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @connect      radar.dengshu.ovh
// @run-at       document-end
// ==/UserScript==

"use strict";
(() => {
  // src/l1-analyzer.ts
  var VETERAN_EXEMPT_DAYS = 240;
  var LEVEL_DAY_THRESHOLDS = {
    2: { high: 12, medium: 20 },
    3: { high: 35, medium: 55 },
    4: { high: 75, medium: 110 },
    5: { high: 120, medium: 170 },
    6: { high: 160, medium: 210 }
  };
  var COIN_PER_DAY_THRESHOLDS = { high: 25, medium: 18 };
  var QUALITY_EXEMPT_EXTRA_PER_ACT = 2;
  function analyzeL1(user) {
    const joinDays = user.created_at ? Math.max(1, Math.ceil((Date.now() - new Date(user.created_at).getTime()) / 864e5)) : null;
    const coin = Number(user.coin || 0);
    const stardust = Number(user.stardust || 0);
    const rank = typeof user.rank === "number" ? user.rank : Math.min(6, Math.floor(Math.sqrt(Math.max(0, coin)) / 10));
    const nPost = Number(user.nPost || 0);
    const nComment = Number(user.nComment || 0);
    const fans = Number(user.fans || 0);
    const follows = Number(user.follows || 0);
    const isAdmin = Boolean(user.isAdmin);
    const totalAct = nPost + nComment;
    if (!joinDays) {
      return {
        severity: "normal",
        isAdmin,
        rank,
        joinDays: null,
        coin,
        stardust,
        nPost,
        nComment,
        fans,
        follows,
        netCoinPerDay: 0,
        dailyAct: 0,
        extraPerAct: 0,
        isHighQualityCreator: false,
        reasons: []
      };
    }
    const netCoins = Math.max(0, coin - 90);
    const netCoinPerDay = netCoins / joinDays;
    const dailyAct = totalAct / joinDays;
    const estBaseCoins = 90 + Math.min(nComment, joinDays * 20) * 1 + Math.min(nPost, joinDays * 4) * 5 + joinDays * 5;
    const extraCoins = Math.max(0, coin - estBaseCoins);
    const extraPerAct = totalAct > 0 ? extraCoins / totalAct : 0;
    const isHighQualityCreator = totalAct >= 15 && extraPerAct >= QUALITY_EXEMPT_EXTRA_PER_ACT || fans >= 25 && stardust >= 80 && dailyAct < 25;
    const reasons = [];
    let severity = "normal";
    if (!isAdmin && rank >= 2 && joinDays <= VETERAN_EXEMPT_DAYS) {
      const th = LEVEL_DAY_THRESHOLDS[rank] || LEVEL_DAY_THRESHOLDS[6];
      if (joinDays <= th.high && netCoinPerDay >= 16) {
        severity = "high";
        reasons.push(`\u6CE8\u518C ${joinDays} \u5929\u8FBE Lv.${rank}\uFF08\u65E5\u5747\u51C0\u589E ${netCoinPerDay.toFixed(1)} \u9E21\u817F\uFF09`);
      } else if (joinDays <= th.medium && netCoinPerDay >= 13) {
        severity = "medium";
        reasons.push(`\u6CE8\u518C ${joinDays} \u5929\u8FBE Lv.${rank}\uFF08\u65E5\u5747\u51C0\u589E ${netCoinPerDay.toFixed(1)} \u9E21\u817F\uFF09`);
      }
      if (netCoinPerDay >= COIN_PER_DAY_THRESHOLDS.high) {
        severity = "high";
        if (!reasons.length) reasons.push(`\u6CE8\u518C ${joinDays} \u5929\u65E5\u5747\u51C0\u589E ${netCoinPerDay.toFixed(1)} \u9E21\u817F`);
      } else if (netCoinPerDay >= COIN_PER_DAY_THRESHOLDS.medium && severity === "normal") {
        severity = "medium";
        reasons.push(`\u6CE8\u518C ${joinDays} \u5929\u65E5\u5747\u51C0\u589E ${netCoinPerDay.toFixed(1)} \u9E21\u817F`);
      }
      if (dailyAct >= 22 && extraPerAct < 1 && severity !== "normal") {
        reasons.push(`\u65E5\u5747\u53D1\u8A00 ${dailyAct.toFixed(1)} \u6761\uFF08\u57FA\u7840\u79EF\u5206\u5360\u6BD4\u504F\u9AD8\uFF09`);
        if (severity === "medium") severity = "high";
      }
      if (isHighQualityCreator && severity !== "normal") {
        severity = severity === "high" ? "medium" : "normal";
        reasons.push(`\u793E\u533A\u83B7\u8D5E\u8F83\u9AD8\uFF08\u989D\u5916\u9E21\u817F/\u53D1\u8A00=${extraPerAct.toFixed(2)}\uFF09\uFF0C\u5DF2\u81EA\u52A8\u964D\u7EA7`);
      }
    }
    return {
      severity,
      isAdmin,
      rank,
      joinDays,
      coin,
      stardust,
      nPost,
      nComment,
      fans,
      follows,
      netCoinPerDay,
      dailyAct,
      extraPerAct,
      isHighQualityCreator,
      reasons
    };
  }
  function detectPostContext() {
    const titleEl = document.querySelector("h1, .post-title, .nsk-post h1");
    const title = (titleEl?.textContent || document.title || "").trim();
    const categoryLink = document.querySelector(
      '.nsk-content-meta-info a[href*="/categories/"], .post-category a'
    );
    const categoryHref = categoryLink?.getAttribute("href") || "";
    const categoryText = (categoryLink?.textContent || "").trim();
    const isTradeBoard = /\/categories\/trade\b/i.test(categoryHref) || categoryText === "\u4EA4\u6613";
    const isBuyIntent = /^(?:【[^】]*】|\[\s*[^\]]*\s*\])?\s*(?:(?:高?溢价|诚心|明盘|带价|\d+(?:\.\d+)?\s*[rR元刀uU]?)\s*)?(?:收|求购|求收|求|蹲)/i.test(
      title
    ) || /(?:求.{0,6}(?:台|个|只|枚|份|鸡)|求购|诚心收|溢价收|高价收|蹲一个|蹲个|收一台|收一只)/.test(title);
    const isSellIntent = !isBuyIntent && (/(?:^|[\s【\[])(?:出|出售|卖|转让|割爱|明盘|低价出|折价出|平价出|溢价出|出个|出一台|出一只|出鸡)/i.test(
      title
    ) || /(?:明盘|带价出|剩余价值出|原油出|原邮出|push出|改邮出)/i.test(title));
    const isClosedTrade = /(?:已出|已收|已收到|已卖|已售|不收了|已封帖|已结束|封帖)/i.test(title) || /^(?:【[^】]*】|\[\s*[^\]]*\s*\])?\s*不出/.test(title);
    return {
      title,
      isTradeBoard,
      isSellIntent,
      isBuyIntent,
      isClosedTrade
    };
  }

  // src/hash.ts
  function fnv1aShard(username) {
    const bytes = new TextEncoder().encode(username.trim().toLowerCase());
    let h = 2166136261;
    for (const b of bytes) {
      h ^= b;
      h = Math.imul(h, 16777619) >>> 0;
    }
    return (h & 255).toString(16).padStart(2, "0");
  }

  // src/l2-client.ts
  var L1_CACHE_KEY = "ns_radar_l1_cache_v1";
  var LocalL1Cache = class {
    constructor(ttlMs) {
      this.ttlMs = ttlMs;
    }
    mem = null;
    persistTimer = null;
    load() {
      if (this.mem) return this.mem;
      try {
        this.mem = JSON.parse(GM_getValue(L1_CACHE_KEY, "{}") || "{}");
      } catch {
        this.mem = {};
      }
      return this.mem;
    }
    get(uid) {
      const store = this.load();
      const entry = store[uid];
      if (!entry) return null;
      if (Date.now() - entry.ts > this.ttlMs) {
        delete store[uid];
        this.persist();
        return null;
      }
      return entry.data;
    }
    set(uid, data) {
      const store = this.load();
      store[uid] = { ts: Date.now(), data };
      const keys = Object.keys(store);
      if (keys.length > 600) {
        keys.sort((a, b) => store[a].ts - store[b].ts).slice(0, 150).forEach((k) => delete store[k]);
      }
      this.persist();
    }
    clear() {
      this.mem = {};
      if (this.persistTimer) {
        window.clearTimeout(this.persistTimer);
        this.persistTimer = null;
      }
      GM_setValue(L1_CACHE_KEY, "{}");
    }
    persist() {
      if (this.persistTimer) window.clearTimeout(this.persistTimer);
      this.persistTimer = window.setTimeout(() => {
        this.flush();
      }, 300);
    }
    flush() {
      if (this.persistTimer) {
        window.clearTimeout(this.persistTimer);
        this.persistTimer = null;
      }
      if (!this.mem) return;
      try {
        GM_setValue(L1_CACHE_KEY, JSON.stringify(this.mem));
      } catch {
      }
    }
  };
  var RadarDataClient = class {
    constructor(config2) {
      this.config = config2;
      this.l1Cache = new LocalL1Cache(config2.cacheTtlMs);
      window.addEventListener("pagehide", () => this.l1Cache.flush());
    }
    l1Cache;
    l1Inflight = /* @__PURE__ */ new Map();
    l1FailedUntil = /* @__PURE__ */ new Map();
    l1BackoffUntil = 0;
    l1Waiters = [];
    l1Active = 0;
    l1MaxConcurrency = 2;
    nextSlotAt = 0;
    // L2 静态分片按 shardId ('00'..'ff') 内存缓存（单次会话最多拉取极少分片，每片 ~15KB）
    shardCache = /* @__PURE__ */ new Map();
    shardInflight = /* @__PURE__ */ new Map();
    async acquireL1Slot() {
      if (this.l1Active >= this.l1MaxConcurrency) {
        await new Promise((resolve) => this.l1Waiters.push(resolve));
      }
      this.l1Active++;
      const now = Date.now();
      const wait = Math.max(0, this.nextSlotAt - now);
      this.nextSlotAt = Math.max(now, this.nextSlotAt) + this.config.requestIntervalMs;
      if (wait > 0) {
        await new Promise((r) => setTimeout(r, wait));
      }
    }
    releaseL1Slot() {
      this.l1Active--;
      const next = this.l1Waiters.shift();
      if (next) next();
    }
    clearCache() {
      this.l1Cache.clear();
      this.shardCache.clear();
    }
    getL1Cached(uid) {
      return this.l1Cache.get(uid);
    }
    getL2Cached(username) {
      if (!this.config.enableRssEnrichment || !this.config.dataBaseUrl) return null;
      const clean = username.trim().toLowerCase();
      if (!clean) return null;
      const shardId = fnv1aShard(clean);
      if (!this.shardCache.has(shardId)) return void 0;
      const shard = this.shardCache.get(shardId);
      return shard ? shard[clean] ?? null : null;
    }
    fetchL1(uid) {
      const cached = this.l1Cache.get(uid);
      if (cached) return Promise.resolve(cached);
      const now = Date.now();
      if (now < this.l1BackoffUntil) return Promise.resolve(null);
      const failedUntil = this.l1FailedUntil.get(uid) || 0;
      if (now < failedUntil) return Promise.resolve(null);
      const existing = this.l1Inflight.get(uid);
      if (existing) return existing;
      const task = (async () => {
        await this.acquireL1Slot();
        if (Date.now() < this.l1BackoffUntil) return null;
        try {
          const resp = await fetch(`/api/account/getInfo/${encodeURIComponent(uid)}`, {
            method: "GET",
            credentials: "same-origin",
            headers: { Accept: "application/json" }
          });
          if (resp.status === 429 || resp.status === 403) {
            const retryAfter = Number(resp.headers.get("Retry-After") || 0);
            const pauseMs = retryAfter > 0 ? Math.min(12e4, retryAfter * 1e3) : 3e4;
            this.l1BackoffUntil = Date.now() + pauseMs;
            this.l1FailedUntil.set(uid, Date.now() + 5 * 60 * 1e3);
            return null;
          }
          if (!resp.ok) {
            this.l1FailedUntil.set(uid, Date.now() + 5 * 60 * 1e3);
            return null;
          }
          const json = await resp.json();
          if (json?.success && json?.detail) {
            const detail = {
              created_at: json.detail.created_at,
              coin: Number(json.detail.coin || 0),
              stardust: Number(json.detail.stardust || 0),
              nPost: Number(json.detail.nPost || 0),
              nComment: Number(json.detail.nComment || 0),
              fans: Number(json.detail.fans || 0),
              follows: Number(json.detail.follows || 0),
              rank: typeof json.detail.rank === "number" ? json.detail.rank : void 0,
              isAdmin: Boolean(json.detail.isAdmin)
            };
            this.l1Cache.set(uid, detail);
            return detail;
          }
          this.l1FailedUntil.set(uid, Date.now() + 5 * 60 * 1e3);
          return null;
        } catch {
          this.l1FailedUntil.set(uid, Date.now() + 60 * 1e3);
          return null;
        } finally {
          this.releaseL1Slot();
          this.l1Inflight.delete(uid);
        }
      })();
      this.l1Inflight.set(uid, task);
      return task;
    }
    async fetchL2(username) {
      if (!this.config.enableRssEnrichment || !this.config.dataBaseUrl) {
        return null;
      }
      const clean = username.trim().toLowerCase();
      if (!clean) return null;
      const shardId = fnv1aShard(clean);
      const shard = await this.fetchShard(shardId);
      if (!shard) return null;
      return shard[clean] ?? null;
    }
    fetchShard(shardId) {
      if (this.shardCache.has(shardId)) {
        return Promise.resolve(this.shardCache.get(shardId) ?? null);
      }
      const existing = this.shardInflight.get(shardId);
      if (existing) return existing;
      const base = this.config.dataBaseUrl.replace(/\/+$/, "");
      const url = `${base}/shards/${shardId}.json`;
      const promise = new Promise((resolve) => {
        try {
          GM_xmlhttpRequest({
            method: "GET",
            url,
            timeout: 5e3,
            onload: (res) => {
              if (res.status >= 200 && res.status < 300) {
                try {
                  const parsed = JSON.parse(res.responseText);
                  this.shardCache.set(shardId, parsed);
                  resolve(parsed);
                  return;
                } catch {
                }
              }
              if (res.status === 404) {
                this.shardCache.set(shardId, null);
              }
              resolve(null);
            },
            onerror: () => {
              resolve(null);
            },
            ontimeout: () => {
              resolve(null);
            }
          });
        } catch {
          resolve(null);
        }
      }).finally(() => {
        this.shardInflight.delete(shardId);
      });
      this.shardInflight.set(shardId, promise);
      return promise;
    }
  };

  // src/ui.ts
  function injectStyles() {
    GM_addStyle(`
    @keyframes nsr-fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    /* \u7EDF\u4E00\u540C\u884C\u5FAE\u80F6\u56CA\u7EC4\uFF1A\u76F4\u63A5\u5185\u8054\u5728 .author-info \u53F3\u4FA7\uFF0C\u96F6\u5782\u76F4\u9AD8\u5EA6\u589E\u52A0\uFF0C\u96F6\u9875\u9762\u6296\u52A8 */
    .nsr-cluster {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px;
      margin-left: 6px;
      vertical-align: middle;
      animation: nsr-fade-in 0.16s ease-out;
    }

    /* \u6570\u636E\u4E0E\u6807\u7B7E\u5171\u4EAB\u5B8C\u5168\u4E00\u81F4\u7684\u51E0\u4F55\u5C3A\u5BF8\u3001\u5706\u89D2\u3001\u8FB9\u6846\u4E0E\u5B57\u4F53\u6392\u7248 */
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

    /* \u6781\u7B80\u72B6\u6001\u5706\u70B9\uFF1A\u514B\u5236\u533A\u5206\u8BED\u4E49\uFF0C\u4E0D\u7834\u574F\u6574\u4F53\u7EDF\u4E00\u8D28\u611F */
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

    /* \u697C\u4E3B\u5BA2\u89C2\u63D0\u793A\u6A2A\u5E45\uFF1A\u66F4\u8F7B\u76C8\u514B\u5236\uFF0C\u7EDF\u4E00\u7EC6\u8FB9\u6846\u98CE\u683C */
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

    /* \u8BE6\u60C5\u6D6E\u5C42 */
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
  function escapeHtml(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function safePostId(id) {
    const n = Math.trunc(Number(id));
    return Number.isFinite(n) && n > 0 ? n : 0;
  }
  function formatCompactNum(n) {
    if (n >= 1e4) return `${(n / 1e4).toFixed(1)}w`;
    if (n >= 1e3) return `${(n / 1e3).toFixed(1)}k`;
    return String(n);
  }
  function formatTradeLine(l2) {
    const t180 = Number(l2.t180 || 0);
    const s180 = Number(l2.s180 || 0);
    const b180 = Number(l2.b180 || 0);
    const a180 = Number(l2.a180 || 0);
    const pct = a180 ? Math.round(t180 / a180 * 100) : 0;
    if (t180 === 0) return `\u8FD1 180 \u5929\u4EA4\u6613\u5E16 0`;
    if (s180 === 0 && b180 === 0) {
      return `\u8FD1 180 \u5929\u4EA4\u6613\u5E16 ${t180}\uFF08\u5360\u540C\u671F ${pct}%\uFF09`;
    }
    return `\u8FD1 180 \u5929\u4EA4\u6613\u5E16 ${t180}\uFF08\u51FA ${s180} / \u6536 ${b180}\uFF0C\u5360\u540C\u671F ${pct}%\uFF09`;
  }
  function tradeDirText(dir) {
    if (dir === "sell") return "\xB7\u504F\u51FA";
    if (dir === "buy") return "\xB7\u504F\u6536";
    if (dir === "both") return "\xB7\u53CC\u8FB9";
    return "";
  }
  function collectPills(l1, l2) {
    const pills = [];
    const isAdmin = Boolean(l1?.isAdmin);
    const hasExpose = !isAdmin && Boolean(l2?.exp && l2.exp.length > 0);
    if (hasExpose) {
      pills.push({ text: `\u66DD\u5149\u63D0\u53CA(${l2.exp.length})`, tone: "high" });
    }
    if (l1 && l1.severity === "high") {
      pills.push({ text: "\u6210\u957F\u8F83\u5FEB", tone: "high" });
    } else if (l1 && l1.severity === "medium") {
      pills.push({ text: "\u6210\u957F\u504F\u5FEB", tone: "medium" });
    }
    if (l2?.tags.includes("official_promo")) {
      pills.push({ text: "\u5B98\u65B9\u63A8\u5E7F", tone: "info" });
    } else if (l2?.tags.includes("high_freq_trade")) {
      pills.push({ text: `\u4EA4\u6613\u9AD8\u9891${tradeDirText(l2.tdir)}`, tone: "info" });
    }
    if (l2?.tags.includes("content_creator")) {
      pills.push({ text: "\u6D4B\u8BC4/\u6280\u672F", tone: "positive" });
    }
    if (l2?.tags.includes("giveaway_sharer")) {
      pills.push({ text: "\u798F\u5229\u5206\u4EAB", tone: "positive" });
    }
    if (!hasExpose && l2?.tags.includes("stable_active")) {
      pills.push({ text: "\u957F\u671F\u6D3B\u8DC3", tone: "positive" });
    }
    return pills;
  }
  var activePopover = null;
  function closePopover() {
    if (activePopover) {
      activePopover.remove();
      activePopover = null;
    }
  }
  document.addEventListener("click", (e) => {
    if (activePopover && !activePopover.contains(e.target)) {
      closePopover();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && activePopover) closePopover();
  });
  function openDetailPopover(anchor, username, l1, l2) {
    closePopover();
    const pop = document.createElement("div");
    pop.className = "nsr-popover";
    const allPills = collectPills(l1, l2);
    const pillsHtml = allPills.length ? `<div class="nsr-pop-tags">${allPills.map(
      (p) => `<span class="nsr-chip nsr-chip--${p.tone}"><i class="nsr-dot"></i>${escapeHtml(p.text)}</span>`
    ).join("")}</div>` : "";
    const sections = [];
    if (l1) {
      sections.push(`
      <div class="nsr-pop-grid">
        <div class="nsr-pop-cell"><span class="nsr-pop-cell-k">\u7B49\u7EA7</span><span class="nsr-pop-cell-v">Lv.${l1.rank}</span></div>
        <div class="nsr-pop-cell"><span class="nsr-pop-cell-k">\u6CE8\u518C\u5929\u6570</span><span class="nsr-pop-cell-v">${l1.joinDays ?? "?"} \u5929</span></div>
        <div class="nsr-pop-cell"><span class="nsr-pop-cell-k">\u9E21\u817F</span><span class="nsr-pop-cell-v">${l1.coin}</span></div>
        <div class="nsr-pop-cell"><span class="nsr-pop-cell-k">\u65E5\u5747\u51C0\u589E</span><span class="nsr-pop-cell-v">${l1.netCoinPerDay.toFixed(1)}/\u5929</span></div>
        <div class="nsr-pop-cell"><span class="nsr-pop-cell-k">\u661F\u8FB0</span><span class="nsr-pop-cell-v">${l1.stardust}</span></div>
        <div class="nsr-pop-cell"><span class="nsr-pop-cell-k">\u4E3B\u9898</span><span class="nsr-pop-cell-v">${l1.nPost}</span></div>
        <div class="nsr-pop-cell"><span class="nsr-pop-cell-k">\u8BC4\u8BBA</span><span class="nsr-pop-cell-v">${l1.nComment}</span></div>
        <div class="nsr-pop-cell"><span class="nsr-pop-cell-k">\u7C89\u4E1D/\u5173\u6CE8</span><span class="nsr-pop-cell-v">${l1.fans}/${l1.follows}</span></div>
      </div>
      ${l1.reasons.length ? `<div>\u8BF4\u660E\uFF1A${escapeHtml(l1.reasons.join("\uFF1B"))}</div>` : ""}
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
      const rssLines = [
        `<div><strong>\u516C\u5F00 RSS \u5F52\u6863\uFF082026-02-05 \u8D77\uFF09</strong></div>`,
        `<div>\u5F52\u6863\u516C\u5F00\u5E16 ${tp} \xB7 \u6D3B\u8DC3 ${am} \u4E2A\u6708 \xB7 \u6D4B\u8BC4 ${rv} / \u6280\u672F ${tc} / \u798F\u5229 ${gw}</div>`,
        `<div>${formatTradeLine(l2)}</div>`
      ];
      if (gap >= 90 && p30 > 0) {
        rssLines.push(
          `<div style="opacity:.78;">\u8FD1 30 \u5929\u53D1\u5E16\u524D\u9759\u9ED8 ${gap} \u5929\uFF0C\u8FD1 30 \u5929\u65B0\u589E ${p30} \u5E16\uFF08\u4E0D\u542B\u6743\u9650\u5E16\u4E0E\u56DE\u5E16\uFF09</div>`
        );
      }
      if (!l1?.isAdmin && l2.exp && l2.exp.length > 0) {
        const links = l2.exp.map(
          (item) => `<div>\u2022 <a href="/post-${safePostId(item.id)}-1" target="_blank" rel="noopener">[${escapeHtml(item.d)}] ${escapeHtml(item.t)}</a></div>`
        ).join("");
        rssLines.push(
          `<div style="margin-top:4px;"><strong>\u66DD\u5149\u677F\u63D0\u53CA\uFF08\u542B\u7EA0\u7EB7/\u6F84\u6E05/\u8BEF\u63D0\u53CA\uFF0C\u8BF7\u81EA\u884C\u6838\u5B9E\uFF09\uFF1A</strong>${links}</div>`
        );
      }
      if (l2.rr && l2.rr.length > 0) {
        const links = l2.rr.map(
          (item) => `<div>\u2022 <a href="/post-${safePostId(item.id)}-1" target="_blank" rel="noopener">[${escapeHtml(item.d)}] ${escapeHtml(item.t)}</a></div>`
        ).join("");
        rssLines.push(`<div style="margin-top:4px;"><strong>\u8FD1 30 \u5929\u516C\u5F00\u6D4B\u8BC4\uFF1A</strong>${links}</div>`);
      }
      sections.push(`<div class="nsr-popover-sec">${rssLines.join("")}</div>`);
    } else {
      sections.push(
        `<div class="nsr-popover-sec">\u6682\u65E0\u516C\u5F00 RSS \u4E3B\u9898\u5E16\u5F52\u6863\uFF08\u53EF\u80FD\u4E3A\u7EAF\u672C\u5730\u6A21\u5F0F\uFF0C\u6216\u8BE5\u7528\u6237\u4E3B\u8981\u4EE5\u56DE\u5E16\u4E3A\u4E3B\uFF09\u3002</div>`
      );
    }
    pop.innerHTML = `
    <div class="nsr-popover-head">
      <span>${escapeHtml(username)} \xB7 \u7EDF\u8BA1\u8BE6\u60C5</span>
      <span class="nsr-popover-close" title="\u5173\u95ED">\u2715</span>
    </div>
    ${pillsHtml}
    ${sections.join("")}
    <div class="nsr-popover-note">
      * L2 \u4EC5\u7EDF\u8BA1 2026-02-05 \u8D77\u8FDB\u5165\u516C\u5F00 RSS \u7684\u4E3B\u9898\u5E16\uFF08\u4E0D\u542B\u6743\u9650/\u79C1\u6709\u5E16\u53CA\u56DE\u5E16\uFF09\uFF0C\u4EC5\u4F9B\u6D4F\u89C8\u53C2\u8003\uFF0C\u4E0D\u6784\u6210\u4EFB\u4F55\u4FE1\u7528\u62C5\u4FDD\u6216\u8D1F\u9762\u5B9A\u6027\u3002
    </div>
  `;
    pop.querySelector(".nsr-popover-close")?.addEventListener("click", closePopover);
    document.body.appendChild(pop);
    const rect = anchor.getBoundingClientRect();
    const top = Math.min(window.innerHeight - pop.offsetHeight - 12, rect.bottom + 6);
    const left = Math.min(window.innerWidth - pop.offsetWidth - 12, Math.max(12, rect.left));
    pop.style.top = `${Math.max(12, top)}px`;
    pop.style.left = `${left}px`;
    activePopover = pop;
  }
  function renderInlineBadges(linkEl, username, l1, l2, showStatsChip) {
    const authorInfo = linkEl.closest(".author-info");
    if (!authorInfo) return;
    const pills = collectPills(l1, l2);
    if ((!showStatsChip || !l1) && pills.length === 0) return;
    let cluster = authorInfo.querySelector(":scope > .nsr-cluster");
    if (!cluster) {
      cluster = document.createElement("span");
      cluster.className = "nsr-cluster";
      authorInfo.appendChild(cluster);
    } else {
      cluster.textContent = "";
    }
    const handleClick = (ev) => {
      ev.stopPropagation();
      openDetailPopover(ev.currentTarget, username, l1, l2);
    };
    if (showStatsChip && l1) {
      const metaChip = document.createElement("span");
      metaChip.className = "nsr-chip";
      metaChip.innerHTML = [
        `<span class="nsr-chip-lv">Lv.${l1.rank}</span>`,
        `<span class="nsr-chip-sep">\xB7</span>`,
        `<span>${l1.joinDays ?? "?"}\u5929</span>`,
        `<span class="nsr-chip-sep">\xB7</span>`,
        `<span>${formatCompactNum(l1.coin)}\u9E21\u817F</span>`
      ].join("");
      metaChip.title = "\u70B9\u51FB\u67E5\u770B\u5B8C\u6574 8 \u9879\u8D44\u6599\u4E0E\u516C\u5F00 RSS \u7EDF\u8BA1";
      metaChip.addEventListener("click", handleClick);
      cluster.appendChild(metaChip);
    }
    const visiblePills = pills.slice(0, 2);
    for (const p of visiblePills) {
      const el = document.createElement("span");
      el.className = `nsr-chip nsr-chip--${p.tone}`;
      el.innerHTML = `<i class="nsr-dot"></i><span>${escapeHtml(p.text)}</span>`;
      el.title = "\u70B9\u51FB\u67E5\u770B\u7EDF\u8BA1\u53E3\u5F84\u4E0E\u8BC1\u636E\u94FE\u8BE6\u60C5";
      el.addEventListener("click", handleClick);
      cluster.appendChild(el);
    }
    if (pills.length > 2) {
      const moreChip = document.createElement("span");
      moreChip.className = "nsr-chip";
      moreChip.textContent = `+${pills.length - 2}`;
      moreChip.title = `\u8FD8\u6709 ${pills.length - 2} \u9879\u6807\u7B7E\uFF0C\u70B9\u51FB\u67E5\u770B\u5168\u90E8`;
      moreChip.addEventListener("click", handleClick);
      cluster.appendChild(moreChip);
    }
  }
  function renderOpBanners(metaInfo, l1, l2, postCtx2) {
    if (document.querySelector(".nsr-banner, .nsr-review-bar")) return;
    const postContainer = metaInfo.closest(".nsk-post") || metaInfo.closest("article") || metaInfo.parentElement;
    if (!postContainer) return;
    const contentAnchor = postContainer.querySelector(".post-content, article.post-content, .content") || metaInfo;
    const insertBeforeContent = (node) => {
      if (contentAnchor === metaInfo) metaInfo.after(node);
      else contentAnchor.before(node);
    };
    if ((postCtx2.isTradeBoard || postCtx2.isSellIntent) && l2?.rr && l2.rr.length > 0) {
      const bar = document.createElement("div");
      bar.className = "nsr-review-bar";
      const links = l2.rr.map(
        (r) => `<a href="/post-${safePostId(r.id)}-1" target="_blank" rel="noopener">[${escapeHtml(r.d)}] ${escapeHtml(r.t)}</a>`
      ).join('<span class="nsr-review-sep">\uFF5C</span>');
      bar.innerHTML = `<span><strong>\u9644\uFF1A\u4F5C\u8005\u8FD1\u671F\u516C\u5F00\u6D4B\u8BC4</strong>\uFF08\u4FBF\u6377\u53C2\u8003\uFF09\uFF1A</span>${links}`;
      insertBeforeContent(bar);
    }
    const alerts = [];
    let tone = "info";
    const isTradeContext = postCtx2.isTradeBoard || postCtx2.isSellIntent;
    if (isTradeContext && !l1?.isAdmin && l2?.exp && l2.exp.length > 0) {
      tone = "high";
      const links = l2.exp.slice(0, 2).map(
        (e) => `<a href="/post-${safePostId(e.id)}-1" target="_blank" rel="noopener">[${escapeHtml(e.d)}] ${escapeHtml(e.t)}</a>`
      ).join(" \uFF5C ");
      alerts.push(
        `<strong>\u66DD\u5149\u677F\u6709\u63D0\u53CA\uFF08\u8FD1 365 \u5929\uFF0C\u5C55\u793A ${l2.exp.length} \u5E16\uFF09</strong>\uFF1A${links}\uFF08\u542B\u7EA0\u7EB7\u3001\u6F84\u6E05\u6216\u8BEF\u63D0\u53CA\uFF0C\u8BF7\u70B9\u51FB\u539F\u5E16\u81EA\u884C\u6838\u5B9E\uFF09`
      );
    }
    const isFast = l1 && !l1.isAdmin && l1.severity !== "normal";
    if (isTradeContext && isFast && !postCtx2.isBuyIntent && !postCtx2.isClosedTrade) {
      if (l1.severity === "high") tone = "high";
      else if (tone !== "high") tone = "medium";
      alerts.push(
        `<strong>\u4EA4\u6613\u8F85\u52A9\u63D0\u9192</strong>\uFF1ALv.${l1.rank} / \u6CE8\u518C ${l1.joinDays} \u5929 / \u65E5\u5747\u51C0\u589E ${l1.netCoinPerDay.toFixed(1)} \u9E21\u817F\u3002\u5EFA\u8BAE\u70B9\u8FDB\u4E3B\u9875\u6838\u67E5\u5386\u53F2\u53D1\u5E16\uFF0C\u5927\u989D\u4EA4\u6613\u4F18\u5148\u8D70\u5B98\u65B9\u8BA4\u8BC1\u4E2D\u4ECB\u3002`
      );
    }
    if (alerts.length === 0) return;
    const banner = document.createElement("div");
    banner.className = `nsr-banner nsr-banner--${tone}`;
    banner.innerHTML = `
    <div class="nsr-banner-title">NodeSeek User Radar \xB7 \u5BA2\u89C2\u6570\u636E\u63D0\u793A</div>
    ${alerts.map((a) => `<div>${a}</div>`).join("")}
    <div class="nsr-banner-meta">\u6CE8\uFF1AL2 \u4EC5\u7EDF\u8BA1 2026-02-05 \u8D77\u8FDB\u5165\u516C\u5F00 RSS \u7684\u4E3B\u9898\u5E16\uFF08\u4E0D\u542B\u6743\u9650/\u79C1\u6709\u5E16\u53CA\u56DE\u5E16\uFF09\uFF0C\u4EC5\u4F9B\u53C2\u8003\uFF0C\u4E0D\u6784\u6210\u4FE1\u7528\u62C5\u4FDD\u6216\u8D1F\u9762\u5B9A\u6027\u3002</div>
  `;
    insertBeforeContent(banner);
  }

  // src/main.ts
  var DEFAULT_DATA_BASE_URL = "https://radar.dengshu.ovh/data";
  var config = {
    dataBaseUrl: GM_getValue("cfg_data_base_url", DEFAULT_DATA_BASE_URL) || DEFAULT_DATA_BASE_URL,
    enableRssEnrichment: GM_getValue("cfg_enable_rss", true),
    opOnly: GM_getValue("cfg_op_only", false),
    showTopStatsLine: GM_getValue("cfg_show_top_stats", true),
    requestIntervalMs: 160,
    cacheTtlMs: 12 * 60 * 60 * 1e3
  };
  injectStyles();
  var client = new RadarDataClient(config);
  var postCtx = detectPostContext();
  var pendingRenders = /* @__PURE__ */ new Map();
  var batchTimer = null;
  function flushPendingRenders() {
    batchTimer = null;
    if (pendingRenders.size === 0) return;
    const items = Array.from(pendingRenders.values());
    pendingRenders.clear();
    window.requestAnimationFrame(() => {
      for (const it of items) {
        renderInlineBadges(it.linkEl, it.username, it.l1, it.l2, config.showTopStatsLine);
      }
    });
  }
  function enqueueRender(linkEl, username, l1, l2, immediate = false) {
    if (immediate) {
      renderInlineBadges(linkEl, username, l1, l2, config.showTopStatsLine);
      return;
    }
    pendingRenders.set(linkEl, { linkEl, username, l1, l2 });
    if (batchTimer === null) {
      batchTimer = window.setTimeout(flushPendingRenders, 150);
    }
  }
  async function processAuthorLink(linkEl) {
    if (linkEl.dataset.nsrProcessed) return;
    linkEl.dataset.nsrProcessed = "1";
    const metaInfo = linkEl.closest(".nsk-content-meta-info");
    if (!metaInfo) return;
    const isComment = linkEl.closest(".comment-item, .comments > li") !== null;
    if (isComment && config.opOnly) return;
    const href = linkEl.getAttribute("href") || "";
    const match = href.match(/\/space\/(\d+)/);
    if (!match) return;
    const uid = match[1];
    const username = (linkEl.textContent || "").trim();
    const cachedL1 = client.getL1Cached(uid);
    const cachedL2 = client.getL2Cached(username);
    let l1Analysis = cachedL1 ? analyzeL1(cachedL1) : null;
    let l2Record = cachedL2 === void 0 ? null : cachedL2;
    if (l1Analysis || l2Record) {
      enqueueRender(linkEl, username, l1Analysis, l2Record, true);
    }
    const l1Promise = cachedL1 ? Promise.resolve(cachedL1) : client.fetchL1(uid);
    const l2Promise = cachedL2 !== void 0 ? Promise.resolve(cachedL2) : client.fetchL2(username);
    const [l1Raw, l2Final] = await Promise.all([l1Promise, l2Promise]);
    l1Analysis = l1Raw ? analyzeL1(l1Raw) : null;
    l2Record = l2Final;
    enqueueRender(linkEl, username, l1Analysis, l2Record, !isComment || Boolean(cachedL1));
    if (!isComment) {
      renderOpBanners(metaInfo, l1Analysis, l2Record, postCtx);
    }
  }
  var io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        io.unobserve(entry.target);
        void processAuthorLink(entry.target);
      }
    },
    { rootMargin: "320px 0px" }
  );
  function scanAuthors() {
    const links = document.querySelectorAll(
      '.nsk-content-meta-info .author-info > a[href*="/space/"]'
    );
    links.forEach((link) => {
      if (link.dataset.nsrObserved || link.dataset.nsrProcessed) return;
      link.dataset.nsrObserved = "1";
      const isComment = link.closest(".comment-item, .comments > li") !== null;
      const uid = (link.getAttribute("href") || "").match(/\/space\/(\d+)/)?.[1];
      const hasL1Cache = Boolean(uid && client.getL1Cached(uid));
      if (!isComment || hasL1Cache) {
        void processAuthorLink(link);
      } else if (!config.opOnly) {
        io.observe(link);
      }
    });
  }
  var scanTimer = null;
  var mo = new MutationObserver(() => {
    if (scanTimer) window.clearTimeout(scanTimer);
    scanTimer = window.setTimeout(scanAuthors, 200);
  });
  mo.observe(document.body, { childList: true, subtree: true });
  GM_registerMenuCommand(
    `\u8FD0\u884C\u6A21\u5F0F\uFF1A\u5F53\u524D${config.enableRssEnrichment ? "\u53CC\u8F68(\u672C\u5730+\u516C\u5F00RSS)" : "\u7EAF\u672C\u5730\u6A21\u5F0F"}`,
    () => {
      GM_setValue("cfg_enable_rss", !config.enableRssEnrichment);
      location.reload();
    }
  );
  GM_registerMenuCommand("\u8BBE\u7F6E\u516C\u5F00 RSS \u9759\u6001\u6570\u636E\u6E90\u5730\u5740", () => {
    const next = window.prompt(
      "\u8BF7\u8F93\u5165\u9759\u6001\u6570\u636E\u76EE\u5F55 URL\uFF08\u9ED8\u8BA4 https://radar.dengshu.ovh/data\uFF09\uFF1A",
      config.dataBaseUrl
    );
    if (next !== null) {
      GM_setValue("cfg_data_base_url", next.trim());
      location.reload();
    }
  });
  GM_registerMenuCommand(
    `\u68C0\u6D4B\u8303\u56F4\uFF1A\u5F53\u524D${config.opOnly ? "\u4EC5\u697C\u4E3B" : "\u697C\u4E3B+\u8BC4\u8BBA\u533A"}`,
    () => {
      GM_setValue("cfg_op_only", !config.opOnly);
      location.reload();
    }
  );
  GM_registerMenuCommand(
    `\u7528\u6237\u540D\u65C1\u7CBE\u7B80\u8D44\u6599\uFF1A\u5F53\u524D${config.showTopStatsLine ? "\u663E\u793A" : "\u9690\u85CF"}`,
    () => {
      GM_setValue("cfg_show_top_stats", !config.showTopStatsLine);
      location.reload();
    }
  );
  GM_registerMenuCommand("\u6E05\u7A7A\u672C\u5730\u7F13\u5B58", () => {
    client.clearCache();
    window.alert("\u5DF2\u6E05\u7A7A NodeSeek User Radar \u7F13\u5B58\uFF0C\u5237\u65B0\u9875\u9762\u751F\u6548\u3002");
  });
  scanAuthors();
})();
