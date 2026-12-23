/* Logic smoke test: renders the real components against fixture snapshots.
 * Run with `node test/smoke.cjs` (no dependencies; React is a small local stub).
 *
 * A hand-written mini React (hooks keyed by tree path) renders the real
 * component functions against fixture snapshots, then drives chips + 更多. */
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert')

const path = require('node:path')
const FILE = path.resolve(__dirname, '..', 'client.js')

/* ------------------------------ mini react ------------------------------ */
const hookStore = new Map()
const classStore = new Map()
let currentInst = null

function createElement(type, props, ...children) {
  const merged = Object.assign({}, props || {})
  if (children.length > 0) merged.children = children.length === 1 ? children[0] : children
  return { type, props: merged }
}
const useState = (init) => {
  const inst = currentInst
  const i = inst.cursor++
  if (!(i in inst.hooks)) inst.hooks[i] = typeof init === 'function' ? init() : init
  return [inst.hooks[i], (next) => {
    inst.hooks[i] = typeof next === 'function' ? next(inst.hooks[i]) : next
  }]
}
const useEffect = () => { currentInst.cursor++ }
const useRef = (init) => {
  const inst = currentInst
  const i = inst.cursor++
  if (!(i in inst.hooks)) inst.hooks[i] = { current: init }
  return inst.hooks[i]
}
class Component {
  constructor(props) { this.props = props; this.state = {} }
  setState(next) { Object.assign(this.state, typeof next === 'function' ? next(this.state) : next) }
}
const React = { createElement, useState, useEffect, useRef, Component, Fragment: Symbol('fragment') }

/* ------------------------------- renderer ------------------------------- */
function flatten(node, out) {
  if (node === null || node === undefined || node === false || node === true) return out
  if (Array.isArray(node)) { for (const child of node) flatten(child, out); return out }
  out.push(node)
  return out
}

function renderElement(node, path) {
  if (node === null || node === undefined || node === false || node === true) return null
  if (typeof node === 'string' || typeof node === 'number') return { text: String(node) }
  if (Array.isArray(node)) return node.map((child, i) => renderElement(child, path + '/' + i)).filter((n) => n !== null)
  const type = node.type
  const props = node.props || {}
  if (typeof type === 'string') {
    const children = []
    for (const child of flatten(props.children, [])) {
      const rendered = renderElement(child, path + '/' + children.length)
      if (rendered === null) continue
      children.push(rendered)
    }
    return { tag: type, props, children }
  }
  if (type === React.Fragment) return renderElement(props.children, path + '/f')
  if (typeof type === 'function') {
    const inst = hookStore.get(path) || { hooks: [], cursor: 0 }
    hookStore.set(path, inst)
    inst.cursor = 0
    const previous = currentInst
    currentInst = inst
    let output
    try {
      if (type.prototype && typeof type.prototype.render === 'function') {
        let instance = classStore.get(path)
        if (instance === undefined) { instance = new type(props); classStore.set(path, instance) } else { instance.props = props }
        output = instance.render()
      } else {
        output = type(props)
      }
    } finally {
      currentInst = previous
    }
    return renderElement(output, path + '/o')
  }
  throw new Error('unknown element type: ' + String(type))
}

function walk(node, visit) {
  if (node === null || node === undefined) return
  if (Array.isArray(node)) { for (const child of node) walk(child, visit); return }
  visit(node)
  for (const child of node.children || []) walk(child, visit)
}
function textOf(node) {
  let out = ''
  walk(node, (item) => { if (typeof item.text === 'string') out += item.text })
  return out
}
function findAll(root, predicate) {
  const hits = []
  walk(root, (node) => { if (node.tag && predicate(node)) hits.push(node) })
  return hits
}
const buttonsWithClass = (root, cls) => findAll(root, (n) => n.tag === 'button' && n.props.className === cls)
const rowsWithClass = (root, cls) => findAll(root, (n) => (n.tag === 'button' || n.tag === 'div')
  && n.props.className === cls && (n.tag === 'div' ? n.props.role === 'button' : true))
const buttonByText = (root, text) => buttonsWithClass(root, 'dwsf-filter').concat(buttonsWithClass(root, 'dwsf-reset'))
  .find((node) => textOf(node).trim().startsWith(text))

/* --------------------------------- module -------------------------------- */
const source = fs.readFileSync(FILE, 'utf8')
const hostSource = fs.readFileSync(path.join(__dirname, '..', 'index.js'), 'utf8')
let spec = null
const seenStore = new Map()
/* A leftover 1.8.4 nav preference must not resurrect the removed left-nav entry. */
seenStore.set('dsh-workspace-session-filter:nav.v1', '1')
const sandbox = {
  window: { __ModuleLoader__: { load(value) { spec = value } } },
  localStorage: {
    getItem: (key) => (seenStore.has(key) ? seenStore.get(key) : null),
    setItem: (key, value) => { seenStore.set(key, String(value)) },
    removeItem: (key) => { seenStore.delete(key) },
  },
  document: {
    createElement: () => ({ dataset: {}, remove() {}, textContent: '' }),
    head: { appendChild() {} },
    addEventListener() {}, removeEventListener() {},
  },
  Node: class Node {},
  console: { log() {}, error() {} },
  setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {},
  Date,
}
vm.runInNewContext(source, sandbox, { filename: FILE })
assert.ok(spec, 'module did not call window.__ModuleLoader__.load')
assert.strictEqual(spec.id, 'dsh-workspace-session-filter')

const plugin = spec.factory((name) => {
  if (name === 'react') return React
  throw new Error('unexpected require: ' + name)
})
assert.strictEqual(Array.from(plugin.inject).join(','), 'slots')
assert.strictEqual(typeof plugin.apply, 'function')

/* ------------------------------ fake services ---------------------------- */
const registered = { dicts: new Map(), styles: [], entries: [], opened: [], navigated: [] }
const translate = (key, params) => {
  const dict = registered.dicts.get('zh') || {}
  let text = dict[key] !== undefined ? dict[key] : key
  if (params) for (const name of Object.keys(params)) text = text.split('{' + name + '}').join(String(params[name]))
  return text
}
const locale = {
  bind: () => (key, params) => translate(key, params),
  register: (ns, dicts) => {
    for (const [id, dict] of Object.entries(dicts)) registered.dicts.set(id, dict)
    return () => {}
  },
  getLocale: () => ({ active: 'zh', locales: [{ id: 'zh' }, { id: 'en' }], revision: 1 }),
}
let currentSlot = null
const ctx = {
  get(name) {
    if (name === 'locale') return locale
    if (name === 'styles') return { insert: (css) => { registered.styles.push(css); return () => {} } }
    if (name === 'uiWorkspace') return { openSession: (id) => registered.opened.push(id) }
    if (name === 'pluginNavigation') return { openBundle: (name) => registered.navigated.push(name) }
    return undefined
  },
  effect(callback) { const dispose = callback(); return dispose || (() => {}) },
  slots: {
    inject(slot, callback) {
      const previous = currentSlot
      currentSlot = slot
      const dispose = callback()
      currentSlot = previous
      return () => { if (typeof dispose === 'function') dispose() }
    },
    register(options, component) {
      const entry = [currentSlot, options, component]
      registered.entries.push(entry)
      return () => {
        const index = registered.entries.indexOf(entry)
        if (index >= 0) registered.entries.splice(index, 1)
      }
    },
  },
}
plugin.apply(ctx)

const panelEntry = registered.entries.find(([slot]) => slot === 'main')
const detailEntry = registered.entries.find(([slot]) => slot === 'plugins.detail.section')
assert.ok(panelEntry, 'main registration missing')
assert.ok(detailEntry, 'plugins.detail.section registration missing')
assert.ok(!registered.entries.some(([slot]) => slot === 'settings.section'),
  'the settings left nav no longer lists this plugin')
assert.ok(!registered.entries.some(([slot]) => slot === 'settings.section.icon'),
  'the settings nav icon goes with the section')
assert.ok(!registered.entries.some(([slot]) => slot === 'settings.plugins.tab'),
  'settings.plugins.tab was removed from the Harness; the plugin detail section replaces it')
