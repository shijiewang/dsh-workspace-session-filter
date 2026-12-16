/**
 * Host half of the workspace session filter bundle.
 *
 * The filtering itself lives entirely in the Web Client module (`client.js`).
 * This half exists for one reason: status.deepseek.com answers without any
 * CORS header, so a browser fetch cannot read it. A plugin's Client half also
 * cannot reach its own Host half outside the dynamic-package bridge, so the
 * Host publishes the parsed feed on a loopback-only HTTP port that the Client
 * polls.
 *
 * The relay keeps a 60s cache (the feed itself is cached for 60s upstream),
 * binds 127.0.0.1 only, answers `GET /status` and `GET /health`, and falls back
 * to DNS-over-HTTPS when the system resolver returns a poisoned answer — the
 * mainland resolver for this domain points at an Aliyun block page.
 */
import { createServer } from 'node:http'
import * as zlib from 'node:zlib'
import {
  existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync,
} from 'node:fs'
import { dirname, isAbsolute, join, resolve, sep } from 'node:path'
import { homedir } from 'node:os'
import { request as httpsRequest } from 'node:https'
import { promises as dns } from 'node:dns'

const FEED_HOST = 'status.deepseek.com'
const FEED_PATH = '/feed.atom'
const FEED_URL = `https://${FEED_HOST}${FEED_PATH}`
const PORTS = [47100, 47101, 47102, 47103, 47104, 47105]
/**
 * How long a parsed reading is served without waiting for a new fetch. The
 * upstream feed itself caches for 60s, so a reading younger than this is still
 * "current" as far as status.deepseek.com is concerned.
 */
const CACHE_MS = 200_000
/** Background keep-fresh cadence, so a reading is normally never older than this. */
const POLL_MS = 60_000
/** Consecutive failed fetches tolerated before the dot admits it does not know. */
const MAX_FAILS = 3
const TIMEOUT_MS = 8_000
const USER_AGENT = 'dsh-workspace-session-filter (+https://github.com/shijiewang/dsh-workspace-session-filter)'

const cache = { at: 0, payload: null, etag: null, lastOk: 0, fails: 0 }
let inflight = null

/** Resolves `{ status, headers, body }` for any status the server chose to send. */
function fetchVia(options, timeout = TIMEOUT_MS) {
  return new Promise((resolve, reject) => {
    const req = httpsRequest(options, (res) => {
      const chunks = []
      res.on('data', (chunk) => chunks.push(chunk))
      res.on('end', () => resolve({
        status: res.statusCode || 0,
        headers: res.headers || {},
        body: Buffer.concat(chunks).toString('utf8'),
      }))
    })
    req.setTimeout(timeout, () => req.destroy(new Error('timeout')))
    req.on('error', reject)
    req.end()
  })
}

/** A conditional GET: the feed answers 304 while nothing changed. */
function fetchFeedDirect(etag) {
  const headers = {
    host: FEED_HOST,
    accept: 'application/atom+xml',
    'user-agent': USER_AGENT,
    'accept-encoding': 'identity',
  }
  if (etag) headers['if-none-match'] = etag
  return fetchVia({ host: FEED_HOST, path: FEED_PATH, method: 'GET', headers })
}

/** Cloudflare / Google DNS-over-HTTPS JSON endpoints, addressed by IP so no lookup is needed. */
async function dohAnswers(name) {
  const endpoints = [
    `https://1.1.1.1/dns-query?name=${encodeURIComponent(name)}&type=A`,
    `https://8.8.8.8/dns-query?name=${encodeURIComponent(name)}&type=A`,
    `https://223.5.5.5/resolve?name=${encodeURIComponent(name)}&type=A`,
  ]
  for (const url of endpoints) {
    try {
      const answer = await fetchVia({
        href: url,
        headers: { accept: 'application/dns-json', 'user-agent': USER_AGENT },
      })
      if (answer.status !== 200) continue
      const parsed = JSON.parse(answer.body)
      const answers = (parsed && parsed.Answer) || []
      const values = answers
        .filter((answer) => answer && (answer.type === 1 || answer.type === 5))
        .map((answer) => String(answer.data || '').trim())
        .filter((value) => /^\d+\.\d+\.\d+\.\d+$/.test(value))
      if (values.length > 0) return values
    } catch (error) {
      /* try the next resolver */
    }
  }
  return []
}

async function resolveAddresses() {
  try {
    const own = await dns.resolve4(FEED_HOST)
    if (own && own.length > 0) return own
  } catch (error) {
    /* poisoned or blocked: fall through to DoH */
  }
  return dohAnswers(FEED_HOST)
}

