// ==UserScript==
// @name         NodeSeek User Radar (公开 RSS 画像与交易辅助雷达)
// @name:zh-CN   NodeSeek User Radar (公开 RSS 画像与交易辅助雷达)
// @namespace    https://github.com/dengshu2/nodeseek-user-radar
// @version      0.3.9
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
  var VETERAN_EXEMPT_DAYS = 180;
  var LEVEL_DAY_THRESHOLDS = {
    3: 35,
    4: 75,
    5: 120,
    6: 180
  };
  var FAST_COIN_PER_DAY_WITH_LEVEL = 18;
  var FAST_COIN_PER_DAY_EXTREME = 25;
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
    if (!isAdmin && !isHighQualityCreator && rank >= 3 && joinDays <= VETERAN_EXEMPT_DAYS) {
      const dayLimit = LEVEL_DAY_THRESHOLDS[rank] ?? VETERAN_EXEMPT_DAYS;
      if (joinDays <= dayLimit && netCoinPerDay >= FAST_COIN_PER_DAY_WITH_LEVEL) {
        severity = "fast";
        reasons.push(`\u6CE8\u518C ${joinDays} \u5929\u8FBE Lv.${rank}\uFF08\u65E5\u5747\u51C0\u589E ${netCoinPerDay.toFixed(1)} \u9E21\u817F\uFF09`);
      } else if (netCoinPerDay >= FAST_COIN_PER_DAY_EXTREME) {
        severity = "fast";
        reasons.push(`\u6CE8\u518C ${joinDays} \u5929\u65E5\u5747\u51C0\u589E ${netCoinPerDay.toFixed(1)} \u9E21\u817F`);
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
    const isTradeBoard = /\/categories\/(?:trade|carpool)\b/i.test(categoryHref) || categoryText === "\u4EA4\u6613" || categoryText === "\u62FC\u8F66";
    const isBuyIntent = /^(?:【[^】]*】|\[\s*[^\]]*\s*\])?\s*(?:(?:高?溢价|诚心|明盘|带价|\d+(?:\.\d+)?\s*[rR元刀uU]?)\s*)?(?:收|求购|求收|求|蹲)/i.test(
      title
    ) || /(?:求.{0,6}(?:台|个|只|枚|份|鸡|车|车位)|求购|求上车|求车位|诚心收|溢价收|高价收|蹲一个|蹲个|蹲车|收一台|收一只)/.test(title);
    const isSellIntent = !isBuyIntent && (/(?:^|[\s【\[])(?:出|出售|卖|转让|割爱|明盘|低价出|折价出|平价出|溢价出|出个|出一台|出一只|出鸡|发车|拼车|招合租)/i.test(
      title
    ) || /(?:明盘|带价出|剩余价值出|原油出|原邮出|push出|改邮出)/i.test(title));
    const isClosedTrade = /(?:已出|已收|已收到|已卖|已售|不收了|已封帖|已结束|封帖|已满|满车|封车)/i.test(title) || /^(?:【[^】]*】|\[\s*[^\]]*\s*\])?\s*不出/.test(title);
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
  var L1_BACKOFF_KEY = "ns_radar_l1_backoff_until_v1";
  var DEFAULT_BACKOFF_MS = 90 * 1e3;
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
    getBackoffUntil() {
      try {
        const stored = Number(GM_getValue(L1_BACKOFF_KEY, 0) || 0);
        if (stored > this.l1BackoffUntil) {
          this.l1BackoffUntil = stored;
        }
      } catch {
      }
      return this.l1BackoffUntil;
    }
    triggerBackoff(pauseMs) {
      const until = Date.now() + pauseMs;
      if (until > this.l1BackoffUntil) {
        this.l1BackoffUntil = until;
        try {
          GM_setValue(L1_BACKOFF_KEY, until);
        } catch {
        }
      }
    }
    // L2 静态分片按 shardId ('00'..'ff') 内存 + sessionStorage 30 分钟缓存（刷新 0ms 直出）
    shardCache = /* @__PURE__ */ new Map();
    shardInflight = /* @__PURE__ */ new Map();
    l2SessionTtlMs = 30 * 60 * 1e3;
    readShardSession(shardId) {
      try {
        const raw = sessionStorage.getItem(`nsr_l2_${shardId}`);
        if (!raw) return void 0;
        const parsed = JSON.parse(raw);
        if (Date.now() - parsed.ts > this.l2SessionTtlMs) {
          sessionStorage.removeItem(`nsr_l2_${shardId}`);
          return void 0;
        }
        this.shardCache.set(shardId, parsed.data);
        return parsed.data;
      } catch {
        return void 0;
      }
    }
    writeShardSession(shardId, data) {
      try {
        sessionStorage.setItem(`nsr_l2_${shardId}`, JSON.stringify({ ts: Date.now(), data }));
      } catch {
      }
    }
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
      this.l1BackoffUntil = 0;
      try {
        GM_setValue(L1_BACKOFF_KEY, 0);
      } catch {
      }
      try {
        const toRemove = [];
        for (let i = 0; i < sessionStorage.length; i++) {
          const k = sessionStorage.key(i);
          if (k && k.startsWith("nsr_l2_")) toRemove.push(k);
        }
        for (const k of toRemove) sessionStorage.removeItem(k);
      } catch {
      }
    }
    getL1Cached(uid) {
      return this.l1Cache.get(uid);
    }
    getL2Cached(username) {
      if (!this.config.enableRssEnrichment || !this.config.dataBaseUrl) return null;
      const clean = username.trim().toLowerCase();
      if (!clean) return null;
      const shardId = fnv1aShard(clean);
      if (!this.shardCache.has(shardId)) {
        const fromSession = this.readShardSession(shardId);
        if (fromSession === void 0) return void 0;
      }
      const shard = this.shardCache.get(shardId);
      return shard && Object.prototype.hasOwnProperty.call(shard, clean) ? shard[clean] : null;
    }
    fetchL1(uid) {
      const cached = this.l1Cache.get(uid);
      if (cached) return Promise.resolve(cached);
      const now = Date.now();
      if (now < this.getBackoffUntil()) return Promise.resolve(null);
      const failedUntil = this.l1FailedUntil.get(uid) || 0;
      if (now < failedUntil) return Promise.resolve(null);
      const existing = this.l1Inflight.get(uid);
      if (existing) return existing;
      const task = (async () => {
        await this.acquireL1Slot();
        try {
          if (Date.now() < this.getBackoffUntil()) return null;
          const resp = await fetch(`/api/account/getInfo/${encodeURIComponent(uid)}`, {
            method: "GET",
            credentials: "same-origin",
            headers: { Accept: "application/json" }
          });
          if (resp.status === 429 || resp.status === 403) {
            const retryAfter = Number(resp.headers.get("Retry-After") || 0);
            const pauseMs = retryAfter > 0 ? Math.min(18e4, Math.max(DEFAULT_BACKOFF_MS, retryAfter * 1e3)) : DEFAULT_BACKOFF_MS;
            this.triggerBackoff(pauseMs);
            this.l1FailedUntil.set(uid, Date.now() + 5 * 60 * 1e3);
            return null;
          }
          if (!resp.ok) {
            this.l1FailedUntil.set(uid, Date.now() + 5 * 60 * 1e3);
            return null;
          }
          const contentType = (resp.headers.get("content-type") || "").toLowerCase();
          if (!contentType.includes("application/json")) {
            this.triggerBackoff(DEFAULT_BACKOFF_MS);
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
      return Object.prototype.hasOwnProperty.call(shard, clean) ? shard[clean] : null;
    }
    fetchShard(shardId) {
      if (this.shardCache.has(shardId)) {
        return Promise.resolve(this.shardCache.get(shardId) ?? null);
      }
      const fromSession = this.readShardSession(shardId);
      if (fromSession !== void 0) {
        return Promise.resolve(fromSession);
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
                  this.writeShardSession(shardId, parsed);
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

    /* \u539F\u751F\u65E0\u6846\u5143\u4FE1\u606F\u884C\uFF1A\u76F4\u63A5\u878D\u5165 .content-info\uFF08\u65F6\u95F4/\u7248\u5757\u884C\u672B\u5C3E\uFF09\uFF0C\u96F6\u8FB9\u6846\u96F6\u5E95\u8272\uFF0C\u5F7B\u5E95\u65E0\u611F\u4E0D\u62A2\u620F */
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

    /* \u4EC5\u9760 4.5px \u4F4E\u9971\u548C\u5FAE\u70B9\u533A\u5206\u8BED\u4E49\uFF08\u5168\u7AD9\u96F6\u7EA2\u5B57\uFF0C\u514B\u5236\u65E0\u8B66\u62A5\u611F\uFF09 */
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
    .dark-layout .nsr-dot--positive { background: #34d399; opacity: 0.68; }
    .dark-layout .nsr-dot--info { background: #38bdf8; opacity: 0.72; }
    .dark-layout .nsr-dot--warn { background: #fbbf24; opacity: 0.78; }

    /* \u8BE6\u60C5\u6D6E\u5C42\u5185\u7684\u5C0F\u80F6\u56CA\uFF08\u4EC5\u5728\u4E3B\u52A8\u70B9\u51FB\u5C55\u5F00\u65F6\u51FA\u73B0\uFF09 */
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
    .nsr-banner--medium { background: rgba(245, 158, 11, 0.055); border-left-color: #d97706; color: #78350f; }
    .nsr-banner--info { background: rgba(14, 165, 233, 0.05); border-left-color: #0ea5e9; color: #0c4a6e; }
    .dark-layout .nsr-banner { border-color: rgba(255, 255, 255, 0.08); }
    .dark-layout .nsr-banner--medium { background: rgba(245, 158, 11, 0.08); border-left-color: #fbbf24; color: #fde68a; }
    .dark-layout .nsr-banner--info { background: rgba(56, 189, 248, 0.09); border-left-color: #38bdf8; color: #bae6fd; }
    .nsr-banner-title { font-weight: 600; font-size: 12px; opacity: 0.88; margin-bottom: 4px; }
    .nsr-banner-meta { font-size: 11px; opacity: 0.7; margin-top: 5px; }
    .nsr-banner a { color: inherit; text-decoration: underline; text-underline-offset: 2px; }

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
      pills.push({ text: `\u66DD\u5149\u8BB0\u5F55(${l2.exp.length})`, tone: "warn" });
    }
    if (l1 && l1.severity === "fast") {
      pills.push({ text: "\u6210\u957F\u8F83\u5FEB", tone: "warn" });
    }
    if (l2?.tags.includes("high_freq_trade")) {
      pills.push({ text: `\u4EA4\u6613\u9AD8\u9891${tradeDirText(l2.tdir)}`, tone: "info" });
    }
    if (l2?.tags.includes("content_creator")) {
      pills.push({ text: "\u6D4B\u8BC4/\u6280\u672F", tone: "positive" });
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
      (p) => `<span class="nsr-pop-chip"><i class="nsr-dot nsr-dot--${p.tone}"></i>${escapeHtml(p.text)}</span>`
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
      const am = Number(l2.am || 0);
      const rv = Number(l2.rv || 0);
      const tc = Number(l2.tc || 0);
      const t180 = Number(l2.t180 || 0);
      const a180 = Number(l2.a180 || 0);
      const pct180 = a180 ? Math.round(t180 / a180 * 100) : 0;
      const summaryParts = [];
      if (am > 0) summaryParts.push(`\u8DE8 ${am} \u4E2A\u6708\u6709\u516C\u5F00\u4E3B\u9898\u5E16`);
      if (t180 > 0) summaryParts.push(`\u8FD1\u534A\u5E74\u53D1\u8FC7 ${t180} \u7BC7\u4EA4\u6613\u5E16\uFF08\u5360\u540C\u671F ${pct180}%\uFF09`);
      const contribParts = [];
      if (rv > 0) contribParts.push(`\u6D4B\u8BC4 ${rv} \u7BC7`);
      if (tc > 0) contribParts.push(`\u6280\u672F ${tc} \u7BC7`);
      if (contribParts.length > 0) {
        summaryParts.push(`\u5185\u5BB9\u8D21\u732E\uFF1A${contribParts.join(" \xB7 ")}`);
      }
      const rssLines = [`<div><strong>\u8FD1\u671F\u516C\u5F00\u52A8\u6001</strong></div>`];
      if (summaryParts.length > 0) {
        for (const line of summaryParts) {
          rssLines.push(`<div>\xB7 ${line}</div>`);
        }
      } else {
        rssLines.push(`<div style="opacity:.78;">\u8FD1\u671F\u516C\u5F00\u4E3B\u9898\u5E16\u8F83\u5C11\uFF08\u4EE5\u65E5\u5E38\u6D4F\u89C8\u6216\u56DE\u5E16\u4E3A\u4E3B\uFF09</div>`);
      }
      if (!l1?.isAdmin && l2.exp && l2.exp.length > 0) {
        const links = l2.exp.map(
          (item) => `<div>\xB7 <a href="/post-${safePostId(item.id)}-1" target="_blank" rel="noopener">[${escapeHtml(item.d)}] ${escapeHtml(item.t)}</a></div>`
        ).join("");
        rssLines.push(
          `<div style="margin-top:6px;"><strong>\u66DD\u5149\u677F\u76F8\u5173\u8BB0\u5F55\uFF08\u542B\u7EA0\u7EB7/\u6F84\u6E05/\u8BEF\u63D0\u53CA\uFF0C\u8BF7\u6838\u5B9E\uFF09\uFF1A</strong>${links}</div>`
        );
      }
      sections.push(`<div class="nsr-popover-sec">${rssLines.join("")}</div>`);
    } else {
      sections.push(
        `<div class="nsr-popover-sec" style="opacity:.78;">\u6682\u65E0\u8FD1\u671F\u516C\u5F00\u4E3B\u9898\u5E16\u8BB0\u5F55\uFF08\u53EF\u80FD\u4E3A\u7EAF\u672C\u5730\u6A21\u5F0F\uFF0C\u6216\u5E73\u65F6\u4EE5\u56DE\u5E16\u4E3A\u4E3B\uFF09\u3002</div>`
      );
    }
    pop.innerHTML = `
    <div class="nsr-popover-head">
      <span>${escapeHtml(username)} \xB7 \u516C\u5F00\u8D44\u6599</span>
      <span class="nsr-popover-close" title="\u5173\u95ED">\u2715</span>
    </div>
    ${pillsHtml}
    ${sections.join("")}
    <div class="nsr-popover-note">
      * \u4EC5\u7EDF\u8BA1\u8FD1\u9636\u6BB5\u516C\u5F00\u4E3B\u9898\u5E16\uFF08\u4E0D\u542B\u56DE\u5E16\u4E0E\u6743\u9650\u5E16\uFF09\uFF0C\u4EC5\u4F9B\u6D4F\u89C8\u53C2\u8003\uFF0C\u4E0D\u6784\u6210\u4FE1\u7528\u62C5\u4FDD\u6216\u8D1F\u9762\u5B9A\u6027\u3002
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
  function renderInlineBadges(linkEl, username, l1, l2, postCtx2, showStatsChip) {
    const metaInfo = linkEl.closest(".nsk-content-meta-info");
    if (!metaInfo) return;
    const host = metaInfo.querySelector(".content-info") || linkEl.closest(".author-info");
    if (!host) return;
    const pills = collectPills(l1, l2);
    if ((!showStatsChip || !l1) && pills.length === 0) return;
    let container = host.querySelector(":scope > .nsr-meta");
    if (!container) {
      container = document.createElement("span");
      container.className = "nsr-meta";
      container.title = "\u70B9\u51FB\u67E5\u770B\u516C\u5F00\u8D44\u6599\u4E0E\u8FD1\u671F\u52A8\u6001";
      host.appendChild(container);
    } else {
      container.textContent = "";
    }
    container.onclick = (ev) => {
      ev.stopPropagation();
      openDetailPopover(container, username, l1, l2);
    };
    let hasPrev = false;
    const appendSep = () => {
      if (!hasPrev) {
        hasPrev = true;
        return;
      }
      const sep = document.createElement("span");
      sep.className = "nsr-meta-sep";
      sep.textContent = "\xB7";
      container.appendChild(sep);
    };
    if (showStatsChip && l1) {
      appendSep();
      const statsEl = document.createElement("span");
      statsEl.className = "nsr-meta-item nsr-meta-stats";
      statsEl.textContent = `Lv.${l1.rank} \xB7 ${l1.joinDays ?? "?"}\u5929 \xB7 ${formatCompactNum(l1.coin)}\u9E21\u817F`;
      container.appendChild(statsEl);
    }
    const visiblePills = pills.slice(0, 2);
    for (const p of visiblePills) {
      appendSep();
      const el = document.createElement("span");
      el.className = "nsr-meta-item";
      el.innerHTML = `<i class="nsr-dot nsr-dot--${p.tone}"></i><span>${escapeHtml(p.text)}</span>`;
      container.appendChild(el);
    }
    if (pills.length > 2) {
      appendSep();
      const more = document.createElement("span");
      more.className = "nsr-meta-item";
      more.textContent = `+${pills.length - 2}`;
      container.appendChild(more);
    }
  }
  function renderOpBanners(metaInfo, l1, l2, postCtx2) {
    if (document.querySelector(".nsr-banner")) return;
    const postContainer = metaInfo.closest(".nsk-post") || metaInfo.closest("article") || metaInfo.parentElement;
    if (!postContainer) return;
    const contentAnchor = postContainer.querySelector(".post-content, article.post-content, .content") || metaInfo;
    const insertBeforeContent = (node) => {
      if (contentAnchor === metaInfo) metaInfo.after(node);
      else contentAnchor.before(node);
    };
    const alerts = [];
    let tone = "info";
    const isTradeContext = postCtx2.isTradeBoard || postCtx2.isSellIntent;
    if (isTradeContext && !l1?.isAdmin && l2?.exp && l2.exp.length > 0) {
      tone = "medium";
      const links = l2.exp.slice(0, 2).map(
        (e) => `<a href="/post-${safePostId(e.id)}-1" target="_blank" rel="noopener">[${escapeHtml(e.d)}] ${escapeHtml(e.t)}</a>`
      ).join(" \uFF5C ");
      alerts.push(
        `<strong>\u66DD\u5149\u677F\u76F8\u5173\u8BB0\u5F55\uFF08\u8FD1 365 \u5929\uFF0C\u5C55\u793A ${l2.exp.length} \u5E16\uFF09</strong>\uFF1A${links}\uFF08\u542B\u7EA0\u7EB7\u3001\u6F84\u6E05\u6216\u8BEF\u63D0\u53CA\uFF0C\u8BF7\u70B9\u51FB\u539F\u5E16\u81EA\u884C\u6838\u5B9E\uFF09`
      );
    }
    const isFast = l1 && !l1.isAdmin && l1.severity === "fast";
    if (isTradeContext && isFast && !postCtx2.isBuyIntent && !postCtx2.isClosedTrade) {
      tone = "medium";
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
    opOnly: false,
    showTopStatsLine: true,
    requestIntervalMs: 0,
    // 楼主优先直出；评论区由视口懒加载 + 2 并发 450ms 批次节流控制
    cacheTtlMs: 24 * 60 * 60 * 1e3
  };
  injectStyles();
  var client = new RadarDataClient(config);
  var postCtx = detectPostContext();
  var BATCH_SIZE = 2;
  var BATCH_DELAY_MS = 450;
  var isBatchRunning = false;
  var pendingQueue = [];
  var observedEntries = /* @__PURE__ */ new WeakMap();
  var commentObserver = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(
    (items) => {
      let added = false;
      for (const item of items) {
        if (!item.isIntersecting) continue;
        const entry = observedEntries.get(item.target);
        commentObserver?.unobserve(item.target);
        if (!entry) continue;
        observedEntries.delete(item.target);
        const cachedL1 = client.getL1Cached(entry.uid);
        const cachedL2 = client.getL2Cached(entry.username);
        if (cachedL1 && cachedL2 !== void 0) {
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
    { rootMargin: "250px 0px" }
  ) : null;
  function enqueueEntry(entry, highPriority = false) {
    if (highPriority) {
      pendingQueue.unshift(entry);
    } else {
      pendingQueue.push(entry);
    }
    void drainQueue();
  }
  function renderEntry(entry, l1, l2) {
    renderInlineBadges(entry.linkEl, entry.username, l1, l2, postCtx, config.showTopStatsLine);
    if (!entry.isComment) {
      renderOpBanners(entry.metaInfo, l1, l2, postCtx);
    }
  }
  async function drainQueue() {
    if (isBatchRunning) return;
    isBatchRunning = true;
    try {
      while (pendingQueue.length > 0) {
        const batchByUid = /* @__PURE__ */ new Map();
        while (pendingQueue.length > 0 && batchByUid.size < BATCH_SIZE) {
          const entry = pendingQueue.shift();
          const list = batchByUid.get(entry.uid) || [];
          list.push(entry);
          batchByUid.set(entry.uid, list);
        }
        const tasks = Array.from(batchByUid.entries()).map(async ([uid, entries]) => {
          const username = entries[0].username;
          const [l1Raw, l2Rec] = await Promise.all([
            client.fetchL1(uid),
            client.fetchL2(username)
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
  function scanAuthors() {
    const links = document.querySelectorAll(
      '.nsk-content-meta-info .author-info > a[href*="/space/"]'
    );
    for (const linkEl of links) {
      if (linkEl.dataset.nsrProcessed) continue;
      linkEl.dataset.nsrProcessed = "1";
      const metaInfo = linkEl.closest(".nsk-content-meta-info");
      if (!metaInfo) continue;
      const href = linkEl.getAttribute("href") || "";
      const match = href.match(/\/space\/(\d+)/);
      if (!match) continue;
      const entry = {
        linkEl,
        metaInfo,
        isComment: linkEl.closest(".comment-item, .comments > li") !== null,
        uid: match[1],
        username: (linkEl.textContent || "").trim()
      };
      const cachedL1 = client.getL1Cached(entry.uid);
      const cachedL2 = client.getL2Cached(entry.username);
      if (cachedL1 && cachedL2 !== void 0) {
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
      if (!entry.isComment || !commentObserver) {
        enqueueEntry(entry, !entry.isComment);
      } else {
        observedEntries.set(entry.metaInfo, entry);
        commentObserver.observe(entry.metaInfo);
      }
    }
  }
  var scanTimer = null;
  var mo = new MutationObserver(() => {
    if (scanTimer) window.clearTimeout(scanTimer);
    scanTimer = window.setTimeout(scanAuthors, 150);
  });
  mo.observe(document.body, { childList: true, subtree: true });
  GM_registerMenuCommand(
    `\u8FD0\u884C\u6A21\u5F0F\uFF1A\u5F53\u524D${config.enableRssEnrichment ? "\u53CC\u8F68\uFF08\u672C\u5730+\u516C\u5F00\u5F52\u6863\uFF09" : "\u7EAF\u672C\u5730\u6A21\u5F0F"}`,
    () => {
      GM_setValue("cfg_enable_rss", !config.enableRssEnrichment);
      location.reload();
    }
  );
  GM_registerMenuCommand("\u6E05\u7A7A\u672C\u5730\u7F13\u5B58", () => {
    client.clearCache();
    window.alert("\u5DF2\u6E05\u7A7A NodeSeek User Radar \u7F13\u5B58\uFF0C\u5237\u65B0\u9875\u9762\u751F\u6548\u3002");
  });
  scanAuthors();
})();