assert.strictEqual(panelEntry[1].key, 'session-filter')
assert.strictEqual(detailEntry[1].id, 'session-filter-settings')
assert.strictEqual(detailEntry[1].order, 20)
assert.strictEqual(detailEntry[1].locale, 'workspace-session-filter')
assert.ok(!registered.entries.some(([slot]) => slot === 'sidebar.panellist'),
  'the plugin never registers a left-nav entry, even with the old nav preference stored')
assert.strictEqual(registered.dicts.get('zh')['panel.title'], '工作区会话')
assert.ok(registered.styles[0].includes('.dwsf-page'), 'stylesheet missing page rule')

/* --------------------------------- fixtures ------------------------------ */
const now = Date.now()
/* s7 is an old session whose last-seen stamp sits just before its last update,
 * so the unread dimension has to catch it without any native completion flag. */
seenStore.set('dsh-workspace-session-filter:seen.v1', JSON.stringify({
  s7: now - 10 * 86400000 - 60000,
}))
const summary = (id, title, extra) => Object.assign({
  id, displayTitle: title, title, running: false, retainedBy: {}, blank: false, updatedAt: now - 5 * 60000,
}, extra)
const byId = {
  s1: summary('s1', 'Alpha API', { running: true, updatedAt: now - 5 * 60000 }),
  s2: summary('s2', 'Beta docs', { updatedAt: now - 2 * 3600000 }),
  s3: summary('s3', '', { blank: true, retainedBy: { mainView: 1 }, updatedAt: now - 60000 }),
  s4: summary('s4', 'Archived one', { running: true, updatedAt: now - 60000 }),
  s5: summary('s5', 'Subagent run', { running: true, origin: 'subagent', updatedAt: now - 60000 }),
  s6: summary('s6', 'Stray session', { updatedAt: now - 3 * 3600000 }),
  s7: summary('s7', 'Ancient session', { updatedAt: now - 10 * 86400000 }),
  s9: summary('s9', 'Finished digest', { updatedAt: now - 4 * 86400000 }),
}
const listState = { ids: ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's9'], byId, phase: 'ready' }
const workspaceState = {
  items: [
    { workspaceId: 'w1', path: '/Users/x/alpha', title: 'Alpha', sessionIds: ['s1', 's2', 's3', 's4', 's5'] },
    { workspaceId: 'w2', path: '/Users/x/beta', title: '', sessionIds: ['s7', 's9'] },
  ],
  archivedSessionIds: ['s4', 's9'],
  pinnedSessionIds: [],
  phase: 'ready',
}
const statusMap = new Map([
  ['s1', { running: true }],
  ['s2', { pendingInteraction: { kind: 'approval' } }],
  ['s6', { completionUnread: true }],
])
const panelsOpened = []
const settingsOpened = []
const props = {
  t: locale.bind('workspace-session-filter'),
  onOpen: (id) => registered.opened.push(id),
  onOpenPanel: () => panelsOpened.push('panel'),
  onOpenSettings: () => settingsOpened.push('settings'),
  useSessions: (sel) => sel(listState),
  useWorkspaces: (sel) => sel(workspaceState),
  useSessionStatus: (sel) => sel(statusMap),
  size: 20,
  active: false,
}

/* ------------------------------- assertions ------------------------------ */
const DAY_MS = 24 * 3600 * 1000
const visibleIds = ['s1', 's2', 's3', 's6', 's7']
const recentCount = visibleIds.filter((id) => now - byId[id].updatedAt <= DAY_MS).length
const recentChip = '近一天' + recentCount
function renderInto(component, extraProps) {
  return renderElement(createElement(component, Object.assign({}, props, extraProps)), 'root')
}
const ownPkg = { name: 'dsh-workspace-session-filter', installed: true, enabled: true, rows: [] }
const ownSubject = { kind: 'bundle', pkg: ownPkg }
const renderSettings = (extra) => renderInto(detailEntry[2], Object.assign({ subject: ownSubject }, extra))

let tree = renderInto(panelEntry[2])
let chips = buttonsWithClass(tree, 'dwsf-filter')
assert.deepStrictEqual(chips.map((n) => textOf(n).trim()), ['全部5', '收藏0', '已归档2', '更多'],
  'the header keeps 全部 / 收藏 / 已归档 plus the 更多 menu, all on one line')
assert.ok(source.includes('.dwsf-fgroup{display:contents}'), 'the three groups dissolve into one row instead of stacking as blocks')
let rows = rowsWithClass(tree, 'dwsf-row')
assert.strictEqual(rows.length, 5, 'archived / subagent / non-current blank excluded')
let groups = findAll(tree, (n) => n.props.className === 'dwsf-group')
assert.strictEqual(groups.length, 1, 'one flat table by default')
let cells = findAll(tree, (n) => n.props.className === 'dwsf-workspace')
assert.strictEqual(cells.length, 5, 'every row carries a workspace cell')
assert.ok(cells.some((n) => textOf(n).includes('Alpha')))
assert.ok(cells.some((n) => textOf(n).includes('beta')), 'basename fallback for untitled workspace')
assert.ok(cells.some((n) => textOf(n).includes('未归类')), 'a session in no workspace says so')
assert.ok(textOf(tree).includes('5 个会话 · 3 个工作区'))
assert.strictEqual(buttonByText(tree, '运行中'), undefined, 'the running filter lives in the footer chip, not the panel header')
assert.strictEqual(buttonByText(tree, '不活跃'), undefined, 'the inactive filter is removed from the panel')
assert.ok(textOf(tree).includes('新会话'), 'blank current session labelled')
assert.ok(textOf(tree).includes('等待审批'), 'awaiting label rendered')

assert.strictEqual(buttonByText(tree, '清除筛选'), undefined, 'reset hidden while unfiltered')

const moreButton = () => buttonsWithClass(tree, 'dwsf-filter').find((n) => n.props['aria-haspopup'] === 'menu')
moreButton().props.onClick()
tree = renderInto(panelEntry[2])
assert.strictEqual(findAll(tree, (n) => n.props.className === 'dwsf-menu').length, 1, 'menu opens')
let items = findAll(tree, (n) => n.tag === 'button' && n.props.role === 'menuitemradio')
assert.deepStrictEqual(items.map((n) => textOf(n).trim()), ['不限时间', '最近一天', '最近三天', '最近一周', '最近一个月'],
  'the menu carries only the rolling ranges')
assert.ok(!textOf(tree).includes('不活跃'), 'the inactive cleanup filter is gone')
assert.strictEqual(items[0].props['aria-checked'], 'true')

items[2].props.onClick()
tree = renderInto(panelEntry[2])
assert.strictEqual(findAll(tree, (n) => n.props.className === 'dwsf-menu').length, 0, 'menu closes after pick')
assert.strictEqual(rowsWithClass(tree, 'dwsf-row').length, 4, '10-day-old session dropped by 最近三天')
assert.strictEqual(findAll(tree, (n) => n.props.className === 'dwsf-group').length, 1)
assert.strictEqual(textOf(moreButton()).trim(), '最近三天')

moreButton().props.onClick()
tree = renderInto(panelEntry[2])
items = findAll(tree, (n) => n.tag === 'button' && n.props.role === 'menuitemradio')
items[0].props.onClick()
tree = renderInto(panelEntry[2])
assert.strictEqual(rowsWithClass(tree, 'dwsf-row').length, 5)

/* --------------------------- table head and sorting ---------------------- */
const head = findAll(tree, (n) => n.props.className === 'dwsf-tableHead')[0]
assert.ok(head, 'the table needs a header row')
const headTime = () => findAll(tree, (n) => n.tag === 'button' && String(n.props.className).indexOf('dwsf-thTime') !== -1)[0]
assert.strictEqual(headTime().props['aria-sort'], 'descending', 'newest first by default')
const titleOfRow = (node) => textOf(findAll(node, (n) => n.props.className === 'dwsf-title')[0]).trim()
const newestFirst = titleOfRow(rowsWithClass(tree, 'dwsf-row')[0])
headTime().props.onClick()
tree = renderInto(panelEntry[2])
assert.strictEqual(headTime().props['aria-sort'], 'ascending', 'the header toggles to ascending')
const oldestFirst = titleOfRow(rowsWithClass(tree, 'dwsf-row')[0])
assert.notStrictEqual(oldestFirst, newestFirst, 'the toggle reverses the order')
assert.strictEqual(oldestFirst, titleOfRow(rowsWithClass(tree, 'dwsf-row')[0]))
headTime().props.onClick()
tree = renderInto(panelEntry[2])
assert.strictEqual(titleOfRow(rowsWithClass(tree, 'dwsf-row')[0]), newestFirst, 'clicking again restores newest first')