async function fetchFeed(etag) {
  const attempts = []
  const check = (answer) => {
    if (answer.status === 304) return { notModified: true, etag }
    if (answer.status !== 200) throw new Error(`HTTP ${answer.status}`)
    return {
      notModified: false,
      body: answer.body,
      etag: answer.headers.etag || etag,
    }
  }
  try {
    return check(await fetchFeedDirect(etag))
  } catch (error) {
    attempts.push(error)
  }
  const addresses = await resolveAddresses()
  for (const address of addresses) {
    try {
      const headers = {
        host: FEED_HOST,
        accept: 'application/atom+xml',
        'user-agent': USER_AGENT,
        'accept-encoding': 'identity',
      }
      if (etag) headers['if-none-match'] = etag
      return check(await fetchVia({
        host: address,
        path: FEED_PATH,
        method: 'GET',
        servername: FEED_HOST,
        headers,
      }))
    } catch (error) {
      attempts.push(error)
    }
  }
  const reason = attempts.length > 0 ? attempts[attempts.length - 1].message : 'no address'
  throw new Error(`feed unreachable: ${reason}`)
}

function decodeEntities(text) {
  return String(text || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
}

function stripTags(html) {
  /* The feed escapes its HTML inside <summary>, so decode before stripping and again after. */
  const decoded = decodeEntities(html)
  return decodeEntities(decoded.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()
}

function tagOf(block, tag) {
  const match = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i').exec(block)
  return match ? match[1] : ''
}

function parseEntries(xml) {
  const entries = []
  const blocks = String(xml || '').match(/<entry\b[\s\S]*?<\/entry>/gi) || []
  for (const block of blocks) {
    const summaryHtml = tagOf(block, 'summary') || tagOf(block, 'content')
    const statusMatch = /Status:\s*<\/strong>?\s*([a-zA-Z-]+)/i.exec(stripTags(summaryHtml)) ||
      /Status:\s*([a-zA-Z-]+)/i.exec(stripTags(summaryHtml))
    const plainSummary = stripTags(summaryHtml)
    const componentsMatch = /Affected components:\s*(.+?)(?:\s*$)/i.exec(plainSummary)
    const linkMatch = /<link[^>]*href="([^"]+)"/i.exec(block)
    entries.push({
      title: stripTags(tagOf(block, 'title')).replace(/\s*\([^)]*\)\s*$/, '') || stripTags(tagOf(block, 'title')),
      fullTitle: stripTags(tagOf(block, 'title')),
      status: statusMatch ? statusMatch[1].toLowerCase() : 'unknown',
      components: componentsMatch ? componentsMatch[1].trim() : '',
      updated: stripTags(tagOf(block, 'updated')),
      link: linkMatch ? decodeEntities(linkMatch[1]) : 'https://status.deepseek.com/',
      summary: stripTags(summaryHtml),
    })
  }
  entries.sort((left, right) => Date.parse(right.updated || 0) - Date.parse(left.updated || 0))
  return entries
}

const OPEN_STATUS = new Set(['investigating', 'identified'])
const WATCH_STATUS = new Set(['monitoring', 'verifying', 'in_progress', 'scheduled', 'maintenance'])

/**
 * Map the newest incident onto one of four tones.
 * Green: nothing open. Yellow: an incident is being watched/scheduled.
 * Red: an incident is open. Grey: the feed itself could not be read.
 */
function summarize(entries, fetchedAt) {
  const open = entries.filter((entry) => OPEN_STATUS.has(entry.status))
  const watch = entries.filter((entry) => WATCH_STATUS.has(entry.status))
  const newest = entries[0]
  if (open.length > 0) {
    return {
      state: 'down',
      tone: 'error',
      headline: open[0].fullTitle || open[0].title,
      detail: open[0].components || open[0].summary,
      entry: open[0],
      updated: Date.parse(open[0].updated) || fetchedAt,
    }
  }
  if (watch.length > 0) {
    return {
      state: 'degraded',
      tone: 'warn',
      headline: watch[0].fullTitle || watch[0].title,
      detail: watch[0].components || watch[0].summary,
      entry: watch[0],
      updated: Date.parse(watch[0].updated) || fetchedAt,
    }
  }
  return {
    state: 'ok',
    tone: 'success',
    headline: 'All systems operational',
    detail: newest ? `Latest: ${newest.fullTitle || newest.title} (${newest.status})` : 'No incidents reported',
    entry: newest || null,
    updated: newest ? Date.parse(newest.updated) || fetchedAt : fetchedAt,
  }
}

/**
 * What the UI sees before the very first feed read finishes. Answering at once
 * keeps the status dot out of a multi-second network wait on a cold start; the
 * reading replaces this as soon as it lands.
 */
function pendingStatus() {
  return {
    ok: true,
    pending: true,
    fetchedAt: 0,
    state: 'unknown',
    tone: 'idle',
    headline: 'Checking the status feed',
    detail: '',
    updated: 0,
    entry: null,
    incidents: [],
  }
}

