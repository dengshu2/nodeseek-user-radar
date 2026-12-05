import type { L1Analysis, L1UserInfo, PostContext } from './types';

// 仅针对短期冲级账号（注册满 180 天老号自动豁免；Lv.2 不打标）
const VETERAN_EXEMPT_DAYS = 180;

const LEVEL_DAY_THRESHOLDS: Record<number, number> = {
  3: 35,
  4: 75,
  5: 120,
  6: 180,
};

const FAST_COIN_PER_DAY_WITH_LEVEL = 18;
const FAST_COIN_PER_DAY_EXTREME = 25;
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

  // 高额外获赞或高粉丝+星辰的社区内容创作者直接豁免
  const isHighQualityCreator =
    (totalAct >= 15 && extraPerAct >= QUALITY_EXEMPT_EXTRA_PER_ACT) ||
    (fans >= 25 && stardust >= 80 && dailyAct < 25);

  const reasons: string[] = [];
  let severity: 'normal' | 'fast' = 'normal';

  if (!isAdmin && !isHighQualityCreator && rank >= 3 && joinDays <= VETERAN_EXEMPT_DAYS) {
    const dayLimit = LEVEL_DAY_THRESHOLDS[rank] ?? VETERAN_EXEMPT_DAYS;
    if (joinDays <= dayLimit && netCoinPerDay >= FAST_COIN_PER_DAY_WITH_LEVEL) {
      severity = 'fast';
      reasons.push(`注册 ${joinDays} 天达 Lv.${rank}（日均净增 ${netCoinPerDay.toFixed(1)} 鸡腿）`);
    } else if (netCoinPerDay >= FAST_COIN_PER_DAY_EXTREME) {
      severity = 'fast';
      reasons.push(`注册 ${joinDays} 天日均净增 ${netCoinPerDay.toFixed(1)} 鸡腿`);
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
    /\/categories\/(?:trade|carpool)\b/i.test(categoryHref) ||
    categoryText === '交易' ||
    categoryText === '拼车';

  const isBuyIntent =
    /^(?:【[^】]*】|\[\s*[^\]]*\s*\])?\s*(?:(?:高?溢价|诚心|明盘|带价|\d+(?:\.\d+)?\s*[rR元刀uU]?)\s*)?(?:收|求购|求收|求|蹲)/i.test(
      title
    ) || /(?:求.{0,6}(?:台|个|只|枚|份|鸡|车|车位)|求购|求上车|求车位|诚心收|溢价收|高价收|蹲一个|蹲个|蹲车|收一台|收一只)/.test(title);
  const isSellIntent =
    !isBuyIntent &&
    (/(?:^|[\s【\[])(?:出|出售|卖|转让|割爱|明盘|低价出|折价出|平价出|溢价出|出个|出一台|出一只|出鸡|发车|拼车|招合租)/i.test(
      title
    ) ||
      /(?:明盘|带价出|剩余价值出|原油出|原邮出|push出|改邮出)/i.test(title));

  const isClosedTrade =
    /(?:已出|已收|已收到|已卖|已售|不收了|已封帖|已结束|封帖|已满|满车|封车)/i.test(title) ||
    /^(?:【[^】]*】|\[\s*[^\]]*\s*\])?\s*不出/.test(title);

  return {
    title,
    isTradeBoard,
    isSellIntent,
    isBuyIntent,
    isClosedTrade,
  };
}