/* 会话 and 工作区 sort from their own headers, each carrying an arrow. */
const headByClass = (name) => findAll(tree, (n) => n.tag === 'button' && String(n.props.className).indexOf(name) !== -1)[0]
const names = (nodes) => nodes.map((node) => titleOfRow(node))
const visibleTitles = () => names(rowsWithClass(tree, 'dwsf-row'))
headByClass('dwsf-thTitle').props.onClick()
tree = renderInto(panelEntry[2])
assert.strictEqual(headByClass('dwsf-thTitle').props['aria-sort'], 'ascending', 'the session header sorts by name')
const byName = visibleTitles().slice().sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'))
assert.deepStrictEqual(visibleTitles(), byName, 'rows follow the session name order')
assert.strictEqual(headByClass('dwsf-thTitle').props['data-active'], 'true', 'the active header is marked')
assert.strictEqual(headByClass('dwsf-thTime').props['data-active'], 'false', 'the other headers are not')
headByClass('dwsf-thTitle').props.onClick()
tree = renderInto(panelEntry[2])
assert.strictEqual(headByClass('dwsf-thTitle').props['aria-sort'], 'descending', 'clicking again reverses the name order')
assert.deepStrictEqual(visibleTitles(), byName.slice().reverse(), 'the reverse order is exact')
headByClass('dwsf-thWorkspace').props.onClick()
tree = renderInto(panelEntry[2])
assert.strictEqual(headByClass('dwsf-thWorkspace').props['aria-sort'], 'ascending', 'the workspace header sorts by workspace')
const workspaceOrder = (nodes) => nodes.map((node) => textOf(findAll(node, (n) => n.props.className === 'dwsf-workspace')[0]).trim())
const spaces = workspaceOrder(rowsWithClass(tree, 'dwsf-row'))
const sortedSpaces = spaces.slice().sort((a, b) => (a === '未归类' ? '' : a).localeCompare(b === '未归类' ? '' : b, 'zh-Hans-CN'))
assert.deepStrictEqual(spaces, sortedSpaces, 'rows follow the workspace order')
headByClass('dwsf-thTime').props.onClick()
tree = renderInto(panelEntry[2])

/* ---------------------------- workspace filter -------------------------- */
const select = findAll(tree, (n) => n.tag === 'select')[0]
assert.ok(select, 'the workspace filter needs a select')
const options = select.children.map((child) => textOf(child).trim())
assert.deepStrictEqual(options, ['所有工作区', 'Alpha', 'beta', '未归类'])
/* Clicking a workspace cell filters to it; clicking it again clears. */
const beforeCell = rowsWithClass(tree, 'dwsf-row').length
const alphaCell = findAll(tree, (n) => n.props.className === 'dwsf-workspace' && textOf(n).trim() === 'Alpha')[0]
assert.ok(alphaCell, 'each workspace cell is clickable')
alphaCell.props.onClick({ stopPropagation() {} })
tree = renderInto(panelEntry[2])
const alphaRows = rowsWithClass(tree, 'dwsf-row')
assert.ok(alphaRows.length > 0 && alphaRows.length < beforeCell, 'the cell narrows the list')
assert.ok(workspaceOrder(alphaRows).every((name) => name === 'Alpha'), 'only that workspace remains')
const alphaCellAgain = findAll(tree, (n) => n.props.className === 'dwsf-workspace' && textOf(n).trim() === 'Alpha')[0]
assert.strictEqual(alphaCellAgain.props['data-active'], 'true', 'the active workspace is marked')
alphaCellAgain.props.onClick({ stopPropagation() {} })
tree = renderInto(panelEntry[2])
assert.strictEqual(rowsWithClass(tree, 'dwsf-row').length, beforeCell, 'clicking again clears the filter')
/* A session outside every workspace is filtered by the same sentinel the
 * dropdown carries, so the select must show it while the filter is on. */
const ungroupedCell = findAll(tree, (n) => n.props.className === 'dwsf-workspace' && textOf(n).trim() === '未归类')[0]
assert.ok(ungroupedCell, 'a session without a workspace still offers a cell')
ungroupedCell.props.onClick({ stopPropagation() {} })
tree = renderInto(panelEntry[2])
const ungroupedRows = rowsWithClass(tree, 'dwsf-row')
assert.ok(ungroupedRows.length > 0 && ungroupedRows.length < beforeCell, 'the ungrouped cell narrows the list')
assert.ok(workspaceOrder(ungroupedRows).every((name) => name === '未归类'), 'only sessions without a workspace remain')
assert.strictEqual(findAll(tree, (n) => n.tag === 'select')[0].props.value, '__ungrouped__',
  'the dropdown follows the cell filter')
findAll(tree, (n) => n.props.className === 'dwsf-workspace' && textOf(n).trim() === '未归类')[0].props.onClick({ stopPropagation() {} })
tree = renderInto(panelEntry[2])
assert.strictEqual(rowsWithClass(tree, 'dwsf-row').length, beforeCell, 'clicking that cell again restores every row')
select.props.onChange({ target: { value: 'w2' } })
tree = renderInto(panelEntry[2])
assert.strictEqual(rowsWithClass(tree, 'dwsf-row').length, 1, 'only the picked workspace remains')
assert.ok(textOf(tree).includes('Ancient session'))
buttonByText(tree, '清除筛选').props.onClick()
tree = renderInto(panelEntry[2])
assert.strictEqual(rowsWithClass(tree, 'dwsf-row').length, 5, 'reset clears the workspace filter')

/* the grouping toggle restores the old workspace sections */
const groupToggle = buttonsWithClass(tree, 'dwsf-selectBtn').find((n) => textOf(n).trim() === '分组')
assert.ok(groupToggle, 'the grouping toggle lives in the filter bar')
groupToggle.props.onClick()
tree = renderInto(panelEntry[2])
assert.strictEqual(findAll(tree, (n) => n.props.className === 'dwsf-group').length, 3, 'grouped view again')
buttonsWithClass(tree, 'dwsf-selectBtn').find((n) => textOf(n).trim() === '分组').props.onClick()
tree = renderInto(panelEntry[2])

rowsWithClass(tree, 'dwsf-row')[0].props.onClick()
assert.strictEqual(registered.opened.length, 1, 'row click opens a session')
assert.strictEqual(typeof registered.opened[0], 'string')

/* -------------------------- no left-nav switch --------------------------- */
hookStore.clear()
const settingsTree = renderSettings()
assert.strictEqual(findAll(settingsTree, (n) => n.props.role === 'switch').length, 0,
  'settings page no longer offers a left-nav switch')
assert.strictEqual(textOf(settingsTree).includes('在左侧导航显示'), false,
  'the left-nav wording is gone from the settings page')
assert.strictEqual(registered.entries.some(([slot]) => slot === 'sidebar.panellist'), false,
  'there is no left-nav entry to show, even with the old preference in storage')
assert.strictEqual(source.includes('sidebar.panellist'), false,
  'the sidebar nav registration is gone from the source')
assert.strictEqual(registered.dicts.get('zh')['settings.nav'], undefined,
  'the left-nav switch labels are gone from the dictionary')
/* The settings moved out of the settings left nav onto the plugin's own
 * page in the plugin manager; other subjects must get nothing. */
const detailInject = detailEntry[1].inject()
assert.strictEqual(typeof detailInject.t, 'function')
assert.strictEqual(typeof detailInject.onOpenPanel, 'function')
hookStore.clear()
assert.strictEqual(renderInto(detailEntry[2], { subject: { kind: 'bundle', pkg: { name: 'another-plugin', rows: [] } } }), null,
  'another plugin page gets no section')
assert.strictEqual(renderInto(detailEntry[2], { subject: { kind: 'item', id: 'some-official-plugin' } }), null,
  'an official plugin page gets no section')