function refresh(now) {
  if (inflight) return inflight
  inflight = (async () => {
    try {
      const answer = await fetchFeed(cache.etag)
      if (answer.notModified && cache.payload) {
        /* Nothing changed upstream: refresh the stamp, keep the parsed reading. */
        cache.at = now
        cache.lastOk = now
        cache.fails = 0
        cache.payload = { ...cache.payload, fetchedAt: now, cached: true, lastSuccess: now, fails: 0 }
        return cache.payload
      }
      cache.etag = answer.etag || null
      const entries = parseEntries(answer.body)
      const summary = summarize(entries, now)
      const payload = {
        ok: true,
        fetchedAt: now,
        state: summary.state,
        tone: summary.tone,
        headline: summary.headline,
        detail: summary.detail,
        updated: summary.updated,
        entry: summary.entry,
        incidents: entries.slice(0, 5),
      }
      cache.at = now
      cache.lastOk = now
      cache.fails = 0
      cache.payload = { ...payload, lastSuccess: now, fails: 0 }
      return cache.payload
    } catch (error) {
      const detail = error && error.message ? error.message : String(error)
      cache.fails += 1
      /* The first two failed rounds are still covered by the last good reading. */
      if (cache.payload && cache.fails < MAX_FAILS) {
        return {
          ...cache.payload,
          fetchedAt: now,
          cached: true,
          stale: true,
          error: detail,
          fails: cache.fails,
          lastSuccess: cache.lastOk,
        }
      }
      return {
        ok: false,
        pending: false,
        fetchedAt: now,
        state: 'unknown',
        tone: 'idle',
        headline: 'Status feed unavailable',
        detail,
        updated: 0,
        entry: null,
        incidents: [],
        stale: Boolean(cache.payload),
        error: detail,
        fails: cache.fails,
        lastSuccess: cache.lastOk,
      }
    } finally {
      inflight = null
    }
  })()
  return inflight
}

async function readStatus(force = false) {
  const now = Date.now()
  if (force) return refresh(now)
  const age = cache.payload ? now - cache.at : Number.POSITIVE_INFINITY
  /* Three failed rounds in a row: stop presenting the last reading as current. */
  if (cache.fails >= MAX_FAILS) {
    refresh(now).catch(() => {})
    return {
      ok: false,
      pending: false,
      fetchedAt: now,
      state: 'unknown',
      tone: 'idle',
      headline: 'Status feed unavailable',
      detail: 'no successful reading for ' + Math.round(MAX_FAILS * POLL_MS / 1000) + 's',
      updated: 0,
      entry: null,
      incidents: [],
      stale: true,
      fails: cache.fails,
      lastSuccess: cache.lastOk,
    }
  }
  if (age < CACHE_MS) return cache.payload
  if (cache.payload) {
    /* Warm the cache in the background and hand back what we already have. */
    refresh(now).catch(() => {})
    return { ...cache.payload, cached: true, lastSuccess: cache.lastOk, fails: cache.fails }
  }
  refresh(now).catch(() => {})
  return pendingStatus()
}


/* ------------------------------------------------------------------------- *
 * Session housekeeping: digest export and reversible removal.
 *
 * The Client half cannot touch the session store, so both live here: session
 * logs are read from `<data home>/sessions`, decoded from their zstd JSONL
 * form, folded into a Markdown digest, and "deleted" sessions are moved into
 * `sessions/.trash/<stamp>/` instead of being unlinked, so a removal can be
 * undone by moving the directory back.
 * ------------------------------------------------------------------------- */

const SESSION_LOG_NAMES = ['session.v4.jsonl.zstd', 'session.jsonl.zstd', 'session.v4.jsonl', 'session.jsonl']

/**
 * Every DSH home this machine may keep sessions in. A desktop install uses
 * `~/.dsh_desktop`, a `dsh web` profile uses `~/.dsh`, and DSH_HOME overrides
 * both — the relay serves whichever of them the current process can see, so it
 * must not assume a single layout.
 */
function dataHomes() {
  const homes = []
  const fromEnv = process.env.DSH_HOME
  if (typeof fromEnv === 'string' && fromEnv !== '') homes.push(fromEnv)
  const profileDir = process.env.DSH_PROFILE_DIR
  if (typeof profileDir === 'string' && profileDir !== '') homes.push(dirname(profileDir))
  homes.push(join(homedir(), '.dsh'), join(homedir(), '.dsh_desktop'))
  return Array.from(new Set(homes))
}

function dataHome() {
  return dataHomes()[0]
}

function sessionRoots() {
  return dataHomes().map((home) => join(home, 'sessions')).filter((root) => existsSync(root))
}

function sessionDirs() {
  const found = []
  for (const root of sessionRoots()) {
    let groups = []
    try {
      groups = readdirSync(root, { withFileTypes: true })
    } catch (error) {
      continue
    }
    for (const group of groups) {
      if (!group.isDirectory() || group.name === '.trash') continue
      const groupDir = join(root, group.name)
      let entries = []
      try {
        entries = readdirSync(groupDir, { withFileTypes: true })
      } catch (error) {
        continue
      }
      for (const entry of entries) {
        if (!entry.isDirectory() || !entry.name.startsWith('session')) continue
        found.push({
          id: entry.name.replace(/^session-/, ''),
          dir: join(groupDir, entry.name),
          group: group.name,
          root,
        })
      }
    }
  }
  return found
}

function textOfContent(content) {
  if (typeof content === 'string') return content.trim()
  if (!Array.isArray(content)) return ''
  return content
    .filter((block) => block && block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text)
    .join('\n')
    .trim()
}

