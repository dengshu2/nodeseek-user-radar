#!/usr/bin/env python3
"""
NodeSeek User Radar — 公开 RSS 脱敏画像聚合与 256 静态分片导出脚本

数据来源：ClickHouse nodeseek.posts（公开 RSS 主题帖归档，不含回帖与私信）
输出格式：
  <out>/meta.json            宏观统计、归档时间范围、各标签命中人数
  <out>/shards/{00..ff}.json 按 FNV-1a(username.lower()) % 256 切分的只读静态分片
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

# 管理员/官方系统号白名单：避免曝光帖里 @管理员 锁帖/封号导致误标
ADMIN_WHITELIST = {
    "admin",
    "酒神",
    "福尔摩斯",
    "nodeseek",
    "nsadmin",
    "moderator",
}

SQL_META = """
SELECT
  count() AS total_posts,
  uniqExact(author) AS total_authors,
  toString(min(pub_date)) AS min_pub_date,
  toString(max(pub_date)) AS max_pub_date
FROM nodeseek.posts
FORMAT JSONEachRow
"""

SQL_PROFILES = """
WITH base AS (
  SELECT
    author,
    count() AS total_posts,
    uniqExact(toYYYYMM(pub_date)) AS active_months,
    countIf(category IN ('tech', 'dev')) AS tech_posts,
    countIf(category = 'review') AS review_posts,
    if(
      countIf(category IN ('tech', 'dev', 'review')) >= 2,
      dateDiff(
        'day',
        minIf(pub_date, category IN ('tech', 'dev', 'review')),
        maxIf(pub_date, category IN ('tech', 'dev', 'review'))
      ),
      0
    ) AS creator_span_days,
    countIf(
      match(title, '抽奖|送鸡|免费送|抽个|抽一台|送出')
      AND NOT match(title, '^(?:【[^】]*】|\\[[^\\]]*\\])?\\s*求')
    ) AS giveaway_posts,
    countIf(pub_date >= now() - INTERVAL 180 DAY) AS total_180d,
    countIf(pub_date >= now() - INTERVAL 180 DAY AND category = 'trade') AS trade_180d,
    countIf(
      pub_date >= now() - INTERVAL 180 DAY
      AND category = 'trade'
      AND (
        match(title, '(?i)^(?:【[^】]*】|\\[[^\\]]*\\])?\\s*(?:(?:高?溢价|诚心|明盘|带价|\\d+(?:\\.\\d+)?\\s*[rR元刀uU]?)\\s*)?(?:收|求购|求收|求|蹲)')
        OR match(title, '求.{0,6}(?:台|个|只|枚|份|鸡)|求购|诚心收|溢价收|高价收|蹲一个|蹲个')
      )
    ) AS buy_180d,
    countIf(
      pub_date >= now() - INTERVAL 180 DAY
      AND category = 'trade'
      AND NOT (
        match(title, '(?i)^(?:【[^】]*】|\\[[^\\]]*\\])?\\s*(?:(?:高?溢价|诚心|明盘|带价|\\d+(?:\\.\\d+)?\\s*[rR元刀uU]?)\\s*)?(?:收|求购|求收|求|蹲)')
        OR match(title, '求.{0,6}(?:台|个|只|枚|份|鸡)|求购|诚心收|溢价收|高价收|蹲一个|蹲个')
      )
      AND match(title, '(?i)(?:^|[\\s【\\[])(?:出|出售|卖|转让|割爱|明盘|低价出|折价出|平价出|溢价出|出个|出一台|出一只|出鸡)|(?:明盘|带价出|剩余价值出|原油出|原邮出|push出|改邮出)')
    ) AS sell_180d,
    countIf(pub_date >= now() - INTERVAL 180 DAY AND category = 'promotion') AS promo_180d,
    countIf(pub_date >= now() - INTERVAL 30 DAY) AS posts_30d,
    countIf(pub_date >= now() - INTERVAL 30 DAY AND category = 'trade') AS trade_30d,
    countIf(pub_date < now() - INTERVAL 30 DAY) AS posts_before_30d,
    maxIf(pub_date, pub_date < now() - INTERVAL 30 DAY) AS last_before_30d,
    minIf(pub_date, pub_date >= now() - INTERVAL 30 DAY) AS first_in_30d
  FROM nodeseek.posts
  WHERE author != ''
  GROUP BY author
),
recent_reviews AS (
  SELECT
    author,
    arraySlice(
      arraySort(x -> -x.1, groupArray((post_id, leftUTF8(title, 48), toString(toDate(pub_date))))),
      1,
      2
    ) AS reviews_30d
  FROM nodeseek.posts
  WHERE category = 'review'
    AND pub_date >= now() - INTERVAL 30 DAY
    AND author != ''
  GROUP BY author
)
SELECT
  b.author AS author,
  b.total_posts AS total_posts,
  b.active_months AS active_months,
  b.tech_posts AS tech_posts,
  b.review_posts AS review_posts,
  b.creator_span_days AS creator_span_days,
  b.giveaway_posts AS giveaway_posts,
  b.total_180d AS total_180d,
  b.trade_180d AS trade_180d,
  b.buy_180d AS buy_180d,
  b.sell_180d AS sell_180d,
  b.promo_180d AS promo_180d,
  b.posts_30d AS posts_30d,
  b.trade_30d AS trade_30d,
  if(
    b.posts_30d > 0 AND b.posts_before_30d > 0,
    dateDiff('day', b.last_before_30d, b.first_in_30d),
    0
  ) AS gap_days,
  ifNull(r.reviews_30d, []) AS reviews_30d