const rowSettings = renderSettings({
  subject: { kind: 'row', pkg: ownPkg, row: { rowId: 'session-filter', moduleName: 'dsh-workspace-session-filter', enabled: true } },
})
assert.strictEqual(findAll(rowSettings, (n) => n.props.className === 'dwsf-settingRow').length, 3,
  'a row page of the plugin shows the same three setting rows')
assert.strictEqual(findAll(rowSettings, (n) => n.props.className === 'dwsf-detailSection').length, 1,
  'the section draws its own chrome on the plugin detail page')
hookStore.clear()
let panelOpens = 0
const sectionTree = renderSettings({ onOpenPanel: () => { panelOpens += 1 } })
assert.strictEqual(findAll(sectionTree, (n) => n.props.className === 'dwsf-settingRow').length, 3, 'settings page shows the digest folder, the recent window and the open-panel rows')
const openBtn = findAll(sectionTree, (n) => n.tag === 'button' && n.props.className === 'dwsf-btn')
  .find((n) => textOf(n).trim() === '打开面板')
assert.ok(openBtn, 'settings page needs the open-panel button')
openBtn.props.onClick()
assert.strictEqual(panelOpens, 1, 'the button asks for the panel')
/* ------------------------------ footer bar ------------------------------ */
const footEntry = registered.entries.find(([slot]) => slot === 'sidebar.footer.action')
assert.ok(footEntry, 'sidebar.footer.action registration missing')
assert.strictEqual(footEntry[1].id, 'session-filter')
assert.strictEqual(footEntry[1].order, 10)
assert.strictEqual(typeof footEntry[1].label, 'function')
const footInject = footEntry[1].inject()
assert.strictEqual(typeof footInject.onOpenSettings, 'function')
footInject.onOpenSettings()
assert.deepStrictEqual(registered.navigated, ['dsh-workspace-session-filter'],
  'the settings link opens this plugin in the plugin manager')

const renderFoot = (wide) => renderElement(
  createElement(footEntry[2], Object.assign({}, props, { wide })), 'foot')
let foot = renderFoot(true)
let footChips = buttonsWithClass(foot, 'dwsf-footChip')
assert.deepStrictEqual(footChips.map((n) => textOf(n).trim()), ['运行中3', '待确认1', '未读2', recentChip], 'footer keeps four chips: running + awaiting + unread + recent')
assert.match(footChips[3].props.title, /24 小时/, 'the 近期 chip explains its window on hover')
assert.ok(footChips[0].props.title.includes('正在运行'), 'the running chip carries a hover hint')
const statusButtons = findAll(foot, (n) => n.tag === 'button' && n.props.className === 'dwsf-statusButton')
assert.strictEqual(statusButtons.length, 1, 'footer carries the service status dot')
assert.strictEqual(statusButtons[0].props['data-state'], 'unknown', 'no relay in the sandbox means the grey state')
assert.ok(String(statusButtons[0].props['aria-label']).includes('DeepSeek 服务状态'))
assert.ok(String(statusButtons[0].props['aria-label']).includes('状态未知')),
  'the grey dot announces the unknown state instead of looking healthy'
assert.ok(source.includes('const STATUS_TIMEOUT_MS = 6_000'), 'the client waits long enough for a cold relay')
assert.ok(source.includes('STATUS_RETRY_MS'), 'a failed probe retries soon instead of after a full minute')
assert.ok(source.includes('status.reasonRelay'), 'the grey card names why it is grey')
assert.ok(hostSource.includes('pendingStatus'), 'the relay answers a cold start instead of blocking on the feed')
assert.ok(hostSource.includes('const CACHE_MS = 200_000'), 'a reading stays current for 200s (the upstream cache is 60s)')
assert.ok(hostSource.includes('const POLL_MS = 60_000'), 'the relay warms itself once a minute')
assert.ok(hostSource.includes('const MAX_FAILS = 3'), 'the dot only admits ignorance after three failed rounds')
assert.ok(source.includes("'status.lastOk'"), 'the card shows when the reading was last refreshed')
assert.ok(source.includes('refreshNow'), 'the card offers a manual refresh')
assert.ok(source.includes('dwsf-statusRefresh'), 'the manual refresh has its own control')
assert.strictEqual(findAll(foot, (n) => n.props.className === 'dwsf-pop').length, 0, 'popover closed by default')

footChips[0].props.onClick()
foot = renderFoot(true)
assert.strictEqual(findAll(foot, (n) => n.props.className === 'dwsf-pop').length, 1, 'popover opens')
assert.strictEqual(buttonsWithClass(foot, 'dwsf-footChip')[0].props['data-active'], 'true')
assert.strictEqual(findAll(foot, (n) => n.tag === 'button' && n.props.role === 'switch').length, 0, 'popover no longer carries a nav switch')
const footRow = findAll(foot, (n) => n.props.className === 'dwsf-popFoot')[0]
assert.ok(footRow, 'popover renders its footer link row')
assert.strictEqual(footRow.children.length, 2, 'the footer has the settings link and the panel link, no wrapper')
assert.deepStrictEqual(Array.from(footRow.children, (node) => textOf(node).trim()), ['设置', '打开会话筛选'])
assert.strictEqual(footRow.children[0].props.className, 'dwsf-link', 'the settings link is a footer direct child')
assert.ok(registered.styles[0].includes('.dwsf-popFoot{flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;'),
  'the footer spreads its links to both ends')
const popLinks = findAll(foot, (n) => n.tag === 'button' && n.props.className === 'dwsf-link')
assert.strictEqual(popLinks.length, 2, 'the popover footer links to the settings page and the full panel')
popLinks[0].props.onClick()
assert.strictEqual(settingsOpened.length, 1, 'the settings link asks for the plugin page')
foot = renderFoot(true)
assert.strictEqual(findAll(foot, (n) => n.props.className === 'dwsf-pop').length, 0, 'the popover closes before opening settings')
buttonsWithClass(foot, 'dwsf-footChip')[0].props.onClick()
foot = renderFoot(true)
const popShortcut = findAll(foot, (n) => n.tag === 'button' && n.props.className === 'dwsf-link')[1]
assert.ok(popShortcut, 'the popover footer links to the full panel')
popShortcut.props.onClick()
assert.strictEqual(panelsOpened.length, 1, 'the popover shortcut asks for the panel')
foot = renderFoot(true)
assert.strictEqual(findAll(foot, (n) => n.props.className === 'dwsf-pop').length, 0, 'the popover closes before switching panels')
buttonsWithClass(foot, 'dwsf-footChip')[0].props.onClick()
foot = renderFoot(true)
const before = registered.opened.length
let footRows = rowsWithClass(foot, 'dwsf-row')
assert.strictEqual(footRows.length, 3, 'running filter applied inside the footer list')
assert.ok(footRows.some((node) => textOf(node).includes('Alpha API')))
assert.ok(textOf(foot).includes('会话筛选'))
assert.strictEqual(findAll(foot, (n) => n.props.className === 'dwsf-popCount').length, 1, 'the popover carries a count line')
const footGroups = findAll(foot, (n) => n.props.className === 'dwsf-groupTitle')
assert.deepStrictEqual(footGroups.map(textOf), ['Alpha'], 'the popover heads each workspace group')
assert.ok(footRows.every((node) => node.props['data-stacked'] === 'true'), 'popover rows stack instead of squeezing onto one line')
assert.strictEqual(findAll(foot, (n) => n.props.className === 'dwsf-rowLine').length, 3, 'each popover row keeps the dot and title on its first line')
const footLines = findAll(foot, (n) => n.props.className === 'dwsf-rowLine')
assert.strictEqual(footLines.length, 3, 'each popover row keeps one title line')
assert.ok(footLines.every((node) => /分钟|小时|天|刚刚/.test(textOf(node))), 'the time sits on the title line')
const footSubs = findAll(foot, (n) => n.props.className === 'dwsf-rowSub')
assert.strictEqual(footSubs.length, 3, 'tags and state still take the second line')
assert.ok(footSubs.every((node) => textOf(node).includes('进行中')), 'the second line carries the run state')
assert.ok(footSubs.some((node) => textOf(node).includes('已归档')), 'archived rows keep their tag on the second line')
assert.strictEqual(findAll(foot, (n) => n.props.className === 'dwsf-meta').length, 0, 'the stacked row does not also render the single-line meta')
footRows[0].props.onClick()
assert.strictEqual(registered.opened.length, before + 1, 'footer row opens the session')
foot = renderFoot(true)
assert.strictEqual(findAll(foot, (n) => n.props.className === 'dwsf-pop').length, 0, 'popover closes after opening')