function readSessionLog(dir) {
  const file = SESSION_LOG_NAMES.map((name) => join(dir, name)).find((path) => existsSync(path))
  if (!file) return null
  let text = null
  try {
    const raw = readFileSync(file)
    if (file.endsWith('.zstd')) {
      if (typeof zlib.zstdDecompressSync !== 'function') return null
      text = zlib.zstdDecompressSync(raw).toString('utf8')
    } else {
      text = raw.toString('utf8')
    }
  } catch (error) {
    return null
  }
  if (!text) return null
  let header = null
  const events = []
  for (const line of text.split('\n')) {
    if (line.trim() === '') continue
    let value
    try {
      value = JSON.parse(line)
    } catch (error) {
      continue
    }
    if (!header && value && value.type === 'session') {
      header = value
      continue
    }
    if (value) events.push(value)
  }
  return { header, events }
}

function digestSession(info) {
  const log = readSessionLog(info.dir)
  const base = {
    id: info.id,
    workspace: info.group,
    dir: info.dir,
    title: '',
    createdAt: 0,
    updatedAt: 0,
    cwd: '',
    preset: '',
    userCount: 0,
    assistantCount: 0,
    requests: [],
    outcomes: [],
    tools: new Map(),
    files: new Set(),
    commands: [],
    readable: Boolean(log),
  }
  if (!log) return base
  const header = log.header || {}
  base.createdAt = Number(header.createdAt) || 0
  base.updatedAt = base.createdAt
  base.cwd = typeof header.cwd === 'string' ? header.cwd : ''
  base.preset = typeof header.agentPreset === 'string' ? header.agentPreset : ''
  for (const event of log.events) {
    if (typeof event.time === 'number' && event.time > base.updatedAt) base.updatedAt = event.time
    const data = event.data || {}
    if (event.type === 'user/message') {
      base.userCount += 1
      const text = textOfContent(data.content)
      if (text) base.requests.push(text)
    } else if (event.type === 'assistant/message') {
      base.assistantCount += 1
      const text = textOfContent(data.message && data.message.content)
      if (text) base.outcomes.push(text)
    } else if (event.type === 'tool/call') {
      const name = typeof data.name === 'string' ? data.name : 'tool'
      base.tools.set(name, (base.tools.get(name) || 0) + 1)
      const args = typeof data.arguments === 'string' ? data.arguments : ''
      const pathMatch = /"(?:file_path|filePath|path|target)"\s*:\s*"([^"]+)"/.exec(args)
      if (pathMatch) base.files.add(pathMatch[1])
      if (name === 'bash' || name === 'shell') {
        const commandMatch = /"command"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(args)
        if (commandMatch) base.commands.push(commandMatch[1].replace(/\\n/g, '\n').slice(0, 400))
      }
    }
  }
  return base
}

function pad(value) {
  return String(value).padStart(2, '0')
}

function stampLabel(date = new Date()) {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`
}

function clockLabel(ms) {
  if (!ms) return '—'
  const date = new Date(ms)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function clip(text, limit) {
  const value = String(text || '').replace(/\r/g, '').trim()
  if (value.length <= limit) return value
  return `${value.slice(0, limit)}\n\n…（已截断，原文 ${value.length} 字）`
}

function fence(text) {
  return String(text || '').replace(/```/g, '``\u200b`')
}

function toolSummary(tools) {
  const rows = [...tools.entries()].sort((left, right) => right[1] - left[1])
  return rows.map(([name, count]) => `${name}×${count}`).join('、')
}

function digestMarkdown(digests, meta) {
  const lines = []
  lines.push(`# DSH 会话清理摘要（${meta.stamp}）`)
  lines.push('')
  lines.push(`- 导出时间：${meta.iso}`)
  lines.push(`- 会话数：${digests.length}`)
  if (meta.note) lines.push(`- 说明：${meta.note}`)
  lines.push('')
  lines.push('## 索引')
  lines.push('')
  lines.push('| # | 标题 | 工作区 | 最后活动 | 消息 | 主要工具 |')
  lines.push('| --- | --- | --- | --- | --- | --- |')
  digests.forEach((digest, index) => {
    const title = (digest.title || `会话 ${digest.id.slice(0, 8)}`).replace(/\|/g, '\\|')
    const workspace = (digest.cwd || digest.workspace).split('/').filter(Boolean).pop() || '—'
    lines.push(`| ${index + 1} | ${title} | ${workspace} | ${clockLabel(digest.updatedAt)} | ${digest.userCount + digest.assistantCount} | ${toolSummary(digest.tools) || '—'} |`)
  })
  digests.forEach((digest, index) => {
    lines.push('')
    lines.push(`## ${index + 1}. ${digest.title || `会话 ${digest.id.slice(0, 8)}`}`)
    lines.push('')
    lines.push(`- 会话：\`${digest.id}\``)
    lines.push(`- 工作区：\`${digest.cwd || digest.workspace}\``)
    if (digest.preset) lines.push(`- 预设：\`${digest.preset}\``)
    lines.push(`- 创建：${clockLabel(digest.createdAt)}　最后活动：${clockLabel(digest.updatedAt)}`)
    lines.push(`- 规模：用户消息 ${digest.userCount} 条、助手消息 ${digest.assistantCount} 条${digest.tools.size ? `、工具调用 ${[...digest.tools.values()].reduce((sum, value) => sum + value, 0)} 次` : ''}`)
    if (digest.readable === false) {
      lines.push('- ⚠️ 会话日志无法解码，仅保留元信息。')
      return
    }
    const first = digest.requests[0]
    const last = digest.outcomes[digest.outcomes.length - 1]
    if (first) {
      lines.push('')
      lines.push('**最初的请求**')
      lines.push('')
      lines.push('```text')
      lines.push(fence(clip(first, 900)))
      lines.push('```')
    }
    if (last) {
      lines.push('')
      lines.push('**最后的结论**')
      lines.push('')
      lines.push('```text')
      lines.push(fence(clip(last, 900)))
      lines.push('```')
    }
    if (digest.files.size > 0) {
      lines.push('')
      lines.push('**涉及的文件**')
      lines.push('')
      for (const file of [...digest.files].slice(0, 12)) lines.push(`- \`${file}\``)
      if (digest.files.size > 12) lines.push(`- …另有 ${digest.files.size - 12} 个`)
    }
    if (digest.commands.length > 0) {
      lines.push('')
      lines.push('**执行过的命令**')
      lines.push('')
      lines.push('```sh')
      digest.commands.slice(0, 8).forEach((command) => lines.push(fence(command)))
      lines.push('```')
    }
  })
  lines.push('')
  return lines.join('\n')
}


