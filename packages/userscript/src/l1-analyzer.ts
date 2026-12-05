import type { L1Analysis, L1UserInfo, PostContext } from './types';

const LEVEL_DAY_THRESHOLDS: Record<number, { high: number; medium: number }> = {
  2: { high: 15, medium: 28 },
  3: { high: 45, medium: 75 },
  4: { high: 100, medium: 150 },
  5: { high: 160, medium: 230 },
  6: { high: 240, medium: 330 },
};

const COIN_PER_DAY_THRESHOLDS = { high: 20, medium: 13 };
const QUALITY_EXEMPT_EXTRA_PER_ACT = 2.2;

export function analyzeL1(user: L1UserInfo): L1Analysis {
  const joinDays = user.created_at
    ? Math.max(1, Math.ceil((Date.now() - new Date(user.created_at).getTime()) / 86400000))
    : null;
  const coin = Number(user.coin || 0);
  const stardust = Number(user.stardust || 0);
  const rank =
    typeof user.rank === 'number'
      ? user.rank
      : Math.min(6, Math.floor(Math.sqrt(Math.max(0, coin)) / 10));
  const nPost = Number(user.nPost || 0);
  const nComment = Number(user.nComment || 0);
  const fans = Number(user.fans || 0);
  const follows = Number(user.follows || 0);
  const totalAct = nPost + nComment;

  if (!joinDays) {
    return {
      severity: 'normal',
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
      reasons: [],
    };
  }

  const netCoins = Math.max(0, coin - 90);
  const netCoinPerDay = netCoins / joinDays;
  const dailyAct = totalAct / joinDays;

  const estBaseCoins =
    90 +
    Math.min(nComment, joinDays * 20) * 1 +
    Math.min(nPost, joinDays * 4) * 5 +
    joinDays * 5;
  const extraCoins = Math.max(0, coin - estBaseCoins);
  const extraPerAct = totalAct > 0 ? extraCoins / totalAct : 0;
  // 额外获赞鸡腿高，或粉丝数较高且星辰/发言比健康时视为社区高认可创作者
  const isHighQualityCreator =
    (totalAct >= 15 && extraPerAct >= QUALITY_EXEMPT_EXTRA_PER_ACT) ||
    (fans >= 30 && stardust >= 100 && dailyAct < 25);

  const reasons: string[] = [];
  let severity: 'normal' | 'medium' | 'high' = 'normal';

  if (rank >= 2) {
    const th = LEVEL_DAY_THRESHOLDS[rank] || LEVEL_DAY_THRESHOLDS[6];
    // 必须同时具备较快的日均净增速率（>= 10 鸡腿/天）才按天数触发，避免误伤 300 天日均 8 鸡腿的正常老用户
    if (joinDays <= th.high && netCoinPerDay >= 13) {
      severity = 'high';
      reasons.push(`注册 ${joinDays} 天达 Lv.${rank}（日均净增 ${netCoinPerDay.toFixed(1)} 鸡腿）`);
    } else if (joinDays <= th.medium && netCoinPerDay >= 10) {
      severity = 'medium';
      reasons.push(`注册 ${joinDays} 天达 Lv.${rank}（日均净增 ${netCoinPerDay.toFixed(1)} 鸡腿）`);
    }

    if (netCoinPerDay >= COIN_PER_DAY_THRESHOLDS.high) {
      severity = 'high';
      if (!reasons.length) reasons.push(`日均净增 ${netCoinPerDay.toFixed(1)} 鸡腿`);
    } else if (netCoinPerDay >= COIN_PER_DAY_THRESHOLDS.medium && severity === 'normal') {
      severity = 'medium';
      reasons.push(`日均净增 ${netCoinPerDay.toFixed(1)} 鸡腿`);
    }

    if (dailyAct >= 20 && extraPerAct < 1.0) {
      reasons.push(`日均发言 ${dailyAct.toFixed(1)} 条（基础积分占比偏高）`);
      if (severity === 'medium') severity = 'high';
    }

    if (isHighQualityCreator && severity !== 'normal') {
      severity = severity === 'high' ? 'medium' : 'normal';
      reasons.push(`社区获赞较高（额外鸡腿/发言=${extraPerAct.toFixed(2)}），已自动降级`);
    }
  }

  return {
    severity,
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
    reasons,
  };
}

const DISPUTE_ASSET_RULES: Array<{ label: string; pattern: RegExp }> = [
  { label: 'AI 成品号/订阅', pattern: /(?:claude|chatgpt|gpt\s*plus|openai|codex|cursor|gemini\s*pro|copilot)\s*(?:号|账号|成品|订阅|代充|合租|拼车|pro|plus|team|max)|成品号|api\s*号/i },
  { label: '拼车/合租', pattern: /拼车|合租|车位|发车|上车|家庭组/i },
  { label: '甲骨文/云账号', pattern: /甲骨文|龟壳|(?:oracle|gcp|aws|azure|do)\s*(?:号|账号|成品|鸡)/i },
  { label: '虚拟卡/代充', pattern: /虚拟卡|代充|代付|代开|u\s*卡|bybit|wise/i },
];

export function detectPostContext(): PostContext {
  const titleEl = document.querySelector('h1, .post-title, .nsk-post h1');
  const title = (titleEl?.textContent || document.title || '').trim();

  const categoryLink = document.querySelector(
    '.nsk-content-meta-info a[href*="/categories/"], .post-category a'
  );
  const categoryHref = categoryLink?.getAttribute('href') || '';
  const categoryText = (categoryLink?.textContent || '').trim();
  const isTradeBoard =
    /\/categories\/trade\b/i.test(categoryHref) || categoryText === '交易';
  const isCarpoolBoard =
    /\/categories\/carpool\b/i.test(categoryHref) || categoryText === '拼车';

  const isBuyIntent =
    /^(?:【[^】]*】|\[\s*[^\]]*\s*\])?\s*(?:收|求购|高价收|诚心收|收个|收一台|收只|收鸡|求收)/i.test(
      title
    ) || /(?:求购|诚心收|收一台|收一只)/.test(title);
  const isSellIntent =
    !isBuyIntent &&
    (/(?:^|[\s【\[])(?:出|出售|卖|转让|割爱|明盘|低价出|折价出|平价出|溢价出|出个|出一台|出一只|出鸡)/i.test(
      title
    ) ||
      /(?:明盘|带价出|剩余价值出|原油出|原邮出|push出|改邮出)/i.test(title));

  const disputeAssetLabels: string[] = [];
  if (isTradeBoard || isCarpoolBoard || isSellIntent) {
    for (const rule of DISPUTE_ASSET_RULES) {
      if (rule.pattern.test(title)) {
        disputeAssetLabels.push(rule.label);
      }
    }
  }

  return {
    title,
    isTradeBoard,
    isSellIntent,
    isBuyIntent,
    isHighDisputeAsset: disputeAssetLabels.length > 0,
    disputeAssetLabels,
  };
}