buttonsWithClass(foot, 'dwsf-footChip')[1].props.onClick()
foot = renderFoot(true)
footRows = rowsWithClass(foot, 'dwsf-row')
assert.strictEqual(footRows.length, 1)
assert.ok(textOf(footRows[0]).includes('Beta docs'), 'awaiting filter inside the footer list')
assert.strictEqual(findAll(foot, (n) => n.props.className === 'dwsf-pop').length, 1)

buttonsWithClass(foot, 'dwsf-footChip')[1].props.onClick()
foot = renderFoot(true)
assert.strictEqual(findAll(foot, (n) => n.props.className === 'dwsf-pop').length, 0, 'clicking the active chip closes')

buttonsWithClass(foot, 'dwsf-footChip')[2].props.onClick()
foot = renderFoot(true)
footRows = rowsWithClass(foot, 'dwsf-row')
assert.strictEqual(footRows.length, 2, 'unread filter covers completion flags and newer activity')
const unreadTitles = footRows.map((node) => textOf(node))
assert.ok(unreadTitles.some((text) => text.includes('Stray session')), 'completion-unread session listed')
assert.ok(unreadTitles.some((text) => text.includes('Ancient session')), 'activity-unread session listed')
assert.ok(unreadTitles.every((text) => text.includes('未读')), 'unread rows carry the unread label')
const popCount = findAll(foot, (n) => n.props.className === 'dwsf-popCount')[0]
assert.match(textOf(popCount), /· 2 个工作区$/, 'the popover counts the workspaces behind its rows, not the flattened group')

// 收藏 moved into the row's 更多 menu: no star column, words instead of icons
buttonByText(tree, '全部').props.onClick()
tree = renderInto(panelEntry[2])
assert.strictEqual(findAll(tree, (n) => n.props.className === 'dwsf-fav').length, 0, 'the star column is gone')
const rowActs = findAll(rowsWithClass(tree, 'dwsf-row')[0], (n) => n.props.className === 'dwsf-act' || n.props.className === 'dwsf-act dwsf-more')
assert.deepStrictEqual(rowActs.slice(0, 2).map((n) => textOf(n).trim()), ['归档', '删除'], 'only archive and delete stay flat')
assert.ok(textOf(rowActs[2]).trim().startsWith('更多'), 'the overflow menu sits last')
assert.ok(!textOf(rowsWithClass(tree, 'dwsf-row')[0]).includes('生成总结文档'), 'the digest is not laid out flat')
const more = rowActs[2]
more.props.onClick({ stopPropagation() {}, currentTarget: { getBoundingClientRect: () => ({ bottom: 100, right: 900 }) } })
tree = renderInto(panelEntry[2])
const menuItems = findAll(tree, (n) => n.props.className === 'dwsf-rowMenuItem')
assert.deepStrictEqual(menuItems.map((n) => textOf(n).trim()), ['生成总结文档', '收藏会话'], 'the menu holds the rest, as words')
menuItems[1].props.onClick({ stopPropagation() {} })
tree = renderInto(panelEntry[2])
assert.ok(buttonByText(tree, '收藏1'), 'starring from the menu bumps the 收藏 count')
buttonByText(tree, '收藏').props.onClick()
tree = renderInto(panelEntry[2])
assert.strictEqual(rowsWithClass(tree, 'dwsf-row').length, 1, '收藏 filters down to the starred row')
assert.strictEqual(rowsWithClass(tree, 'dwsf-row')[0].props.onClick.length >= 0, true)
buttonByText(tree, '收藏').props.onClick()
assert.strictEqual(findAll(foot, (n) => n.props.className === 'dwsf-pop').length, 1)
buttonsWithClass(foot, 'dwsf-footChip')[2].props.onClick()
foot = renderFoot(true)
assert.strictEqual(findAll(foot, (n) => n.props.className === 'dwsf-pop').length, 0, 'clicking the unread chip closes')

buttonsWithClass(foot, 'dwsf-footChip')[3].props.onClick()
foot = renderFoot(true)
footRows = rowsWithClass(foot, 'dwsf-row')
assert.strictEqual(footRows.length, recentCount, 'recent filter keeps only sessions updated within the last 24 hours')
buttonsWithClass(foot, 'dwsf-footChip')[3].props.onClick()
foot = renderFoot(true)
assert.strictEqual(findAll(foot, (n) => n.props.className === 'dwsf-pop').length, 0, 'clicking the recent chip closes')
buttonsWithClass(foot, 'dwsf-footChip')[2].props.onClick()
foot = renderFoot(true)
buttonsWithClass(foot, 'dwsf-footChip')[2].props.onClick()
foot = renderFoot(true)

let rail = renderFoot(false)
assert.strictEqual(buttonsWithClass(rail, 'dwsf-footRailButton').length, 1, 'collapsed rail shows one icon button')
assert.strictEqual(buttonsWithClass(rail, 'dwsf-footChip').length, 0, 'rail hides the text chips')
buttonsWithClass(rail, 'dwsf-footRailButton')[0].props.onClick()
rail = renderFoot(false)
assert.deepStrictEqual(buttonsWithClass(rail, 'dwsf-footChip').map((n) => textOf(n).trim()), ['运行中3', '待确认1', '未读2', recentChip])
assert.strictEqual(rowsWithClass(rail, 'dwsf-row').length, 2, 'rail popover keeps the active unread filter')
assert.ok(rowsWithClass(rail, 'dwsf-row').every((node) => textOf(node).includes('未读')))


/* Nothing is awaiting approval once the status map is empty: the footer list has
 * to say so instead of showing a bare frame. */
statusMap.clear()
hookStore.clear()
const emptyFoot = renderFoot(true)
buttonsWithClass(emptyFoot, 'dwsf-footChip')[1].props.onClick()
const emptyList = renderFoot(true)
assert.ok(textOf(emptyList).includes('没有符合条件的会话'))
assert.strictEqual(rowsWithClass(emptyList, 'dwsf-row').length, 0)

statusMap.clear()
hookStore.clear()
tree = renderInto(panelEntry[2])
const findButton = (root, label) => findAll(root, (n) => typeof n.props.className === 'string'
  && (n.props.className.startsWith('dwsf-btn') || n.props.className.startsWith('dwsf-selectBtn'))
  && typeof n.props.onClick === 'function' && textOf(n).trim() === label)[0]
const manageOpen = findButton(tree, '选择并删除')
assert.ok(manageOpen, 'manage button present')
manageOpen.props.onClick()
tree = renderInto(panelEntry[2])
const manageBar = findAll(tree, (n) => n.props.className === 'dwsf-manageBar')
assert.strictEqual(manageBar.length, 1, 'manage bar rendered')
const searchInput = findAll(tree, (n) => n.props.className === 'dwsf-search')[0]
assert.strictEqual(searchInput.props.placeholder, '搜索标题或路径', 'search placeholder localized')
assert.ok(textOf(tree).includes('已选 0 个'), 'picked counter starts at zero')
const exportBtn = findButton(tree, '导出 Markdown')
assert.ok(exportBtn && exportBtn.props.disabled === true, 'export disabled while nothing is picked')

const openedBefore = registered.opened.length
let manageRows = rowsWithClass(tree, 'dwsf-row')
assert.ok(manageRows.length > 0, 'rows rendered in manage mode')
const firstPickable = manageRows.filter((node) => node.props['data-locked'] !== 'true')[0]
assert.ok(firstPickable, 'at least one session is pickable')
firstPickable.props.onClick()
tree = renderInto(panelEntry[2])
manageRows = rowsWithClass(tree, 'dwsf-row')
const lockedRows = manageRows.filter((node) => node.props['data-locked'] === 'true')
assert.strictEqual(lockedRows.length, 1, 'the open session is locked in manage mode')
lockedRows[0].props.onClick()
tree = renderInto(panelEntry[2])
assert.ok(textOf(tree).includes('已选 1 个'), 'locked row cannot be picked')
const pickedRow = rowsWithClass(tree, 'dwsf-row').filter((node) => node.props['aria-pressed'] === 'true')[0]
assert.ok(pickedRow, 'row toggles instead of opening')
assert.strictEqual(registered.opened.length, openedBefore, 'clicking a row in manage mode does not open the session')
assert.ok(textOf(tree).includes('已选 1 个'), 'picked counter increments')
assert.strictEqual(findButton(tree, '导出 Markdown').props.disabled, false, 'export enabled after picking')
assert.strictEqual(findAll(tree, (n) => n.props.className === 'dwsf-check' && n.props['data-on'] === 'true').length, 1, 'checkbox shows a check mark')

