/* Relay test: starts the real HTTP server from index.js against a stub
 * workspace service, then drives archive / restore / digest-folder routes.
 * Run with `node test/relay.mjs`.
 *
 * The archive routes exist because the Client cannot call the Host service
 * directly; what matters here is that the route reaches the service with the
 * ids it was given, reports per-id failures instead of a blanket error, and
 * refuses a cross-site caller.
 */
import assert from 'node:assert'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/* A throwaway data home keeps the digest tests away from the running app, and
 * lets the default folder be asserted without touching a real one. It has to be
 * set before the module is imported: the host reads it at call time, but the
 * import also probes the module path for a profile directory. */
const home = mkdtempSync(join(tmpdir(), 'dwsf-home-'))
mkdirSync(join(home, 'sessions', 'grp', 'session-abc-123'), { recursive: true })
process.env.DSH_HOME = home
/* A profile directory outranks DSH_HOME when the host resolves the data home,
 * and this shell exports the running app's profile; without clearing it the
 * default-folder case would write into the live installation. */
delete process.env.DSH_PROFILE_DIR

const { createRelay, shiftArchive } = await import('../index.js')

const calls = []
const workspaces = {
  async archiveSession(id) {
    calls.push(['archive', id])
    if (id === 'boom') throw new Error('archive refused for this session')
  },
  async unarchiveSession(id) {
    calls.push(['unarchive', id])
  },
}