const DIGEST_PREFIX = 'dsh-session-digest-'

/**
 * The home this Host process belongs to. The desktop app runs from
 * `<home>/profiles/<name>`, a `dsh web` profile from its own home, and
 * DSH_HOME overrides both. Digests stay inside it so two profiles never
 * share a folder.
 */
function homeFromProfilePath(value) {
  if (typeof value !== 'string' || value === '') return null
  const marker = `${sep}profiles${sep}`
  const at = value.lastIndexOf(marker)
  if (at > 0) return value.slice(0, at)
  return null
}

function activeHome() {
  const profileDir = process.env.DSH_PROFILE_DIR
  const fromProfile = homeFromProfilePath(profileDir)
  if (fromProfile) return fromProfile
  /* A `dsh web` process usually has no DSH_* variables; its bundle still sits
   * inside `<home>/profiles/<name>/node_modules/<package>/index.js`. */
  const fromModule = homeFromProfilePath(moduleDirectory())
  if (fromModule) return fromModule
  const fromEnv = process.env.DSH_HOME
  if (typeof fromEnv === 'string' && fromEnv !== '') return fromEnv
  return join(homedir(), '.dsh_desktop')
}

/** Directory of this module, decoded from import.meta.url. */
function moduleDirectory() {
  try {
    const url = import.meta.url
    if (typeof url !== 'string' || !url.startsWith('file:')) return null
    const path = decodeURIComponent(new URL(url).pathname)
    return dirname(path)
  } catch (error) {
    return null
  }
}

/**
 * Where digests are written. An empty value means the default folder inside the
 * active DSH home; anything else is honoured as given, with `~` and relative
 * paths resolved so a path typed in the settings page behaves like a shell one.
 */
function digestFolder(raw) {
  const value = typeof raw === 'string' ? raw.trim() : ''
  if (value === '') return join(activeHome(), 'session-digests')
  const expanded = value === '~'
    ? homedir()
    : value.startsWith('~/') ? join(homedir(), value.slice(1)) : value
  return isAbsolute(expanded) ? resolve(expanded) : resolve(activeHome(), expanded)
}

function digestFolders(raw) {
  return [digestFolder(raw)]
}

function listDigests(rawDir) {
  const items = []
  for (const folder of digestFolders(rawDir)) {
    if (!existsSync(folder)) continue
    let names = []
    try { names = readdirSync(folder) } catch (error) { continue }
    for (const name of names) {
      if (!name.startsWith(DIGEST_PREFIX) || !name.endsWith('.md')) continue
      try {
        const info = statSync(join(folder, name))
        items.push({ name, folder, size: info.size, mtime: info.mtimeMs })
      } catch (error) { /* vanished between readdir and stat */ }
    }
  }
  items.sort((left, right) => right.mtime - left.mtime)
  return items.slice(0, 40)
}

function readDigest(rawName, rawDir) {
  const name = String(rawName || '').replace(/^.*[\\/]/, '')
  if (!name.startsWith(DIGEST_PREFIX) || !name.endsWith('.md')) return null
  for (const folder of digestFolders(rawDir)) {
    const file = join(folder, name)
    if (!existsSync(file)) continue
    try {
      const text = readFileSync(file, 'utf8')
      return { ok: true, name, path: file, text, bytes: Buffer.byteLength(text) }
    } catch (error) { /* unreadable */ }
  }
  return null
}

/* Session ids reach the Host in more than one shape (`<uuid>`, `session-<uuid>`,
 * `session:<uuid>`). Match on the uuid, not on the prefix. */
function matchSession(known, rawId) {
  const id = String(rawId)
  const direct = known.get(id)
  if (direct) return direct
  const stripped = known.get(id.replace(/^session[-:]/, ''))
  if (stripped) return stripped
  const tail = id.slice(-36)
  if (tail.length === 36) {
    const byTail = known.get(tail)
    if (byTail) return byTail
  }
  for (const entry of known.values()) {
    if (id.endsWith(entry.id)) return entry
  }
  return undefined
}

