# NodeSeek User Radar（公开 RSS 用户画像与交易辅助雷达）

> 基于 **NodeSeek 公开 RSS 主题帖归档** 与 **页面公开资料** 的轻量级油猴脚本与透明展示站。  
> **只陈述可核验的客观统计事实，不下价值定性结论，仅供参考，不构成任何信用担保或负面指控。**

## 核心设计理念

1. **去定性化、可解释**：绝不使用“骗子 / 速成狗 / 水军 / 黑心倒爷”等定性标签，统一使用中性统计表述，且每个标签均附带**触发数字、统计口径与原帖链接**。
2. **正反解耦、不搞有罪推定**：
   - 将 **「📊 附：作者近期测评」** 设计为纯正向/便捷的信息直达胶囊，绝不混入风险警示区；
   - 将 **「🧩 高争议品类提示」** 打在帖子维度（AI 成品号 / 拼车 / 代充等），不针对特定个人。
3. **极简静态分片架构 & 隐私透明**：
   - 历史统计数据按用户名哈希切分为 256 个静态 JSON 分片（单片约 15 KB），直接托管在 CDN / Pages；
   - 无动态追踪后端、不上传任何 Cookie 或个人浏览记录，油猴脚本支持一键切换 **「纯本地模式」**（零外部请求）。

## 仓库结构

```text
nodeseek-user-radar/
├── docs/
│   └── rules.md                 # 标签口径白皮书与免责声明（单一事实源）
├── packages/
│   ├── pipeline/                # ClickHouse SQL 离线/增量聚合与 256 分片导出脚本
│   ├── userscript/              # Vite + TypeScript 油猴脚本（双轨融合 + 自动降级）
│   └── site/                    # 透明展示站（规则白皮书 + 宏观数据状态 + 单用户自检查询）
└── package.json
```

## 快速开始

```bash
# 1. 安装前端依赖
npm install

# 2. 导出公开 RSS 脱敏静态分片（需配置 ClickHouse 连接环境变量）
CLICKHOUSE_URL="http://127.0.0.1:8123" npm run pipeline:export

# 3. 构建油猴单文件脚本 -> packages/userscript/dist/nodeseek-user-radar.user.js
npm run build:userscript

# 4. 本地预览透明展示站（含自检查询）
npm run dev:site
```

## 数据边界与免责声明

详见 [docs/rules.md](./docs/rules.md)。

## 致谢与参考

- **需求灵感来源**：感谢 NodeSeek 坛友 `@是芙芙呀` 在《我来给论坛提个被人打死的建议》一帖中提出的核心思路——对短时间内快速升级的账号增加客观提醒，并合理区分「出售」与「收购」交易场景。
- **社区开源参考**：感谢 [Nodeseek Pro](https://github.com/EISEN0516/nodeseek-pro-userscript) 与 [NodeSeek++](https://github.com/rirh/nodeseek-plus) 在串行限流防风控、本地缓存及创作者防误伤模型方面的开源实践启发；同时感谢社区插件在楼层顶部紧凑展示公开资料行方面的交互思路启发（本项目所有代码均为独立重写，MIT 开源）。