findButton(tree, '全选').props.onClick()
tree = renderInto(panelEntry[2])
assert.strictEqual(rowsWithClass(tree, 'dwsf-row').filter((node) => node.props['data-locked'] !== 'true').every((node) => node.props['aria-pressed'] === 'true'), true, 'select all picks every visible row')
assert.strictEqual(rowsWithClass(tree, 'dwsf-row').filter((node) => node.props['data-locked'] === 'true').every((node) => node.props['aria-pressed'] === 'false'), true, 'select all leaves the open session alone')
findButton(tree, '清空').props.onClick()
tree = renderInto(panelEntry[2])
assert.ok(textOf(tree).includes('已选 0 个'), 'clear resets the selection')

const pickable = rowsWithClass(tree, 'dwsf-row').filter((node) => node.props['data-locked'] !== 'true')[0]
pickable.props.onClick()
tree = renderInto(panelEntry[2])
assert.ok(textOf(tree).includes('已选 1 个'), 'one row picked again')

findButton(tree, '摘要文件').props.onClick()
tree = renderInto(panelEntry[2])
const side = findAll(tree, (n) => n.props.className === 'dwsf-side')
assert.strictEqual(side.length, 1, 'the digest list docks as a right-hand column')
const page = findAll(tree, (n) => n.props.className === 'dwsf-page')[0]
assert.ok(page, 'the page root renders')
assert.strictEqual(page.children.length, 3, 'the page holds the scroll column, the divider and the side column')
assert.strictEqual(page.children[0].props.className, 'dwsf-scroll', 'the list keeps the scroll column')
assert.strictEqual(page.children[1].props.className, 'dwsf-resizer', 'the divider sits between the columns')
assert.strictEqual(page.children[1].props.role, 'separator', 'the divider is announced as a separator')
assert.strictEqual(page.children[2].props.className, 'dwsf-side', 'the digest column is a sibling of the scroll column')

const fullButton = findAll(tree, (n) => n.tag === 'button' && n.props['aria-label'] === '全屏')[0]
assert.ok(fullButton, 'the column offers a full-screen toggle')
fullButton.props.onClick()
tree = renderInto(panelEntry[2])
const fullPage = findAll(tree, (n) => n.props.className === 'dwsf-page')[0]
assert.strictEqual(fullPage.props['data-full'], 'true', 'full screen marks the page')
assert.strictEqual(fullPage.children.length, 2, 'full screen drops the divider')
assert.strictEqual(fullPage.children[1].props.className, 'dwsf-side', 'the column takes the whole page')
const restoreButton = findAll(tree, (n) => n.tag === 'button' && n.props['aria-label'] === '退出全屏')[0]
assert.ok(restoreButton, 'full screen can be restored')
restoreButton.props.onClick()
tree = renderInto(panelEntry[2])
assert.strictEqual(findAll(tree, (n) => n.props.className === 'dwsf-page')[0].props['data-full'], 'false', 'restoring brings the split back')
assert.ok(textOf(side[0]).includes('导出的摘要文件'), 'the column is titled')
assert.ok(textOf(side[0]).includes('读取中'), 'the column starts in its loading state')
assert.ok(textOf(side[0]).includes('返回列表') === false, 'the list mode has no back link')
const closeSide = findAll(tree, (n) => n.tag === 'button' && n.props['aria-label'] === '关闭摘要栏')[0]
assert.ok(closeSide, 'the column carries a close button')
closeSide.props.onClick()
tree = renderInto(panelEntry[2])
assert.strictEqual(findAll(tree, (n) => n.props.className === 'dwsf-side').length, 0, 'closing the column hides it')

findButton(tree, '移入回收站').props.onClick()
tree = renderInto(panelEntry[2])
const modal = findAll(tree, (n) => n.props.className === 'dwsf-modal')
assert.strictEqual(modal.length, 1, 'trash asks for confirmation first')
assert.ok(textOf(modal[0]).includes('移入回收站？'), 'confirmation dialog titled')
const ask = findAll(modal[0], (n) => n.props.className === 'dwsf-confirmAsk')
assert.strictEqual(ask.length, 1, 'the dialog carries an acknowledgement checkbox')
const confirmBtn = () => findButton(tree, '确认移入')
assert.strictEqual(confirmBtn().props.disabled, true, 'confirm stays disabled until acknowledged')
const box = findAll(tree, (n) => n.tag === 'input' && n.props && n.props.type === 'checkbox')[0]
box.props.onChange({ target: { checked: true } })
tree = renderInto(panelEntry[2])
assert.strictEqual(findButton(tree, '确认移入').props.disabled, false, 'acknowledging arms the confirm button')

findButton(tree, '取消').props.onClick()
tree = renderInto(panelEntry[2])
assert.strictEqual(findAll(tree, (n) => n.props.className === 'dwsf-modal').length, 0, 'cancel closes the dialog')

/* Permanent delete is archived-only, so its dialog is checked from 已归档:
 * the guard itself is asserted further down, in the bulk block. */
findButton(tree, '完成').props.onClick()
tree = renderInto(panelEntry[2])
buttonByText(tree, '已归档').props.onClick()
tree = renderInto(panelEntry[2])
findButton(tree, '选择并删除').props.onClick()
tree = renderInto(panelEntry[2])
findButton(tree, '全选').props.onClick()
tree = renderInto(panelEntry[2])
findButton(tree, '永久删除').props.onClick()
tree = renderInto(panelEntry[2])
const purgeModal = findAll(tree, (n) => n.props.className === 'dwsf-modal')
assert.strictEqual(purgeModal.length, 1, 'permanent delete asks for confirmation too')
assert.ok(textOf(purgeModal[0]).includes('永久删除这些会话？'), 'the purge dialog says what it does')
assert.ok(textOf(purgeModal[0]).includes('无法恢复'), 'the purge dialog spells out the risk')
const purgeConfirm = () => findButton(
  findAll(tree, (n) => n.props.className === 'dwsf-modal')[0], '永久删除')
assert.strictEqual(purgeConfirm().props.disabled, true, 'purge stays disabled until acknowledged')
const purgeBox = findAll(tree, (n) => n.tag === 'input' && n.props && n.props.type === 'checkbox')[0]
purgeBox.props.onChange({ target: { checked: true } })
tree = renderInto(panelEntry[2])
assert.strictEqual(findAll(tree, (n) => n.props.className === 'dwsf-modal').length, 1, 'the dialog is still open')
assert.strictEqual(purgeConfirm().props.disabled, false, 'acknowledging arms the purge button')
assert.strictEqual(findButton(tree, '取消').props.disabled, undefined, 'cancel is always available')
findButton(tree, '取消').props.onClick()
tree = renderInto(panelEntry[2])
assert.strictEqual(findAll(tree, (n) => n.props.className === 'dwsf-modal').length, 0, 'cancelling the purge closes it')

findButton(tree, '完成').props.onClick()
tree = renderInto(panelEntry[2])
assert.strictEqual(findAll(tree, (n) => n.props.className === 'dwsf-manageBar').length, 0, 'leaving manage mode hides the bar')
/* Back to 全部, so the row-action block starts from the default view. */
buttonByText(tree, '已归档').props.onClick()
tree = renderInto(panelEntry[2])

/* --------------------- row actions / archived ---------------------------- */
hookStore.clear()
tree = renderInto(panelEntry[2])
let actRows = rowsWithClass(tree, 'dwsf-row')
assert.strictEqual(actRows.length, 5)
const actsOf = (row) => findAll(row, (n) => n.props.className === 'dwsf-act')
assert.deepStrictEqual(actsOf(actRows[0]).map((n) => n.props['aria-label']),
  ['归档', '删除 — 当前会话不能删除；先切到别的会话再试'],
  'the session this window has open offers archive only')
