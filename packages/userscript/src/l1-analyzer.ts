import type { L1Analysis, L1UserInfo, PostContext } from './types';

// 仅针对短期快速升级账号（注册满 240 天的老号绝不触发成长较快/偏快）
const VETERAN_EXEMPT_DAYS = 240;

const LEVEL_DAY_THRESHOLDS: Record<number, { high: number; medium: number }> = {
  2: { high: 12, medium: 20 },
  3: { high: 35, medium: 55 },
  4: { high: 75, medium: 110 },
  5: { high: 120, medium: 170 },
  6: { high: 160, medium: 210 },
};

const COIN_PER_DAY_THRESHOLDS = { high: 25, medium: 18 };
const QUALITY_EXEMPT_EXTRA_PER_ACT = 2.0;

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
  const isAdmin = Boolean(user.isAdmin);
  const totalAct = nPost + nComment;

  if (!joinDays) {
    return {
      severity: 'normal',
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
    (fans >= 25 && stardust >= 80 && dailyAct < 25);

  const reasons: string[] = [];
  let severity: 'normal' | 'medium' | 'high' = 'normal';

  if (!isAdmin && rank >= 2 && joinDays <= VETERAN_EXEMPT_DAYS) {
    const th = LEVEL_DAY_THRESHOLDS[rank] || LEVEL_DAY_THRESHOLDS[6];
    if (joinDays <= th.high && netCoinPerDay >= 16) {
      severity = 'high';
      reasons.push(`注册 ${joinDays} 天达 Lv.${rank}（日均净增 ${netCoinPerDay.toFixed(1)} 鸡腿）`);
    } else if (joinDays <= th.medium && netCoinPerDay >= 13) {
      severity = 'medium';
      reasons.push(`注册 ${joinDays} 天达 Lv.${rank}（日均净增 ${netCoinPerDay.toFixed(1)} 鸡腿）`);
    }

    if (netCoinPerDay >= COIN_PER_DAY_THRESHOLDS.high) {
      severity = 'high';
      if (!reasons.length) reasons.push(`注册 ${joinDays} 天日均净增 ${netCoinPerDay.toFixed(1)} 鸡腿`);
    } else if (netCoinPerDay >= COIN_PER_DAY_THRESHOLDS.medium && severity === 'normal') {
      severity = 'medium';
      reasons.push(`注册 ${joinDays} 天日均净增 ${netCoinPerDay.toFixed(1)} 鸡腿`);
    }

    if (dailyAct >= 22 && extraPerAct < 1.0 && severity !== 'normal') {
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
    reasons,
  };
}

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

  const isBuyIntent =
    /^(?:【[^】]*】|\[\s*[^\]]*\s*\])?\s*(?:(?:高?溢价|诚心|明盘|带价|\d+(?:\.\d+)?\s*[rR元刀uU]?)\s*)?(?:收|求购|求收|求|蹲)/i.test(
      title
    ) || /(?:求.{0,6}(?:台|个|只|枚|份|鸡)|求购|诚心收|溢价收|高价收|蹲一个|蹲个|收一台|收一只)/.test(title);
  const isSellIntent =
    !isBuyIntent &&
    (/(?:^|[\s【\[])(?:出|出售|卖|转让|割爱|明盘|低价出|折价出|平价出|溢价出|出个|出一台|出一只|出鸡)/i.test(
      title
    ) ||
      /(?:明盘|带价出|剩余价值出|原油出|原邮出|push出|改邮出)/i.test(title));

  const isClosedTrade =
    /(?:已出|已收|已收到|已卖|已售|不收了|已封帖|已结束|封帖)/i.test(title) ||
    /^(?:【[^】]*】|\[\s*[^\]]*\s*\])?\s*不出/.test(title);

  return {
    title,
    isTradeBoard,
    isSellIntent,
    isBuyIntent,
    isClosedTrade,
  };
}