function exportDigests(ids, titles, note, rawDir) {
  const known = new Map(sessionDirs().map((entry) => [entry.id, entry]))
  const digests = []
  const missing = []
  for (const rawId of ids) {
    const id = String(rawId)
    const info = matchSession(known, id)
    if (!info) {
      missing.push(id)
      continue
    }
    const digest = digestSession(info)
    const known_title = titles && typeof titles === 'object' ? titles[id] : ''
    digest.title = String(known_title || '').trim()
    digests.push(digest)
  }
  if (digests.length === 0) {
    return { ok: false, error: 'no matching session directories', sessions: 0, missing }
  }
  const now = new Date()
  const stamp = stampLabel(now)
  const markdown = digestMarkdown(digests, { stamp, iso: now.toISOString(), note })
  const target = digestFolder(rawDir)
  mkdirSync(target, { recursive: true })
  const file = join(target, `dsh-session-digest-${stamp}.md`)
  writeFileSync(file, markdown, 'utf8')
  return { ok: true, file, name: `dsh-session-digest-${stamp}.md`, sessions: digests.length, missing, bytes: Buffer.byteLength(markdown) }
}

function trashSessions(ids) {
  const known = new Map(sessionDirs().map((entry) => [entry.id, entry]))
  const stamp = stampLabel()
  const moved = []
  const failed = []
  for (const rawId of ids) {
    const id = String(rawId)
    const info = matchSession(known, id)
    if (!info) {
      failed.push({ id, reason: 'not found' })
      continue
    }
    const destination = join(sessionsRoot(), '.trash', stamp, info.group, `session-${info.id}`)
    try {
      mkdirSync(dirname(destination), { recursive: true })
      renameSync(info.dir, destination)
      moved.push(info.id)
    } catch (error) {
      failed.push({ id, reason: error && error.message ? error.message : String(error) })
    }
  }
  return { ok: failed.length === 0, stamp, moved, failed, trash: join(sessionsRoot(), '.trash', stamp) }
}

/**
 * Deletes session directories outright — no trash copy. The Client asks for it
 * behind a second confirmation, and writes the Markdown digest first, so the
 * information survives even though the directory does not.
 */
function purgeSessions(ids) {
  const known = new Map(sessionDirs().map((entry) => [entry.id, entry]))
  const purged = []
  const failed = []
  for (const rawId of ids) {
    const id = String(rawId)
    const info = matchSession(known, id)
    if (!info) {
      failed.push({ id, reason: 'not found' })
      continue
    }
    try {
      rmSync(info.dir, { recursive: true, force: true })
      purged.push(info.id)
    } catch (error) {
      failed.push({ id, reason: error && error.message ? error.message : String(error) })
    }
  }
  return { ok: failed.length === 0, purged, failed }
}

function readBody(request, limit = 1_000_000) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    request.on('data', (chunk) => {
      size += chunk.length
      if (size > limit) {
        reject(new Error('body too large'))
        request.destroy()
        return
      }
      chunks.push(chunk)
    })
    request.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8')
      if (text.trim() === '') {
        resolve({})
        return
      }
      try {
        resolve(JSON.parse(text))
      } catch (error) {
        reject(new Error('invalid json body'))
      }
    })
    request.on('error', reject)
  })
}

function queryOf(url) {
  const at = url.indexOf('?')
  return new URLSearchParams(at === -1 ? '' : url.slice(at + 1))
}

/**
 * Archive or restore session directories through the workspace service. The
 * service is the same one the shipped sidebar uses, so the catalog, the
 * archived set and every open window update from a single call.
 */
async function shiftArchive(workspaces, ids, archive) {
  const method = archive ? 'archiveSession' : 'unarchiveSession'
  if (!workspaces || typeof workspaces[method] !== 'function') {
    return { ok: false, error: 'the workspace registry is unavailable in this build' }
  }
  const done = []
  const failed = []
  for (const id of ids) {
    try {
      await (archive ? workspaces.archiveSession(id, {}) : workspaces.unarchiveSession(id))
      done.push(id)
    } catch (error) {
      failed.push({ id, reason: error && error.message ? error.message : String(error) })
    }
  }
  return archive
    ? { ok: failed.length === 0, archived: done, failed }
    : { ok: failed.length === 0, restored: done, failed }
}

function idList(body) {
  const value = body && body.ids
  if (!Array.isArray(value)) return []
  return value.filter((id) => typeof id === 'string' && id !== '').slice(0, 500)
}

function sendJson(response, statusCode, value, allowOrigin) {
  const body = JSON.stringify(value)
  const headers = {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type, x-dsh-relay',
  }
  // Only a page served from this machine may script the relay: without the
  // echoed origin a cross-site fetch has no permission to read the answer.
  if (typeof allowOrigin === 'string') headers['access-control-allow-origin'] = allowOrigin
  response.writeHead(statusCode, headers)
  response.end(body)
}