FROM base b
LEFT JOIN recent_reviews r ON b.author = r.author
FORMAT JSONEachRow
"""

SQL_EXPOSE = """
WITH known_authors AS (
  SELECT DISTINCT lower(author) AS author_lc FROM nodeseek.posts WHERE author != ''
),
raw AS (
  SELECT
    post_id,
    author AS reporter,
    leftUTF8(title, 60) AS title_short,
    toString(toDate(pub_date)) AS pub_day,
    arrayDistinct(
      extractAll(
        replaceRegexpAll(concat(' ', title, ' ', description), '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+', ' '),
        '@([A-Za-z0-9_\\-\\x{4e00}-\\x{9fff}]{2,24})'
      )
    ) AS mentions
  FROM nodeseek.posts
  WHERE category = 'expose'
    AND pub_date >= now() - INTERVAL 365 DAY
    AND NOT match(title, '(?i)AI水贴|AI灌水|AI生成|AI回复|水贴|刷屏|灌水|脚本刷|机器人|澄清|已解决|已退|撤回|误会|管理能不能|请管理|@管理|建议封禁|封号申请|人身攻击')
)
SELECT
  lower(m) AS target_author,
  post_id,
  title_short AS title,
  pub_day AS pub_date
FROM raw
ARRAY JOIN mentions AS m
WHERE lower(m) IN known_authors
  AND lower(m) != lower(reporter)
