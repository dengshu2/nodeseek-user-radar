# Data Pipeline (`packages/pipeline`)

从本地 ClickHouse `nodeseek.posts`（公开 RSS 主题帖归档）导出脱敏后的 256 个静态分片 JSON 与宏观统计 `meta.json`。

## 运行方式

```bash
CLICKHOUSE_URL="http://127.0.0.1:8123" \
CLICKHOUSE_USER="default" \
CLICKHOUSE_PASSWORD="" \
python3 packages/pipeline/export_shards.py --out packages/site/public/data
```

## 分片规则

- 使用 32 位 **FNV-1a** 对 `username.trim().toLowerCase()` 取哈希后取低 8 位（`00` ~ `ff`，共 256 个分片）；
- 前端油猴脚本与透明展示站使用完全一致的 6 行 FNV-1a 实现，按需静态拉取对应分片即可，无需动态后端与数据库。