/* A preflight must be bodyless: sending 204 with a body and content-length makes
 * Chrome drop the response, so every POST fails with "Failed to fetch". */
function sendNoContent(response, allowOrigin) {
  const headers = {
    'cache-control': 'no-store',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type, x-dsh-relay',
    'access-control-max-age': '600',
  }
  if (typeof allowOrigin === 'string') headers['access-control-allow-origin'] = allowOrigin
  response.writeHead(204, headers)
  response.end()
}

/** True for the app's own pages: loopback origins, file:// and Electron's null origin. */
/* The Desktop shell serves its pages from a custom scheme (Chromium reports
 * `dsh-app://app`), and packaged pages may arrive as `file://` or `null`. Those
 * are trusted as the app itself; an http(s) origin is only trusted on loopback.
 * `null` is refused for state-changing requests: any web page can sandbox an
 * iframe into that origin and post to a guessed loopback port. */
function isLocalOrigin(origin, mutating) {
  if (typeof origin !== 'string') return false
  if (origin === 'null' || origin === 'file://') return mutating !== true
  if (origin.toLowerCase().indexOf('dsh-app:') === 0) return true
  const scheme = origin.slice(0, origin.indexOf(':') + 1).toLowerCase()
  /* Other non-http schemes (browser extensions, other shells) may read the
   * loopback relay but never change a session. */
  if (scheme !== 'http:' && scheme !== 'https:') return mutating !== true
  return /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(origin)
}

function createRelay(hooks) {
  const archive = hooks && hooks.archive
  const unarchive = hooks && hooks.unarchive
  /* A caller that reports "Failed to fetch" may never have reached this server;
   * the last few requests make that difference visible without a log file. */
  const recent = []
  return createServer((request, response) => {
    const url = request.url || '/'
    const origin = request.headers.origin
    const mutating = request.method === 'POST'
    const allowOrigin = origin === undefined ? '*' : (isLocalOrigin(origin, mutating) ? origin : null)
    const note = (statusCode) => {
      recent.push({ at: Date.now(), method: request.method || '', url, origin: origin || '', status: statusCode })
      if (recent.length > 200) recent.shift()
    }
    const reply = (statusCode, value) => {
      note(statusCode)
      sendJson(response, statusCode, value, allowOrigin)
    }
    if (allowOrigin === null) {
      note(403)
      sendJson(response, 403, { ok: false, error: 'origin not allowed' }, undefined)
      return
    }
    if (request.method === 'OPTIONS') {
      note(204)
      sendNoContent(response, allowOrigin)
      return
    }
    if (request.method === 'GET' && url.startsWith('/requests')) {
      reply(200, { ok: true, items: recent })
      return
    }
    if (request.method === 'POST' && request.headers['x-dsh-relay'] !== '1') {
      reply(403, { ok: false, error: 'relay header required' })
      return
    }
    if (request.method === 'POST' && url.startsWith('/export')) {
      readBody(request).then((body) => {
        const ids = idList(body)
        if (ids.length === 0) {
          reply(400, { ok: false, error: 'ids required' })
          return
        }
        try {
          reply(200, exportDigests(
            ids,
            body.titles,
            typeof body.note === 'string' ? body.note : '',
            typeof body.dir === 'string' ? body.dir : '',
          ))
        } catch (error) {
          reply(200, { ok: false, error: error && error.message ? error.message : String(error) })
        }
      }, (error) => reply(400, { ok: false, error: error.message }))
      return
    }
    if (request.method === 'POST' && url.startsWith('/trash')) {
      readBody(request).then((body) => {
        const ids = idList(body)
        if (ids.length === 0) {
          reply(400, { ok: false, error: 'ids required' })
          return
        }
        try {
          reply(200, trashSessions(ids))
        } catch (error) {
          reply(200, { ok: false, error: error && error.message ? error.message : String(error) })
        }
      }, (error) => reply(400, { ok: false, error: error.message }))
      return
    }
    if (request.method === 'POST' && url.startsWith('/purge')) {
      readBody(request).then((body) => {
        const ids = idList(body)
        if (ids.length === 0) {
          reply(400, { ok: false, error: 'ids required' })
          return
        }
        try {
          reply(200, purgeSessions(ids))
        } catch (error) {
          reply(200, { ok: false, error: error && error.message ? error.message : String(error) })
        }
      }, (error) => reply(400, { ok: false, error: error.message }))
      return
    }
    if (request.method === 'POST' && (url.startsWith('/archive') || url.startsWith('/unarchive'))) {
      const wantsArchive = url.startsWith('/archive')
      const handler = wantsArchive ? archive : unarchive
      readBody(request).then((body) => {
        const ids = idList(body)
        if (ids.length === 0) {
          reply(400, { ok: false, error: 'ids required' })
          return
        }
        if (typeof handler !== 'function') {
          reply(200, { ok: false, error: 'the workspace registry is unavailable in this build' })
          return
        }
        Promise.resolve(handler(ids)).then(
          (result) => reply(200, result),
          (error) => reply(200, { ok: false, error: error && error.message ? error.message : String(error) }),
        )
      }, (error) => reply(400, { ok: false, error: error.message }))
      return
    }
    if (request.method !== 'GET') {
      reply(405, { ok: false, error: 'method not allowed' })
      return
    }
    if (url.startsWith('/sessions')) {
      const ids = sessionDirs().map((entry) => entry.id)
      reply(200, { ok: true, count: ids.length, ids })
      return
    }
    if (url.startsWith('/digests')) {
      const params = queryOf(url)
      reply(200, { ok: true, folder: digestFolder(params.get('dir')), items: listDigests(params.get('dir')) })
      return
    }
    if (url.startsWith('/digest')) {
      const params = queryOf(url)
      const found = readDigest(params.get('file'), params.get('dir'))
      if (!found) {
        reply(404, { ok: false, error: 'digest not found' })
        return
      }
      reply(200, found)
      return
    }
    // JSONP bridge: a <script> tag is not subject to CORS, so a window whose fetch to
    // loopback is blocked can still read the status through this route.
    if (url.startsWith('/status.js')) {
      readStatus(false).then((payload) => {
        const body = 'window.__dshWsfStatus = ' + JSON.stringify(payload) + ';'
        const headers = {
          'content-type': 'application/javascript; charset=utf-8',
          'content-length': Buffer.byteLength(body),
          'cache-control': 'no-store',
        }
        if (typeof allowOrigin === 'string') headers['access-control-allow-origin'] = allowOrigin
        response.writeHead(200, headers)
        response.end(body)
      }, () => {
        response.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' })
        response.end('window.__dshWsfStatus = null;')
      })
      return
    }

    if (url.startsWith('/status')) {
      const force = /[?&]refresh=1/.test(url)
      readStatus(force).then(
        (payload) => reply(200, payload),
        (error) => reply(200, {
          ok: false,
          state: 'unknown',
          tone: 'idle',
          headline: 'Status feed unavailable',
          detail: error && error.message ? error.message : String(error),
          updated: 0,
          incidents: [],
        }),
      )
      return
    }
    if (url.startsWith('/health')) {
      reply(200, {
        ok: true,
        feed: FEED_URL,
        sessions: sessionDirs().length,
        zstd: typeof zlib.zstdDecompressSync === 'function',
      })
      return
    }
    reply(404, { ok: false, error: 'not found' })
  })
}