assert.strictEqual(actsOf(actRows[0])[1].props.disabled, true, 'its delete button is disabled, not just refused')
assert.deepStrictEqual(actsOf(actRows[2]).map((n) => n.props['aria-label']), ['归档', '删除'],
  'a live row keeps only archive and delete flat, without entering manage mode')
let propagated = false
const beforeAct = registered.opened.length
actsOf(actRows[0])[0].props.onClick({ stopPropagation() { propagated = true } })
assert.strictEqual(propagated, true, 'a row action swallows the click so the session does not open')
assert.strictEqual(registered.opened.length, beforeAct, 'acting on a row never opens it')
tree = renderInto(panelEntry[2])

/* 已归档 is a filter of its own: it lists archived sessions and nothing else. */
const archivedTab = () => findAll(tree, (n) => n.props.className === 'dwsf-filter'
  && typeof textOf(n).trim() === 'string' && textOf(n).trim().startsWith('已归档'))[0]
assert.ok(archivedTab(), 'the archived filter sits among the filter chips')
archivedTab().props.onClick()
tree = renderInto(panelEntry[2])
const archivedRows = rowsWithClass(tree, 'dwsf-row')
assert.strictEqual(archivedRows.length, 2, 'the archived filter lists archived sessions only')
const archivedRow = archivedRows.find((node) => textOf(node).includes('Archived one'))
assert.ok(textOf(archivedRow).includes('Archived one'))
assert.ok(textOf(archivedRow).includes('已归档'), 'the archived row says so')
assert.deepStrictEqual(findAll(archivedRow, (n) => n.props.className === 'dwsf-act').map((n) => n.props['aria-label']),
  ['恢复', '删除 — 会话正在运行，不能删除；先结束它再试'],
  'an archived session can only be restored or deleted, and a running one explains the refusal')
assert.strictEqual(archivedTab().props['aria-pressed'], 'true', 'the filter states its position')
assert.ok(buttonsWithClass(tree, 'dwsf-filter').some((n) => textOf(n).trim() === '全部5'),
  '全部 keeps counting the sessions still in use, not the archived ones')

/* The catalog stamp is `max(createdAt, lastPromptAt)`, so a session working
 * through a long turn keeps an old stamp. It is still recent. */
const longTurn = summary('s11', 'Long turn', { running: true, updatedAt: now - 40 * 86400000 })
byId.s11 = longTurn
listState.ids.push('s11')
workspaceState.items[0].sessionIds.push('s11')
hookStore.clear()
tree = renderInto(panelEntry[2])

let footRecent = renderFoot(true)
buttonsWithClass(footRecent, 'dwsf-footChip')[3].props.onClick()
footRecent = renderFoot(true)
assert.ok(textOf(footRecent).includes('近一天' + (recentCount + 1)),
  'a running session counts as recent even with an old stamp')
assert.ok(textOf(footRecent).includes('Long turn'), 'and the footer list shows it')
byId.s11 = undefined
delete byId.s11
listState.ids = listState.ids.filter((id) => id !== 's11')
workspaceState.items[0].sessionIds = workspaceState.items[0].sessionIds.filter((id) => id !== 's11')

/* The digest folder is a setting, so it survives a reload like the recent window. */
hookStore.clear()
let dirTree = renderSettings()
const dirInput = findAll(dirTree, (n) => n.props.className === 'dwsf-input')[0]
assert.ok(dirInput, 'settings offers a digest folder field')
assert.strictEqual(dirInput.props.value, '', 'it starts empty, meaning the default folder')
dirInput.props.onChange({ target: { value: '~/Documents/dsh-digests' } })
dirTree = renderSettings()
const saveDir = findAll(dirTree, (n) => n.props.className === 'dwsf-btn')
  .find((n) => textOf(n).trim() === '保存')
assert.ok(saveDir, 'the folder field can be saved')
saveDir.props.onClick()
assert.strictEqual(seenStore.get('dsh-workspace-session-filter:digestdir.v1'), '~/Documents/dsh-digests',
  'saving writes the folder to the browser store')
dirTree = renderSettings()
assert.ok(textOf(dirTree).includes('已保存'), 'the page confirms the save in place')
hookStore.clear()
dirTree = renderSettings()
assert.strictEqual(findAll(dirTree, (n) => n.props.className === 'dwsf-input')[0].props.value,
  '~/Documents/dsh-digests', 'the saved folder comes back on the next render')

/* 「近期」五个固定范围：chip 的标题与提示跟着选区走，不再手输小时数。 */
hookStore.clear()
const recentSelect = findAll(dirTree, (n) => n.tag === 'select')[0]
assert.ok(recentSelect, 'settings offers a recent range select')
assert.strictEqual(recentSelect.props.value, 'day', 'the default range is 近一天')
assert.deepStrictEqual(Array.from(recentSelect.props.children, (n) => n.props.value),
  ['today', 'day', '3days', 'week', 'month'], 'the select offers the five ranges in order')
assert.deepStrictEqual(Array.from(recentSelect.children, textOf),
  ['当天', '近一天', '近三天', '近一周', '近一个月'], 'the options carry the requested words')
assert.ok(textOf(dirTree).includes('近期范围'), 'the range row is labelled')
assert.ok(!findAll(dirTree, (n) => n.tag === 'input' && n.props.type === 'number').length,
  'the manual hour field is gone')

/* Two extra sessions separate 近三天 and 近一周 from the other windows. */
byId.s12 = summary('s12', 'Two days old', { updatedAt: now - 2 * DAY_MS })
byId.s13 = summary('s13', 'Five days old', { updatedAt: now - 5 * DAY_MS })
listState.ids.push('s12', 's13')
workspaceState.items[0].sessionIds.push('s12', 's13')
const windowIds = ['s1', 's2', 's3', 's6', 's7', 's12', 's13']
const within = (ms) => windowIds.filter((id) => now - byId[id].updatedAt <= ms).length
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString()
const rangeCounts = {
  today: windowIds.filter((id) => sameDay(byId[id].updatedAt, now)).length,
  day: recentCount,
  '3days': within(3 * DAY_MS),
  week: within(7 * DAY_MS),
  month: within(30 * DAY_MS),
}
const rangeLabels = { today: '当天', day: '近一天', '3days': '近三天', week: '近一周', month: '近一个月' }
const rangeHints = { today: '今天', day: '24 小时', '3days': '3 天', week: '7 天', month: '30 天' }
for (const key of ['today', 'day', '3days', 'week', 'month']) {
  recentSelect.props.onChange({ target: { value: key } })
  hookStore.clear()
  dirTree = renderSettings()
  assert.strictEqual(seenStore.get('dsh-workspace-session-filter:recent.v1'), JSON.stringify({ key }),
    `choosing ${key} writes the key`)
  const chosenTree = renderFoot(true)
  assert.ok(textOf(chosenTree).includes(rangeLabels[key] + rangeCounts[key]),
    `choosing ${key} renames the recent chip and counts that window`)
  assert.ok(buttonsWithClass(chosenTree, 'dwsf-footChip')[3].props.title.includes(rangeHints[key]),
    `the ${key} chip hint names its window`)
}

/* A v1 rolling/hours choice still loads: it maps onto the nearest fixed window. */
seenStore.set('dsh-workspace-session-filter:recent.v1', JSON.stringify({ mode: 'rolling', hours: 1 }))
hookStore.clear()
const legacyTree = renderFoot(true)
assert.ok(textOf(legacyTree).includes(recentChip), 'a stored v1 rolling window maps to 近一天')
assert.ok(buttonsWithClass(legacyTree, 'dwsf-footChip')[3].props.title.includes('24 小时'),
  'and the mapped window keeps the 24-hour semantics')

seenStore.delete('dsh-workspace-session-filter:recent.v1')
hookStore.clear()
const resetTree = renderFoot(true)
assert.ok(textOf(resetTree).includes(recentChip), 'no stored rule falls back to 近一天')

delete byId.s12
delete byId.s13
listState.ids = listState.ids.filter((id) => id !== 's12' && id !== 's13')
workspaceState.items[0].sessionIds = workspaceState.items[0].sessionIds.filter((id) => id !== 's12' && id !== 's13')

