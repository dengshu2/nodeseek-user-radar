export interface L1UserInfo {
  created_at?: string;
  coin: number;
  stardust: number;
  nPost: number;
  nComment: number;
  fans: number;
  follows: number;
  rank?: number;
}

export interface L1Analysis {
  severity: 'normal' | 'medium' | 'high';
  rank: number;
  joinDays: number | null;
  coin: number;
  stardust: number;
  nPost: number;
  nComment: number;
  fans: number;
  follows: number;
  netCoinPerDay: number;
  dailyAct: number;
  extraPerAct: number;
  isHighQualityCreator: boolean;
  reasons: string[];
}

export interface PostLinkRef {
  id: number;
  t: string; // title
  d: string; // date YYYY-MM-DD
}

export type RssTagCode =
  | 'official_promo'
  | 'stable_active'
  | 'content_creator'
  | 'giveaway_sharer'
  | 'high_freq_trade'
  | 'dormant_revival'
  | 'expose_mentioned';

export interface RssUserRecord {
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
  tags: RssTagCode[];
  tdir?: 'sell' | 'buy' | 'both';
  rr?: PostLinkRef[];
  exp?: PostLinkRef[];
}

export interface PostContext {
  title: string;
  isTradeBoard: boolean;
  isSellIntent: boolean;
  isBuyIntent: boolean;
  isHighDisputeAsset: boolean;
  disputeAssetLabels: string[];
}

export interface RadarConfig {
  dataBaseUrl: string;
  enableRssEnrichment: boolean;
  opOnly: boolean;
  showTopStatsLine: boolean;
  requestIntervalMs: number;
  cacheTtlMs: number;
}