ORDER BY target_author, post_id DESC
FORMAT JSONEachRow
"""


def fnv1a_shard(username: str) -> str:
    """Deterministic FNV-1a 32-bit hash -> 2-hex-digit shard ('00'..'ff')."""
    h = 0x811C9DC5
    for byte in username.strip().lower().encode("utf-8"):
        h ^= byte
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f"{h & 0xFF:02x}"


def query_clickhouse_http(sql: str, url: str, user: str, password: str) -> list[dict[str, Any]]:
    req = urllib.request.Request(
        url,
        data=sql.encode("utf-8"),
        method="POST",
        headers={"Content-Type": "text/plain; charset=utf-8"},
    )
    if user or password:
        token = base64.b64encode(f"{user}:{password}".encode("utf-8")).decode("ascii")
        req.add_header("Authorization", f"Basic {token}")

    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            body = resp.read().decode("utf-8")
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"ClickHouse HTTP {exc.code}: {err_body}") from exc

    rows: list[dict[str, Any]] = []
    for line in body.splitlines():
        line = line.strip()
        if line:
            rows.append(json.loads(line))
    return rows


def build_compact_record(
    row: dict[str, Any],
    expose_map: dict[str, list[dict[str, Any]]],
) -> tuple[str, dict[str, Any], list[str]]:
    author = str(row["author"]).strip()
    total_posts = int(row["total_posts"])
    active_months = int(row["active_months"])
    tech_posts = int(row["tech_posts"])
    review_posts = int(row["review_posts"])
    creator_span_days = int(row.get("creator_span_days", 0))
    giveaway_posts = int(row["giveaway_posts"])
    total_180d = int(row["total_180d"])
    trade_180d = int(row["trade_180d"])
    buy_180d = int(row["buy_180d"])
    sell_180d = int(row.get("sell_180d", max(0, trade_180d - buy_180d)))
    promo_180d = int(row["promo_180d"])
    posts_30d = int(row["posts_30d"])
    trade_30d = int(row["trade_30d"])
    gap_days = int(row["gap_days"])

    tags: list[str] = []

    # 1. 官方推广账号（仅用于内部排除“交易高频”，不在前台展示标签）
    is_promo = promo_180d >= 2

    # 2. 正向标签（测评/技术需满足首尾跨度 >= 30 天，防止短期突击水帖）
    if active_months >= 6:
        tags.append("stable_active")
    if (tech_posts >= 5 or review_posts >= 5) and creator_span_days >= 30:
        tags.append("content_creator")

    # 3. 交易高频（中性画像，排除官方推广号）
    trade_ratio = (trade_180d / total_180d) if total_180d > 0 else 0.0
    trade_dir = None
    if not is_promo and trade_180d >= 20 and trade_ratio >= 0.5:
        tags.append("high_freq_trade")
        if sell_180d == 0 and buy_180d == 0:
            trade_dir = None
        elif sell_180d >= buy_180d * 2:
            trade_dir = "sell"
        elif buy_180d >= sell_180d * 2:
            trade_dir = "buy"
        else:
            trade_dir = "both"

    # 4. 曝光板提及（过滤管理员白名单，按小写匹配）
    exposes = []
    if author.lower() not in ADMIN_WHITELIST:
        exposes = expose_map.get(author.lower(), [])[:5]
    if exposes:
        tags.append("expose_mentioned")

    # 6. 近 30 天测评直达（纯正向便捷信息）
    reviews_raw = row.get("reviews_30d") or []
    recent_reviews = [
        {"id": int(item[0]), "t": str(item[1]), "d": str(item[2])}
        for item in reviews_raw
        if isinstance(item, (list, tuple)) and len(item) >= 3
    ]

    # 紧凑字段名以最小化静态分片体积
    record: dict[str, Any] = {
        "u": author,
        "tp": total_posts,
        "am": active_months,
        "tc": tech_posts,
        "rv": review_posts,
        "t180": trade_180d,
        "b180": buy_180d,
        "s180": sell_180d,
        "a180": total_180d,
        "p30": posts_30d,
        "tr30": trade_30d,
        "gap": gap_days,
        "tags": tags,
    }
    if trade_dir:
        record["tdir"] = trade_dir
    if exposes:
        record["exp"] = exposes

    return author, record, tags


def export_shards(
    meta_row: dict[str, Any],
    profile_rows: list[dict[str, Any]],
    expose_rows: list[dict[str, Any]],
    out_dir: Path,
) -> dict[str, Any]:
    expose_map: dict[str, list[dict[str, Any]]] = defaultdict(list)
    seen_expose: set[tuple[str, int]] = set()
    for er in expose_rows:
        target = str(er["target_author"]).strip().lower()
        pid = int(er["post_id"])
        if (target, pid) in seen_expose:
            continue
        seen_expose.add((target, pid))
        expose_map[target].append(
            {"id": pid, "t": str(er["title"]), "d": str(er["pub_date"])}
        )

    shards: dict[str, dict[str, Any]] = {f"{i:02x}": {} for i in range(256)}
    tag_counts: dict[str, int] = defaultdict(int)
    recent_review_authors = 0

    for row in profile_rows:
        author, record, tags = build_compact_record(row, expose_map)
        key = author.lower()
        shard_id = fnv1a_shard(author)
        shards[shard_id][key] = record
        for t in tags:
            tag_counts[t] += 1
        if record.get("rr"):
            recent_review_authors += 1

    shards_dir = out_dir / "shards"
    shards_dir.mkdir(parents=True, exist_ok=True)

    total_bytes = 0
    for shard_id, bucket in shards.items():
        payload = json.dumps(bucket, ensure_ascii=False, separators=(",", ":"))
        (shards_dir / f"{shard_id}.json").write_text(payload, encoding="utf-8")
        total_bytes += len(payload.encode("utf-8"))

    meta = {
        "schema_version": 1,
        "generated_at": datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds"),
        "source": "NodeSeek 公开 RSS 主题帖归档（不含回帖与私信）",
        "archive_start": str(meta_row.get("min_pub_date", ""))[:10],
        "archive_end": str(meta_row.get("max_pub_date", ""))[:19],
        "total_posts": int(meta_row.get("total_posts", 0)),
        "total_authors": int(meta_row.get("total_authors", len(profile_rows))),
        "shard_count": 256,
        "total_shards_bytes": total_bytes,
        "tag_counts": dict(sorted(tag_counts.items())),
        "recent_review_authors_30d": recent_review_authors,
    }
    (out_dir / "meta.json").write_text(
        json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    return meta


def load_dotenv(env_path: Path) -> None:
    """Lightweight .env loader (no external dependency)."""
    if not env_path.is_file():
        return
    for raw in env_path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k = k.strip()
        v = v.strip().strip('"').strip("'")
        if k and k not in os.environ:
            os.environ[k] = v


def main() -> int:
    # 自动读取仓库根目录 .env（如存在）
    repo_root = Path(__file__).resolve().parents[2]
    load_dotenv(repo_root / ".env")

    parser = argparse.ArgumentParser(description="Export NodeSeek RSS user radar static shards")
    parser.add_argument(
        "--out",
        default="packages/site/public/data",
        help="Output directory for meta.json and shards/{00..ff}.json",
    )
    parser.add_argument(
        "--url",
        default=os.environ.get("CLICKHOUSE_URL", "http://127.0.0.1:8123"),
        help="ClickHouse HTTP URL (or env CLICKHOUSE_URL)",
    )
    parser.add_argument(
        "--user",
        default=os.environ.get("CLICKHOUSE_USER", "default"),
        help="ClickHouse user (or env CLICKHOUSE_USER)",
    )
    parser.add_argument(
        "--password",
        default=os.environ.get("CLICKHOUSE_PASSWORD", ""),
        help="ClickHouse password (or env CLICKHOUSE_PASSWORD)",
    )
    args = parser.parse_args()

    out_dir = Path(args.out)
    print(f"[pipeline] Connecting to ClickHouse HTTP: {args.url}", file=sys.stderr)
    meta_rows = query_clickhouse_http(SQL_META, args.url, args.user, args.password)
    if not meta_rows:
        raise RuntimeError("Empty result from SQL_META")
    profile_rows = query_clickhouse_http(SQL_PROFILES, args.url, args.user, args.password)
    expose_rows = query_clickhouse_http(SQL_EXPOSE, args.url, args.user, args.password)

    meta = export_shards(meta_rows[0], profile_rows, expose_rows, out_dir)
    print(json.dumps(meta, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
