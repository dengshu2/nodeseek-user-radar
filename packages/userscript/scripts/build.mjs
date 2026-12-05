import esbuild from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const repoRoot = resolve(rootDir, '../..');
const pkg = JSON.parse(readFileSync(resolve(rootDir, 'package.json'), 'utf8'));

const SITE_ORIGIN = 'https://radar.dengshu.ovh';
const SITE_HOST = new URL(SITE_ORIGIN).host;

function makeHeader(includeSelfHostedUpdate) {
  const lines = [
    '// ==UserScript==',
    '// @name         NodeSeek User Radar (公开 RSS 画像与交易辅助雷达)',
    '// @name:zh-CN   NodeSeek User Radar (公开 RSS 画像与交易辅助雷达)',
    '// @namespace    https://github.com/dengshu2/nodeseek-user-radar',
    `// @version      ${pkg.version}`,
    '// @description  基于公开资料与公开 RSS 主题帖归档的客观统计标签与交易辅助提示（可一键切换纯本地模式，仅供浏览参考）',
    '// @description:zh-CN 基于公开资料与公开 RSS 主题帖归档的客观统计标签与交易辅助提示（可一键切换纯本地模式，仅供浏览参考）',
    '// @author       dengshu2',
    '// @license      MIT',
    `// @icon         ${SITE_ORIGIN}/favicon.svg`,
    `// @homepageURL  ${SITE_ORIGIN}`,
    '// @supportURL   https://github.com/dengshu2/nodeseek-user-radar/issues',
  ];

  if (includeSelfHostedUpdate) {
    lines.push(`// @updateURL    ${SITE_ORIGIN}/nodeseek-user-radar.meta.js`);
    lines.push(`// @downloadURL  ${SITE_ORIGIN}/nodeseek-user-radar.user.js`);
  }

  lines.push(
    '// @match        https://www.nodeseek.com/post-*',
    '// @match        https://nodeseek.com/post-*',
    '// @grant        GM_getValue',
    '// @grant        GM_setValue',
    '// @grant        GM_addStyle',
    '// @grant        GM_registerMenuCommand',
    '// @grant        GM_xmlhttpRequest',
    `// @connect      ${SITE_HOST}`,
    '// @run-at       document-end',
    '// ==/UserScript=='
  );

  return lines.join('\n') + '\n\n';
}

const result = await esbuild.build({
  entryPoints: [resolve(rootDir, 'src/main.ts')],
  bundle: true,
  format: 'iife',
  target: ['es2022'],
  minify: false,
  write: false,
});

const code = result.outputFiles[0].text;

// 1. GreasyFork 专用版本（不含外部 @updateURL/@downloadURL，严格符合 GreasyFork 审核与 GitHub 自动同步规范）
const gfDir = resolve(repoRoot, 'greasyfork');
mkdirSync(gfDir, { recursive: true });
const gfOutFile = resolve(gfDir, 'nodeseek-user-radar.user.js');
writeFileSync(gfOutFile, makeHeader(false) + code, 'utf8');

// 2. 自托管版本（含 @updateURL/@downloadURL，同步到 packages/userscript/dist 和 packages/site/public）
const distDir = resolve(rootDir, 'dist');
const sitePublicDir = resolve(repoRoot, 'packages/site/public');
mkdirSync(distDir, { recursive: true });
mkdirSync(sitePublicDir, { recursive: true });

const selfHeader = makeHeader(true);
const outFile = resolve(distDir, 'nodeseek-user-radar.user.js');
const metaFile = resolve(distDir, 'nodeseek-user-radar.meta.js');
writeFileSync(outFile, selfHeader + code, 'utf8');
writeFileSync(metaFile, selfHeader.trimEnd() + '\n', 'utf8');

writeFileSync(resolve(sitePublicDir, 'nodeseek-user-radar.user.js'), selfHeader + code, 'utf8');
writeFileSync(resolve(sitePublicDir, 'nodeseek-user-radar.meta.js'), selfHeader.trimEnd() + '\n', 'utf8');

console.log(
  `[userscript] Built v${pkg.version} (${(code.length / 1024).toFixed(1)} KB):` +
    `\n  - GreasyFork: ${gfOutFile}` +
    `\n  - Self-host : ${outFile} (+ synced to packages/site/public/)`
);