/* Row delete asks first, and refuses outright while the session is running. */
const requestLog = []
const requestPayloads = []
sandbox.fetch = async (url, options) => {
  const address = String(url)
  requestLog.push(address)
  if (options && options.body) requestPayloads.push({ address, body: String(options.body) })
  const body = address.indexOf('/sessions') !== -1
    ? { ok: true, ids: Object.keys(byId).filter((id) => byId[id]) }
    : { ok: true, purged: [(JSON.parse((options && options.body) || '{}').ids || [])[0]].filter(Boolean) }
  return { ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) }
}

;(async () => {
  hookStore.clear()
  tree = renderInto(panelEntry[2])
  const liveRows = () => rowsWithClass(tree, 'dwsf-row')
  const actsIn = (node) => findAll(node, (n) => n.props.className === 'dwsf-act')
  const rowByTitle = (title) => liveRows().find((n) => textOf(n).includes(title))
  const dialogNow = () => findAll(tree, (n) => n.props.role === 'dialog')[0]
  const deleteButton = (node) => actsIn(node).find((n) => String(n.props['aria-label']).startsWith('删除'))
  const dialogButton = (cls) => findAll(dialogNow(), (n) => n.props.className === cls)[0]

  /* A running session has no delete at all, and the wrapper says why. */
  const runningRow = rowByTitle('Alpha API')
  const runningDelete = deleteButton(runningRow)
  assert.strictEqual(runningDelete.props.disabled, true, 'a running session cannot be deleted')
  assert.ok(textOf(runningRow).includes('删除'), 'the action stays visible so the reason can be read')
  assert.match(findAll(runningRow, (n) => n.props.className === 'dwsf-actWrap')[0].props.title, /正在运行/,
    'the reason is attached to the disabled action')
  const beforeRunning = requestLog.length
  runningDelete.props.onClick({ stopPropagation() {} })
  tree = renderInto(panelEntry[2])
  assert.strictEqual(dialogNow(), undefined, 'a disabled action opens nothing')
  assert.strictEqual(requestLog.length, beforeRunning, 'a disabled action asks the relay for nothing')

  /* An idle session asks in a dialog before the directory goes away. */
  const target = rowByTitle('Beta docs')
  const beforeAsk = requestLog.length
  deleteButton(target).props.onClick({ stopPropagation() {} })
  tree = renderInto(panelEntry[2])
  assert.ok(dialogNow(), 'deleting an idle session asks first')
  assert.strictEqual(dialogNow().props['aria-label'], '删除这个会话？')
  assert.ok(textOf(dialogNow()).includes('Beta docs'), 'the dialog names the session')
  assert.ok(textOf(dialogNow()).includes('无法恢复'), 'the dialog says the delete cannot be undone')
  assert.strictEqual(requestLog.length, beforeAsk, 'asking alone deletes nothing')

  dialogButton('dwsf-btn dwsf-btnGhost').props.onClick()
  tree = renderInto(panelEntry[2])
  assert.strictEqual(dialogNow(), undefined, 'cancel closes the dialog')
  assert.ok(rowByTitle('Beta docs'), 'cancel keeps the session')
  assert.strictEqual(requestLog.length, beforeAsk, 'cancel deletes nothing')

  deleteButton(rowByTitle('Beta docs')).props.onClick({ stopPropagation() {} })
  tree = renderInto(panelEntry[2])
  dialogButton('dwsf-btn dwsf-btnDanger').props.onClick()
  await new Promise((resolve) => setTimeout(resolve, 30))
  assert.ok(requestLog.slice(beforeAsk).some((address) => address.indexOf('/purge') !== -1),
    'confirming removes the directory from disk')
  tree = renderInto(panelEntry[2])
  assert.ok(textOf(tree).includes('已永久删除'), 'the panel reports the deletion')

  /* The open session is still refused, now with an explanation. */
  const openDelete = deleteButton(rowByTitle('Alpha API') === undefined ? liveRows()[0]
    : liveRows().find((n) => n.props['data-current'] === 'true'))
  assert.ok(openDelete, 'the open session still offers the action')
  const beforeOpen = requestLog.length
  openDelete.props.onClick({ stopPropagation() {} })
  tree = renderInto(panelEntry[2])
  if (dialogNow()) {
    dialogButton('dwsf-btn dwsf-btnDanger').props.onClick()
    await new Promise((resolve) => setTimeout(resolve, 30))
    tree = renderInto(panelEntry[2])
  }
  assert.strictEqual(requestLog.length, beforeOpen, 'the session you are looking at is never deleted')
  assert.ok(textOf(tree).includes('当前打开的会话不能删除'), 'the panel explains why it was refused')

  assert.strictEqual(requestLog.some((address) => address.indexOf('/export') !== -1), false,
    'a row delete writes no digest')
  assert.strictEqual(requestLog.some((address) => address.indexOf('/trash') !== -1), false,
    'a row delete never goes through the trash')

  /* Deleting in bulk is archived-only: a live session has to go through the
   * trash (or be archived first), so the button explains itself instead. */
  tree = renderInto(panelEntry[2])
  findButton(tree, '选择并删除').props.onClick()
  tree = renderInto(panelEntry[2])
  const pickByTitle = (title) => rowsWithClass(tree, 'dwsf-row').find((node) => textOf(node).includes(title))
  pickByTitle('Ancient session').props.onClick()
  tree = renderInto(panelEntry[2])
  const guarded = findButton(tree, '永久删除')
  assert.strictEqual(guarded.props.disabled, true, 'an unarchived selection cannot be deleted for good')
  assert.ok(String(guarded.props.title).includes('只有已归档'), 'the button says why it is unavailable')
  const beforeGuard = requestPayloads.length
  guarded.props.onClick()
  tree = renderInto(panelEntry[2])
  assert.strictEqual(dialogNow(), undefined, 'a guarded delete opens no dialog')
  assert.strictEqual(requestPayloads.length, beforeGuard, 'a guarded delete sends no request')

  /* Inside 已归档 the guard is satisfied, and a running one is still skipped. */
  findAll(tree, (n) => n.props.className === 'dwsf-filter'
    && typeof textOf(n).trim() === 'string' && textOf(n).trim().startsWith('已归档'))[0].props.onClick()
  tree = renderInto(panelEntry[2])
  findButton(tree, '全选').props.onClick()
  tree = renderInto(panelEntry[2])
  findButton(tree, '永久删除').props.onClick()
  tree = renderInto(panelEntry[2])
  const bulkBox = findAll(tree, (n) => n.tag === 'input' && n.props && n.props.type === 'checkbox')[0]
  bulkBox.props.onChange({ target: { checked: true } })
  tree = renderInto(panelEntry[2])
  findButton(findAll(tree, (n) => n.props.className === 'dwsf-modal')[0], '永久删除').props.onClick()
  await new Promise((resolve) => setTimeout(resolve, 30))
  tree = renderInto(panelEntry[2])
  const bulkPurge = requestPayloads.filter((entry) => entry.address.indexOf('/purge') !== -1).pop()
  assert.ok(bulkPurge, 'the bulk purge reaches the relay')
  assert.deepStrictEqual(JSON.parse(bulkPurge.body).ids, ['s9'],
    'a bulk purge leaves the running session out')
  assert.ok(textOf(tree).includes('已跳过'), 'the panel reports the sessions it refused to touch')
  findButton(tree, '完成').props.onClick()
  tree = renderInto(panelEntry[2])

  /* A session created after the disk snapshot is not a deleted session. */
  await new Promise((resolve) => setTimeout(resolve, 30))
  assert.ok(requestLog.some((address) => address.indexOf('/sessions') !== -1),
    'the purge refreshed the disk id snapshot')
  byId.s14 = summary('s14', 'Gateway domain switch', { updatedAt: Date.now() })
  listState.ids.push('s14')
  workspaceState.items[0].sessionIds.push('s14')
  hookStore.clear()
  tree = renderInto(panelEntry[2])
  assert.ok(textOf(tree).includes('Gateway domain switch'),
    'a session created after the disk snapshot is not filtered out as deleted')

  console.log('smoke: ok')
})().catch((error) => {
  console.error(error && error.stack ? error.stack : error)
  process.exitCode = 1
})
