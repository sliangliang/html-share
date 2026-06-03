#!/usr/bin/env node
// html-share — 把 HTML 部署成一条固定、可更新的分享链接。底层 surge.sh（可替换）。
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const VERBS = new Set(['publish', 'list', 'open', 'unpublish', 'help']);
const argv = process.argv.slice(2);
let cmd = (argv[0] && VERBS.has(argv[0])) ? argv.shift() : 'publish';

const opts = { _: [] };
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--name') opts.name = argv[++i];
  else if (a === '--dry-run') opts.dryRun = true;
  else if (a === '--help' || a === '-h') cmd = 'help';
  else opts._.push(a);
}

const CWD = process.cwd();
const MANIFEST = path.join(CWD, '.htmlshare.json');
const loadManifest = () => { try { return JSON.parse(fs.readFileSync(MANIFEST, 'utf8')); } catch { return {}; } };
const saveManifest = (m) => fs.writeFileSync(MANIFEST, JSON.stringify(m, null, 2) + '\n');
const runSurge = (a, extra = {}) => spawnSync('npx', ['--yes', 'surge', ...a],
  { env: process.env, encoding: 'utf8', timeout: 120000, ...extra });

function help() {
  console.log(`html-share — 把 HTML 变成一条固定、可更新的分享链接 (底层 surge.sh)

命令:
  publish <文件|目录>     发布 / 更新 (默认命令, "publish" 可省略)
  list                    列出你账号下所有已发布站点
  open                    在浏览器打开当前目录发布的链接
  unpublish [域名]        下线站点 (默认下线当前目录这条)
  help                    本帮助

publish 选项:
  --name <slug>           指定链接名 -> <slug>.surge.sh
  --dry-run               只演示, 不真正部署

示例:
  node publish.mjs ./report.html
  node publish.mjs ./dist --name q2-prd
  cat report.html | node publish.mjs --name weekly
  node publish.mjs list
  node publish.mjs unpublish

一次性设置 (每台机器一次):  npx surge login   (新邮箱自动注册)`);
}

if (cmd === 'help') { help(); process.exit(0); }

if (cmd === 'list') {
  process.exit(runSurge(['list'], { stdio: 'inherit' }).status ?? 0);
}

if (cmd === 'open') {
  const m = loadManifest();
  if (!m.url) { console.error('✗ 当前目录还没发布过 (没有 .htmlshare.json)'); process.exit(1); }
  console.log(m.url);
  spawnSync(process.platform === 'darwin' ? 'open' : 'xdg-open', [m.url], { stdio: 'ignore' });
  process.exit(0);
}

if (cmd === 'unpublish') {
  const m = loadManifest();
  const domain = opts._[0] || m.domain;
  if (!domain) { console.error('✗ 没指定域名, 当前目录也没有 .htmlshare.json'); process.exit(1); }
  console.log(`下线: ${domain}`);
  process.exit(runSurge(['teardown', domain], { stdio: 'inherit' }).status ?? 0);
}

// ---- publish ----
const slug = (s) => String(s).toLowerCase().replace(/\.[a-z0-9]+$/, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'page';

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'htmlshare-'));
const staging = path.join(tmpRoot, 'site');
fs.mkdirSync(staging, { recursive: true });

let srcLabel;
const srcArg = opts._[0];
if (srcArg) {
  const abs = path.resolve(CWD, srcArg);
  if (!fs.existsSync(abs)) { console.error(`✗ 找不到: ${srcArg}`); process.exit(1); }
  if (fs.statSync(abs).isDirectory()) {
    fs.cpSync(abs, staging, { recursive: true });
    if (!fs.existsSync(path.join(staging, 'index.html')))
      console.error('⚠ 目录里没有 index.html, 打开根链接可能 404。');
    srcLabel = `${srcArg}/ (目录)`;
  } else {
    fs.copyFileSync(abs, path.join(staging, 'index.html'));
    srcLabel = srcArg;
  }
} else if (!process.stdin.isTTY) {
  const html = fs.readFileSync(0, 'utf8');
  if (!html.trim()) { console.error('✗ stdin 为空'); process.exit(1); }
  fs.writeFileSync(path.join(staging, 'index.html'), html);
  srcLabel = '(stdin)';
} else {
  console.error('✗ 需要一个文件/目录参数, 或从 stdin 传入 HTML。用 help 看用法'); process.exit(1);
}
try { fs.copyFileSync(path.join(staging, 'index.html'), path.join(staging, '200.html')); } catch {}

const manifest = loadManifest();
let name = opts.name || manifest.name;
if (!name) {
  const base = srcArg ? slug(path.basename(srcArg)) : 'page';
  const h = crypto.createHash('sha1').update(fs.readFileSync(path.join(staging, 'index.html'))).digest('hex').slice(0, 6);
  name = `${base}-${h}`;
}
const domain = manifest.domain || `${name}.surge.sh`;
const url = `https://${domain}`;

if (opts.dryRun) {
  console.log('— DRY RUN（不部署）—');
  console.log('源:      ', srcLabel);
  console.log('内容:    ', fs.readdirSync(staging).join(', '));
  console.log('链接名:  ', name, '\n域名:    ', domain, '\n最终链接:', url);
  process.exit(0);
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const snap = path.join(CWD, '.htmlshare', 'versions', stamp);
fs.mkdirSync(snap, { recursive: true });
fs.cpSync(staging, snap, { recursive: true });

const res = runSurge([staging, domain], { stdio: ['ignore', 'pipe', 'pipe'] });
const out = (res.stdout || '') + (res.stderr || '');
process.stdout.write(out);
if (res.error?.code === 'ETIMEDOUT' || (res.status !== 0 && /Login|Welcome|email|not.*log/i.test(out))) {
  console.error('\n✗ 还没登录 surge。一次性设置:\n    npx surge login   (新邮箱自动注册)\n  然后重跑。');
  process.exit(1);
}
if (res.status !== 0) { console.error('\n✗ 部署失败, 见上面输出。'); process.exit(1); }

const now = new Date().toISOString();
const m = loadManifest();
m.name = name; m.domain = domain; m.url = url; m.updatedAt = now;
m.history = [{ at: now, source: srcLabel, snapshot: path.relative(CWD, snap) }, ...(m.history || [])].slice(0, 50);
saveManifest(m);

console.log(`\n✅ 已发布: ${url}`);
console.log(`   第 ${m.history.length} 版 · 在本目录再次 publish 会原地更新这条链接`);