function listenOn(server, port) {
  return new Promise((resolve) => {
    const onError = (error) => {
      server.removeListener('listening', onListening)
      resolve({ ok: false, error })
    }
    const onListening = () => {
      server.removeListener('error', onError)
      resolve({ ok: true, port })
    }
    server.once('error', onError)
    server.once('listening', onListening)
    server.listen(port, '127.0.0.1')
  })
}

async function startRelay(hooks) {
  for (const port of PORTS) {
    const server = createRelay(hooks)
    const result = await listenOn(server, port)
    if (result.ok) {
      /* Warm the cache so the first Client poll is instant. */
      readStatus().catch(() => {})
      return server
    }
    try { server.close() } catch (error) { /* already closed */ }
  }
  return null
}

export function apply(ctx) {
  let server = null
  let closed = false

  /* Archive and restore are Host-side operations: the workspace service owns
   * both the session list and the archived set, and the Client reaches it
   * through this relay instead of crossing the package bridge. */
  const workspaces = () => {
    try {
      return ctx && typeof ctx.get === 'function' ? ctx.get('workspaceRegistry') : undefined
    } catch (error) {
      return undefined
    }
  }
  const hooks = {
    archive: (ids) => shiftArchive(workspaces(), ids, true),
    unarchive: (ids) => shiftArchive(workspaces(), ids, false),
  }

  const boot = startRelay(hooks).then((started) => {
    if (closed) {
      try { if (started) started.close() } catch (error) { /* ignore */ }
      return
    }
    server = started
    if (!started) {
      console.warn('[workspace-session-filter] no loopback port available for the status relay')
    }
  })

  const dispose = () => {
    closed = true
    boot.then(() => {
      if (server) {
        try { server.close() } catch (error) { /* ignore */ }
        server = null
      }
    }, () => {})
  }

  /**
   * Keep a reading warm on our own cadence. The feed caches upstream for 60s and
   * every fetch is a conditional GET, so this costs one cheap request a minute
   * while the app runs — in exchange an expired reading becomes a rare sight.
   */
  let warmer = null
  const warm = () => {
    if (closed) return
    refresh(Date.now()).catch(() => {})
  }
  const startWarmer = () => {
    warm()
    warmer = setInterval(warm, POLL_MS)
    if (warmer && typeof warmer.unref === 'function') warmer.unref()
  }
  const stopWarmer = () => {
    if (warmer) {
      clearInterval(warmer)
      warmer = null
    }
  }
  boot.then(() => { if (!closed && server) startWarmer() }, () => {})

  const disposeAll = () => {
    stopWarmer()
    dispose()
  }

  if (ctx && typeof ctx.effect === 'function') ctx.effect(() => disposeAll)
  else return disposeAll
  return undefined
}

/* Exposed for `test/relay.mjs`, which drives the real HTTP routes against a
 * stub workspace service. The bundle entry stays `apply`; these names only add
 * reachable seams for tests. */
export { createRelay, shiftArchive }
