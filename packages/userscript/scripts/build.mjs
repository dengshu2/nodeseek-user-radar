import esbuild from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const pkg = JSON.parse(readFileSync(resolve(rootDir, 'package.json'), 'utf8'));

const HEADER = `// ==UserScript==
// @name         NodeSeek User Radar (公开 RSS 画像与交易辅助雷达)
// @namespace    https://github.com/nodeseek-user-radar/nodeseek-user-radar
// @version      ${pkg.version}
// @description  基于公开资料与公开 RSS 主题帖归档的客观统计标签与交易辅助提示（可一键切换纯本地模式，仅供浏览参考）
// @author       NodeSeek Community
// @match        https://www.nodeseek.com/post-*
// @match        https://nodeseek.com/post-*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addStyle
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @connect      *
// @run-at       document-idle
// ==/UserScript==

`;

const distDir = resolve(rootDir, 'dist');
mkdirSync(distDir, { recursive: true });
const outFile = resolve(distDir, 'nodeseek-user-radar.user.js');

const result = await esbuild.build({
  entryPoints: [resolve(rootDir, 'src/main.ts')],
  bundle: true,
  format: 'iife',
  target: ['es2022'],
  minify: false,
  write: false,
});

const code = result.outputFiles[0].text;
writeFileSync(outFile, HEADER + code, 'utf8');
console.log(`[userscript] Built ${outFile} (${(code.length / 1024).toFixed(1)} KB)`);
