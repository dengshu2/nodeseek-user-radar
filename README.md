# NodeSeek User Radar

逛 NodeSeek 交易区和拼车区时，帮你多看一眼对方账号的公开资料与近期动态，少踩坑。

- **GreasyFork 一键安装（推荐）**：https://greasyfork.org/zh-CN/scripts/609137
- **自托管直装（备用）**：https://radar.dengshu.ovh/nodeseek-user-radar.user.js
- **网页自查门户（免安装）**：https://radar.dengshu.ovh/

![NodeSeek User Radar 实景效果](https://radar.dengshu.ovh/preview.png?v=0.3.5)

---

## 解决什么问题？

1. **交易 / 拼车前快速看清基本盘**
   - 在用户名旁以极简中性样式展示「等级 · 注册天数 · 鸡腿」，点开可看近期交易频次、内容贡献与原帖链接，不用反复点进主页翻页。
2. **全站克制无感展示，交易场景精准提醒**
   - 全站常规帖子统一在时间行以无边框、零红字、低对比中性灰字展示 5 类客观微标签（`长期活跃`、`测评/技术`、`交易高频`、`成长较快`、`曝光记录`），不抢正文焦点。
   - **顶部提示横幅**仅在交易区出售帖与拼车区发车帖按需弹出（老号、高获赞创作者与管理员自动豁免；日常/技术区及收购/已结单帖不插横幅）。
3. **只摆事实，不下结论**
   - 不做“骗子 / 黑名单 / 信用分”定性标签，所有提示均附带可核验的数据或原帖链接，仅供参考；大额或陌生交易请始终走官方认证中介。
   - 完整标签口径见 [规则白皮书（docs/rules.md）](./docs/rules.md)。

---

## 安装与隐私说明

1. 浏览器安装 **Tampermonkey（篡改猴）** 或 **ScriptCat（脚本猫）**。
2. 前往 [GreasyFork 脚本页](https://greasyfork.org/zh-CN/scripts/609137) 点击「安装此脚本」（推荐，自动更新）；或使用 [自托管直装链接](https://radar.dengshu.ovh/nodeseek-user-radar.user.js)。
3. **关于隐私**：脚本仅读取公开资料与静态公开归档，不上传用户名、不携带 Cookie，无追踪后端；如需零外部请求，可在油猴菜单一键切换为「纯本地模式」。

---

## 问题反馈

当前为首个公开发布版本，规则或曝光帖和解状态难免有遗漏或误伤。如遇误标、Bug 或建议，欢迎直接提交 [GitHub Issues](https://github.com/dengshu2/nodeseek-user-radar/issues)（支持仅填 UID 脱敏），我会及时核实修正。

---

## 致谢

- **灵感来源**：感谢 NodeSeek 坛友 `@是芙芙呀` 在《我来给论坛提个被人打死的建议》中提出的思路（关注短时间快速升级账号，并区分出售与收购场景）。
- **社区参考**：感谢 [Nodeseek Pro](https://github.com/EISEN0516/nodeseek-pro-userscript) 与 [NodeSeek++](https://github.com/rirh/nodeseek-plus) 的开源实践启发。本项目全部源码独立重写，遵循 MIT 协议开源。