const server = createRelay({
  archive: (ids) => shiftArchive(workspaces, ids, true),
  unarchive: (ids) => shiftArchive(workspaces, ids, false),
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}`

const post = (path, body, extra) => fetch(base + path, {
  method: 'POST',
  headers: Object.assign({
    'content-type': 'application/json',
    'x-dsh-relay': '1',
    origin: base,
  }, extra || {}),
  body: JSON.stringify(body),
})

/* ------------------------------- preflight ------------------------------- */
/* A 204 that carries a body and a content-length makes Chrome drop the
 * response, which turns every POST into "Failed to fetch". */
const preflight = await fetch(base + '/purge', {
  method: 'OPTIONS',
  headers: {
    origin: base,
    'access-control-request-method': 'POST',
    'access-control-request-headers': 'content-type,x-dsh-relay',
  },
})
assert.strictEqual(preflight.status, 204, 'the preflight answers no content')
assert.strictEqual(await preflight.text(), '', 'the preflight carries no body')
assert.strictEqual(preflight.headers.get('content-length'), null, 'a 204 must not announce a body length')
assert.strictEqual(preflight.headers.get('access-control-allow-origin'), base, 'the preflight echoes the caller origin')
assert.ok(String(preflight.headers.get('access-control-allow-headers')).includes('x-dsh-relay'), 'the relay header passes preflight')
assert.strictEqual(calls.length, 0, 'a preflight never reaches a service')

/* The request ring is what tells an empty log (the page never sent anything)
 * from a rejected response (it sent, the browser refused to read it). */
const ring = await (await fetch(base + '/requests')).json()
assert.ok(Array.isArray(ring.items) && ring.items.length >= 1, 'the relay keeps a recent-request ring')
assert.ok(ring.items.some((entry) => entry.method === 'OPTIONS' && entry.url === '/purge' && entry.status === 204), 'the preflight is recorded')

/* --------------------------------- archive ------------------------------- */
let response = await post('/archive', { ids: ['session-a', 'boom'] })
assert.strictEqual(response.status, 200)
let value = await response.json()
assert.deepStrictEqual(value.archived, ['session-a'], 'the accepted id is reported as archived')
assert.strictEqual(value.ok, false, 'a refused id makes the answer incomplete')
assert.strictEqual(value.failed.length, 1, 'the refusal is reported per id')
assert.strictEqual(value.failed[0].id, 'boom')
assert.ok(String(value.failed[0].reason).includes('archive refused'), 'the service message survives')
assert.deepStrictEqual(calls, [['archive', 'session-a'], ['archive', 'boom']])

response = await post('/unarchive', { ids: ['session-a'] })
value = await response.json()
assert.deepStrictEqual(value.restored, ['session-a'])
assert.strictEqual(calls.at(-1)[0], 'unarchive', 'restore reaches the other service method')

response = await post('/archive', { ids: [] })
assert.strictEqual(response.status, 400, 'an empty request is a client error')

response = await post('/archive', { ids: ['x'] }, { origin: 'https://evil.example' })
assert.strictEqual(response.status, 403, 'a foreign origin cannot archive sessions')


response = await fetch(base + '/archive', {
  method: 'POST',
  headers: { 'content-type': 'application/json', origin: base },
  body: JSON.stringify({ ids: ['x'] }),
})
assert.strictEqual(response.status, 403, 'the relay header is required, not just a local origin')
assert.strictEqual(calls.filter(([kind, id]) => id === 'x').length, 0, 'no refused request reached the service')
/* The Desktop shell is not an http(s) page: Chromium reports its own scheme,
 * and a page that is not allowed there fails every relay call. */
response = await post('/archive', { ids: ['x'] }, { origin: 'dsh-app://app' })
assert.strictEqual(response.status, 200, 'the shell scheme reaches the services')
assert.strictEqual(response.headers.get('access-control-allow-origin'), 'dsh-app://app', 'the answer is readable by the shell')

response = await post('/archive', { ids: ['x'] }, { origin: 'null' })
assert.strictEqual(response.status, 403, 'a sandboxed frame cannot post')

response = await post('/archive', { ids: ['x'] }, { origin: 'chrome-extension://abcdef' })
assert.strictEqual(response.status, 403, 'another app scheme may not change sessions')
const extensionHealth = await fetch(base + '/health', { headers: { origin: 'chrome-extension://abcdef' } })
assert.strictEqual(extensionHealth.status, 200, 'but it may read the relay state')

const health = await fetch(base + '/health', { headers: { origin: 'dsh-app://app' } })
assert.strictEqual(health.status, 200, 'the shell reads health too')
assert.strictEqual(health.headers.get('access-control-allow-origin'), 'dsh-app://app', 'health echoes the shell origin')

/* ----------------------------- digest folder ----------------------------- */
const folder = mkdtempSync(join(tmpdir(), 'dwsf-relay-'))
try {
  const target = join(folder, 'nested', 'digests')
  response = await post('/export', { ids: ['abc-123'], titles: { 'abc-123': 'Relay fixture' }, dir: target })
  value = await response.json()
  assert.strictEqual(value.ok, true, 'the export succeeds for a session directory that exists')
  assert.ok(value.file.startsWith(target), `the digest went to the requested folder: ${value.file}`)
  assert.ok(statSync(value.file).isFile(), 'the digest file exists')
  assert.ok(readFileSync(value.file, 'utf8').includes('Relay fixture'), 'the title travels with the request')

  response = await post('/export', { ids: ['abc-123'], titles: {}, dir: '' })
  value = await response.json()
  assert.ok(value.file.startsWith(join(home, 'session-digests')),
    `an empty folder falls back to the data home: ${value.file}`)

  response = await fetch(`${base}/digests?dir=${encodeURIComponent(target)}`)
  value = await response.json()
  assert.strictEqual(value.folder, target, 'the listing answers with the folder it used')
  assert.strictEqual(value.items.length, 1, 'the listing finds the new digest')
  const name = value.items[0].name

  response = await fetch(`${base}/digest?file=${encodeURIComponent(name)}&dir=${encodeURIComponent(target)}`)
  value = await response.json()
  assert.strictEqual(value.ok, true, 'the digest reads back from the same folder')
  assert.ok(value.text.includes('Relay fixture'))
  /* Deleting a row removes the session directory itself, so the route has to
   * report both what went and what it could not remove. */
  response = await post('/purge', { ids: ['session-abc-123', '__missing__'] })
  value = await response.json()
  assert.deepStrictEqual(value.purged, ['abc-123'], 'the purge reports the id it removed, without the directory prefix')
  assert.strictEqual(value.failed.length, 1, 'and each id it could not remove')
  assert.throws(() => statSync(join(home, 'sessions', 'grp', 'session-abc-123')), 'the directory is gone')
} finally {
  rmSync(folder, { recursive: true, force: true })
  rmSync(home, { recursive: true, force: true })
}

server.close()
console.log('relay: ok')
