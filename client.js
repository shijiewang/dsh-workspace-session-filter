window.__ModuleLoader__.load({
  id: 'dsh-workspace-session-filter',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useRef, useState } = React

    const PANEL_ID = 'session-filter'
    const PACKAGE_NAME = 'dsh-workspace-session-filter'
    const NS = 'workspace-session-filter'
    const MINUTE = 60 * 1000
    const HOUR = 60 * MINUTE
    const DAY = 24 * HOUR
    const RANGES = [
      { key: 'day', ms: DAY },
      { key: '3days', ms: 3 * DAY },
      { key: 'week', ms: 7 * DAY },
      { key: 'month', ms: 30 * DAY },
    ]
    const RANGE_MS = { day: DAY, '3days': 3 * DAY, week: 7 * DAY, month: 30 * DAY }
    /* ------------------------------------------------------------------ *
     * Dictionaries
     * ------------------------------------------------------------------ */

    const zh = {
      'panel.label': '会话筛选',
      'panel.title': '工作区会话',
      'panel.summary': '{n} 个会话 · {w} 个工作区',
      'filter.all': '全部',
      'filter.running': '运行中',
      'filter.awaiting': '等待确认',
      'filter.awaitingShort': '待确认',
      'filter.unread': '未读',
      'row.subagent': '子代理',
      'recent.today': '当天',
      'recent.day': '近一天',
      'recent.3days': '近三天',
      'recent.week': '近一周',
      'recent.month': '近一个月',
      'recent.hint.today': '最后一次活动在今天（本地零点之后）',
      'recent.hint.day': '最后一次活动在最近 24 小时内',
      'recent.hint.3days': '最后一次活动在最近 3 天内',
      'recent.hint.week': '最后一次活动在最近 7 天内',
      'recent.hint.month': '最后一次活动在最近 30 天内',
      'filter.favorite': '收藏',
      'filter.hint.all': '所有可见会话（不含子代理与归档）',
      'filter.hint.running': '正在运行、或排队中的会话',
      'filter.hint.awaiting': '等你回答、等你审批或等你确认计划',
      'filter.hint.unread': '跑完还没看，或最近有新内容',
      'filter.hint.archived': '只列出已归档的会话',
      'filter.hint.favorite': '点过收藏的会话',
      'filter.groupStatus': '筛选',
      'filter.groupScope': '范围',
      'filter.groupBatch': '批量',
      'filter.grouping': '分组',
      'filter.groupingHint': '按工作区分组显示',
      'filter.workspace': '按工作区筛选',
      'filter.workspaceHint': '只看某一个工作区的会话',
      'filter.allWorkspaces': '所有工作区',
      'filter.ungrouped': '未归类',
      'col.session': '会话',
      'col.workspace': '工作区',
      'col.time': '时间',
      'col.timeHint': '按最后活动时间排序，点击切换升序/降序',
      'col.sessionHint': '按会话名排序，点击切换升序/降序',
      'col.workspaceHint': '按工作区排序，点击切换升序/降序',
      'col.actions': '操作',
      'show.archived': '已归档',
      'row.archived': '已归档',
      'action.digest': '生成总结文档',
      'action.archive': '归档',
      'action.unarchive': '恢复',
      'action.delete': '删除',
      'action.deleteHint': '从磁盘直接删除：不进回收站，也不生成摘要',
      'action.more': '更多',
      'action.filterWorkspace': '只看这个工作区，再点一次取消',
      'action.deleteTitle': '删除这个会话？',
      'action.deleteBody': '确定后会直接删除磁盘上的会话目录，不写摘要、不进回收站，无法恢复。',
      'action.deleteConfirm': '删除',
      'action.runningBlocked': '会话正在运行，不能删除；先结束它再试',
  'action.currentBlocked': '当前会话不能删除；先切到别的会话再试',
      'manage.archive': '归档',
      'manage.unarchive': '恢复',
      'manage.archived': '已归档 {n} 个会话',
      'manage.unarchived': '已恢复 {n} 个会话',
      'manage.digestsDir': '目录：{path}',
      'settings.digestDir': '总结文档目录',
      'settings.digestDirHint': '生成总结文档时写入这里。留空表示当前数据目录下的 session-digests/，支持 ~ 与相对路径。',
      'settings.digestDirPlaceholder': '例如 ~/Documents/dsh-digests',
      'settings.digestDirSave': '保存',
      'settings.digestDirReset': '恢复默认',
      'settings.digestDirSaved': '已保存，下一次生成会写入这里。',
      'settings.detailTitle': '会话筛选设置',
      'settings.recent': '近期范围',
      'settings.recentHint': '底部筛选条的近期按钮显示所选范围：当天按本地零点起算，其余按滚动时长计算。',
      'settings.recentSaved': '已保存',
      'status.service': 'DeepSeek 服务状态',
      'status.serviceOk': '服务正常',
      'status.serviceDegraded': '部分服务异常',
      'status.serviceDown': '服务异常',
      'status.serviceUnknown': '状态未知',
      'status.updated': '状态更新于 {t}',
      'status.stale': '显示的是缓存状态',
      'status.openSite': '点击打开 status.deepseek.com',
      'status.recent': '最近三次故障',
      'manage.open': '选择并删除',
      'manage.close': '完成',
      'manage.search': '搜索标题或路径',
      'manage.picked': '已选 {n} 个',
      'manage.selectAll': '全选',
      'manage.clear': '清空',
      'manage.export': '导出 Markdown',
      'manage.trash': '移入回收站',
      'manage.purge': '永久删除',
      'manage.empty': '没有匹配的会话',
      'manage.confirmTitle': '移入回收站？',
      'manage.confirmBody': '会先写出一份 Markdown 摘要（{n} 个会话，保存到当前数据目录的 session-digests/），再把会话目录移到同一数据目录的 sessions/.trash/。需要恢复时把目录移回原位即可。',
      'manage.confirmCancel': '取消',
      'manage.confirmOk': '确认移入',
      'manage.busy': '处理中…',
      'manage.exported': '已导出 {n} 个会话：{path}',
      'manage.trashed': '已把 {n} 个会话移入回收站（刷新窗口后列表更新）',
      'manage.failed': '执行失败：{error}',
      'manage.offline': '本地中继未运行，重启应用后再试',
      'manage.locked': '当前打开的会话不能删除，请先切换到其他会话',
      'manage.purgeTitle': '永久删除这些会话？',
      'manage.purgeBody': '会先写出一份 Markdown 摘要（{n} 个会话），随后直接删除磁盘上的会话目录，**不进入回收站、无法恢复**。',
      'manage.purgeOk': '永久删除',
      'manage.purged': '已永久删除 {n} 个会话',
      'manage.purgedSkipped': '已永久删除 {n} 个会话；{s} 个正在运行，已跳过',
      'manage.purgeRunning': '选中的会话都在运行中，不能删除',
      'manage.purgeAsk': '我明白这会永久删除，无法恢复',
      'manage.purgeGuard': '只有已归档的会话可以永久删除：先归档，或改用移入回收站',
      'manage.hint': '勾选后可导出摘要或移入回收站',
      'manage.digests': '摘要文件',
      'manage.digestsTitle': '导出的摘要文件',
      'manage.digestsHint': '每次导出或删除会话前都会写一份 Markdown 摘要，保存在当前数据目录的 session-digests/。',
      'manage.digestsEmpty': '还没有导出过摘要',
      'manage.digestsLoading': '读取中…',
      'manage.digestsRefresh': '刷新',
      'manage.digestsClose': '关闭摘要栏',
      'manage.full': '全屏',
      'manage.restore': '退出全屏',
      'manage.resize': '拖动调整宽度',
      'manage.digestsBack': '返回列表',
      'manage.digestMeta': '{size} · {time}',
      'manage.missing': '（{n} 个会话找不到目录，已跳过）',
      'status.pollNote': '自检每 60 秒一次，命中 ETag 时复用上次结果（上游缓存 60 秒）',
      'status.recentNone': '近期没有故障记录',
      'incident.resolved': '已恢复',
      'incident.monitoring': '观察中',
      'incident.identified': '已定位',
      'incident.investigating': '排查中',
      'incident.maintenance': '维护中',
      'incident.unknown': '未知状态',
      'status.offline': '本地状态中继未运行，读不到 status.deepseek.com',
      'status.checking': '正在检测',
      'status.reasonRelay': '本机 127.0.0.1:47100–47105 都没有响应：Host 半边未加载，需重启应用',
      'status.reasonFeed': '中继在运行，但暂时取不到 status.deepseek.com',
      'status.lastOk': '上次成功刷新 {t}',
      'status.lastOkNever': '还没有成功刷新过',
      'status.lastOkAgo': '{n} 分钟前',
      'status.fails': '连续 {n} 次失败，仍在使用最后一次成功的数据',
      'status.refresh': '立即刷新',
      'status.refreshing': '刷新中…',
      'settings.openLink': '打开会话筛选',
      'settings.openSettings': '设置',
      'settings.openSettingsHint': '打开插件详情页中的会话筛选设置',
      'settings.panel': '完整筛选面板',
      'settings.panelHint': '在中间栏打开完整视图：全部 / 运行中 / 等待确认 / 未读，外加按时间窗筛选。',
      'settings.openPanel': '打开面板',
      'filter.more': '更多',
      'filter.reset': '清除筛选',
      'filter.aria': '会话筛选条件',
      'range.any': '不限时间',
      'range.day': '最近一天',
      'range.3days': '最近三天',
      'range.week': '最近一周',
      'range.month': '最近一个月',
      'group.ungrouped': '未命名工作区',
      'group.count': '{n} 个',
      'session.new': '新会话',
      'session.untitled': '未命名会话',
      'session.open': '打开会话“{name}”',
      'action.favorite': '收藏会话',
      'action.unfavorite': '取消收藏',
      'status.running': '进行中',
      'status.waitingApproval': '等待审批',
      'status.planReview': '计划待审',
      'status.waitingAnswer': '等待回答',
      'status.subagentsRunning': '{n} 个子智能体运行中',
      'time.now': '刚刚',
      'time.minutes': '{n}分钟',
      'time.hours': '{n}小时',
      'time.days': '{n}天',
      'time.months': '{n}个月',
      'time.years': '{n}年',
      'time.ago': '{t}前',
      'empty.title': '没有符合条件的会话',
      'empty.hint': '换个筛选条件，或切换到「全部」。',
      'empty.loading': '正在载入会话…',
    }

    const en = {
      'panel.label': 'Session filter',
      'panel.title': 'Workspace sessions',
      'panel.summary': '{n} sessions · {w} workspaces',
      'filter.all': 'All',
      'filter.running': 'Running',
      'filter.awaiting': 'Awaiting confirmation',
      'filter.awaitingShort': 'Awaiting',
      'filter.unread': 'Unread',
      'row.subagent': 'Subagent',
      'recent.today': 'Today',
      'recent.day': 'Last day',
      'recent.3days': 'Last 3 days',
      'recent.week': 'Last week',
      'recent.month': 'Last month',
      'recent.hint.today': 'Last activity today (since local midnight)',
      'recent.hint.day': 'Last activity within the last 24 hours',
      'recent.hint.3days': 'Last activity within the last 3 days',
      'recent.hint.week': 'Last activity within the last 7 days',
      'recent.hint.month': 'Last activity within the last 30 days',
      'filter.favorite': 'Favorites',
      'filter.hint.all': 'Every visible session (subagents and archived ones are opt-in)',
      'filter.hint.running': 'Running now, or queued behind current work',
      'filter.hint.awaiting': 'Waiting on your answer, approval or plan review',
      'filter.hint.unread': 'Finished and not opened yet, or new activity since you last looked',
      'filter.hint.archived': 'Only archived sessions are listed',
      'filter.hint.favorite': 'Sessions you starred',
      'filter.groupStatus': 'Filter',
      'filter.groupScope': 'Scope',
      'filter.groupBatch': 'Batch',
      'filter.grouping': 'Group',
      'filter.groupingHint': 'Group rows by workspace',
      'filter.workspace': 'Filter by workspace',
      'filter.workspaceHint': 'Only sessions in one workspace',
      'filter.allWorkspaces': 'All workspaces',
      'filter.ungrouped': 'No workspace',
      'col.session': 'Session',
      'col.workspace': 'Workspace',
      'col.time': 'Time',
      'col.timeHint': 'Sorted by last activity; click to reverse',
      'col.sessionHint': 'Sort by session name; click to reverse',
      'col.workspaceHint': 'Sort by workspace; click to reverse',
      'col.actions': 'Actions',
      'show.archived': 'Archived',
      'row.archived': 'Archived',
      'action.digest': 'Write digest',
      'action.archive': 'Archive',
      'action.unarchive': 'Restore',
      'action.delete': 'Delete',
      'action.deleteHint': 'Deletes the directory from disk: no trash copy, no digest',
      'action.more': 'More',
      'action.filterWorkspace': 'Show only this workspace; click again to clear',
      'action.deleteTitle': 'Delete this session?',
      'action.deleteBody': 'The session directory will be removed from disk right away: no digest, no trash copy, no undo.',
      'action.deleteConfirm': 'Delete',
      'action.runningBlocked': 'This session is running, so it cannot be deleted — end it first',
      'manage.archive': 'Archive',
      'manage.unarchive': 'Restore',
      'manage.archived': 'Archived {n} sessions',
      'manage.unarchived': 'Restored {n} sessions',
      'manage.digestsDir': 'Folder: {path}',
      'settings.digestDir': 'Digest folder',
      'settings.digestDirHint': 'Digests are written here. Leave empty for session-digests/ inside the current data directory; ~ and relative paths are supported.',
      'settings.digestDirPlaceholder': 'for example ~/Documents/dsh-digests',
      'settings.digestDirSave': 'Save',
      'settings.digestDirReset': 'Use default',
      'settings.digestDirSaved': 'Saved. The next digest goes here.',
      'settings.detailTitle': 'Session filter settings',
      'settings.recent': 'Recent range',
      'settings.recentHint': 'The footer chip is named after the chosen range: today starts at local midnight; the others are rolling windows.',
      'settings.recentSaved': 'Saved',
      'status.service': 'DeepSeek status',
      'status.serviceOk': 'Operational',
      'status.serviceDegraded': 'Partial degradation',
      'status.serviceDown': 'Incident open',
      'status.serviceUnknown': 'Unknown',
      'status.updated': 'Updated {t}',
      'status.stale': 'Showing a cached reading',
      'status.openSite': 'Click to open status.deepseek.com',
      'status.recent': 'Last three incidents',
      'manage.open': 'Select & delete',
      'manage.close': 'Done',
      'manage.search': 'Search titles or paths',
      'manage.picked': '{n} selected',
      'manage.selectAll': 'Select all',
      'manage.clear': 'Clear',
      'manage.export': 'Export Markdown',
      'manage.trash': 'Move to trash',
      'manage.purge': 'Delete permanently',
      'manage.empty': 'No session matches',
      'manage.confirmTitle': 'Move to the trash?',
      'manage.confirmBody': 'A Markdown digest of the {n} selected sessions is written to session-digests/ in the current data home first, then their directories move to sessions/.trash/ in the same home. Move a directory back to restore it.',
      'manage.confirmCancel': 'Cancel',
      'manage.confirmOk': 'Move them',
      'manage.busy': 'Working…',
      'manage.exported': 'Exported {n} sessions: {path}',
      'manage.trashed': 'Moved {n} sessions to the trash (reload to refresh the list)',
      'manage.failed': 'Failed: {error}',
      'manage.offline': 'The local relay is not running; restart the app and retry',
      'manage.locked': 'The open session cannot be deleted — switch to another session first',
      'manage.purgeTitle': 'Delete these sessions for good?',
      'manage.purgeBody': 'A Markdown digest of the {n} selected sessions is written first, then their directories are deleted from disk — **no trash, no undo**.',
      'manage.purgeOk': 'Delete permanently',
      'manage.purged': 'Deleted {n} sessions permanently',
      'manage.purgedSkipped': 'Deleted {n} sessions permanently; skipped {s} that are running',
      'manage.purgeRunning': 'Every selected session is running, so none can be deleted',
      'manage.purgeAsk': 'I understand this is permanent and deletes files',
      'manage.purgeGuard': 'Only archived sessions can be deleted for good: archive them first, or use the trash',
      'manage.hint': 'Tick sessions to export a digest or move them to the trash',
      'manage.digests': 'Digests',
      'manage.digestsTitle': 'Exported digests',
      'manage.digestsHint': 'Every export or trash run writes a Markdown digest into session-digests/ of the current data home.',
      'manage.digestsEmpty': 'No digest has been written yet',
      'manage.digestsLoading': 'Loading…',
      'manage.digestsRefresh': 'Refresh',
      'manage.digestsClose': 'Close the digest column',
      'manage.digestsBack': 'Back to list',
      'manage.digestMeta': '{size} · {time}',
      'status.pollNote': 'Checks once a minute, reusing the ETag result upstream caches for 60s',
      'status.recentNone': 'No incidents on record',
      'incident.resolved': 'Resolved',
      'incident.monitoring': 'Monitoring',
      'incident.identified': 'Identified',
      'incident.investigating': 'Investigating',
      'incident.maintenance': 'Maintenance',
      'incident.unknown': 'Unknown',
      'status.offline': 'The local status relay is not running, so status.deepseek.com cannot be read',
      'status.checking': 'Checking',
      'status.reasonRelay': 'Nothing answered on 127.0.0.1:47100–47105 — the Host half is not loaded; restart the app',
      'status.reasonFeed': 'The relay is up but status.deepseek.com could not be reached',
      'status.lastOk': 'Last successful check {t}',
      'status.lastOkNever': 'Never checked successfully',
      'status.lastOkAgo': '{n} min ago',
      'status.fails': '{n} failed checks in a row — still showing the last good reading',
      'status.refresh': 'Refresh now',
      'status.refreshing': 'Refreshing…',
      'settings.openLink': 'Open the filter',
      'settings.openSettings': 'Settings',
      'settings.openSettingsHint': 'Open the session filter settings on this plugin page',
      'settings.panel': 'Full filter panel',
      'settings.panelHint': 'Open the wide view in the centre column: all / running / awaiting / unread, plus the time-window menu.',
      'settings.openPanel': 'Open panel',
      'filter.more': 'More',
      'filter.reset': 'Clear filters',
      'filter.aria': 'Session filters',
      'range.any': 'Any time',
      'range.day': 'Last 24 hours',
      'range.3days': 'Last 3 days',
      'range.week': 'Last 7 days',
      'range.month': 'Last 30 days',
      'group.ungrouped': 'Untitled workspace',
      'group.count': '{n}',
      'session.new': 'New session',
      'session.untitled': 'Untitled session',
      'session.open': 'Open session “{name}”',
      'action.favorite': 'Star session',
      'action.unfavorite': 'Unstar session',
      'status.running': 'Running',
      'status.waitingApproval': 'Waiting for approval',
      'status.planReview': 'Plan to review',
      'status.waitingAnswer': 'Waiting for answer',
      'status.subagentsRunning': '{n} subagents running',
      'time.now': 'now',
      'time.minutes': '{n}min',
      'time.hours': '{n}h',
      'time.days': '{n}d',
      'time.months': '{n}mo',
      'time.years': '{n}y',
      'time.ago': '{t} ago',
      'empty.title': 'No sessions match',
      'empty.hint': 'Adjust the filters, or switch back to All.',
      'empty.loading': 'Loading sessions…',
    }

    /* ------------------------------------------------------------------ *
     * Icons
     * ------------------------------------------------------------------ */

    function PanelGlyph(props) {
      const size = props.size || 20
      return h('svg', {
        viewBox: '0 0 24 24',
        width: size,
        height: size,
        'aria-hidden': 'true',
        focusable: 'false',
        style: { display: 'block', flex: 'none' },
      },
        h('path', { d: 'M4 6.75h16', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' }),
        h('path', { d: 'M7 12h10', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' }),
        h('path', { d: 'M10 17.25h4', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' })
      )
    }

    function ChevronGlyph() {
      return h('svg', {
        viewBox: '0 0 16 16', width: 12, height: 12, 'aria-hidden': 'true', style: { display: 'block' },
      }, h('path', {
        d: 'M4.25 6.25 8 10l3.75-3.75', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5,
        strokeLinecap: 'round', strokeLinejoin: 'round',
      }))
    }

    function DocGlyph(props) {
      const size = props && props.size ? props.size : 14
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': 'true', focusable: 'false',
      },
        h('path', { d: 'M3.5 2.2h5.1l3.4 3.3v8.3H3.5z' }),
        h('path', { d: 'M8.5 2.4v3.3h3.4' }),
        h('path', { d: 'M5.7 8.6h4.6M5.7 10.8h4.6' })
      )
    }

    function ArchiveGlyph(props) {
      const size = props && props.size ? props.size : 14
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': 'true', focusable: 'false',
      },
        h('path', { d: 'M2.4 4.3h11.2v2.2H2.4z' }),
        h('path', { d: 'M3.5 6.5v6.6h9v-6.6' }),
        h('path', { d: 'M6.4 9.1h3.2' })
      )
    }

    function TrashGlyph(props) {
      const size = props && props.size ? props.size : 14
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round',
        'aria-hidden': 'true', focusable: 'false',
      },
        h('path', { d: 'M2.8 4.4h10.4' }),
        h('path', { d: 'M6.4 4.4V3.1h3.2v1.3' }),
        h('path', { d: 'M4.2 4.4l.6 8.1h6.4l.6-8.1' }),
        h('path', { d: 'M6.7 6.7v3.6M9.3 6.7v3.6' })
      )
    }

    function CheckGlyph() {
      return h('svg', {
        viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': 'true', style: { display: 'block' },
      }, h('path', {
        d: 'M3.5 8.5 6.4 11.3 12.5 4.9', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8,
        strokeLinecap: 'round', strokeLinejoin: 'round',
      }))
    }

    /** Mirrors the shipped StateDot: spinner while ongoing, tinted dot otherwise. */
    function StatusDot(props) {
      if (props.state === 'ongoing') {
        return h('svg', {
          className: 'dwsf-dot dwsf-spinner', viewBox: '0 0 24 24', width: 14, height: 14, 'aria-hidden': 'true',
        }, h('g', { className: 'dwsf-spinnerMotion' },
          h('circle', { className: 'dwsf-spinnerTrack', cx: '12', cy: '12', r: '9.5' }),
          h('circle', { className: 'dwsf-spinnerArc', cx: '12', cy: '12', r: '9.5' })
        ))
      }
      return h('span', {
        className: 'dwsf-dot', 'data-state': props.state, 'aria-hidden': 'true',
        style: { width: 10, height: 10 },
      })
    }

    /* ------------------------------------------------------------------ *
     * Derivation
     * ------------------------------------------------------------------ */

    function pendingKindOf(status) {
      const kind = status && status.pendingInteraction ? status.pendingInteraction.kind : undefined
      if (kind === 'approval' || kind === 'plan-review' || kind === 'question') return kind
      return undefined
    }

    function runningSubagents(list, sessionId, statuses) {
      const projection = list.projectionsBySession ? list.projectionsBySession[sessionId] : undefined
      const catalog = projection && projection.values ? projection.values.subagentCatalog : undefined
      if (!catalog) return 0
      const children = catalog.values ? catalog.values() : []
      let count = 0
      for (const child of children) {
        const childId = child && (child.id || child.sessionId)
        if (!childId) continue
        const childStatus = statuses.get(childId)
        const summary = list.byId[childId]
        const running = childStatus && childStatus.running !== undefined
          ? childStatus.running === true
          : Boolean(summary && summary.running)
        if (running) count += 1
      }
      return count
    }

    function titleOf(summary, t) {
      if (summary.blank) return t('session.new')
      const title = (summary.title || '').trim() || summary.displayTitle || ''
      return title !== '' ? title : t('session.untitled')
    }

    function timeLabel(updatedAt, now, t) {
      if (!updatedAt) return ''
      const delta = Math.max(0, now - updatedAt)
      if (delta < MINUTE) return t('time.now')
      const minutes = Math.floor(delta / MINUTE)
      if (minutes < 60) return t('time.minutes', { n: minutes })
      const hours = Math.floor(delta / HOUR)
      if (hours < 24) return t('time.hours', { n: hours })
      const days = Math.floor(delta / DAY)
      if (days < 30) return t('time.days', { n: days })
      const months = Math.floor(days / 30)
      if (months < 12) return t('time.months', { n: months })
      return t('time.years', { n: Math.floor(months / 12) })
    }

    function basename(path) {
      if (!path) return ''
      const parts = String(path).split(/[\\/]/).filter(Boolean)
      return parts.length > 0 ? parts[parts.length - 1] : ''
    }

    /* ------------------------------------------------------------------ *
     * Last-seen stamps
     *
     * The shipped status map only flags a turn that finished while the session
     * was not on screen (`completionUnread`). Everything else that bumps a
     * session — queued work, a subagent settling, an edit made elsewhere —
     * leaves `updatedAt` moving without any flag, so the "unread" dimension
     * remembers when this panel last saw a session and counts newer activity.
     * The map lives in localStorage so it survives reloads; an unknown session
     * is baselined on first sight, which keeps a fresh install quiet.
     * ------------------------------------------------------------------ */
    const SIDE_KEY = 'dsh-workspace-session-filter:side.v1'

    /** Last dragged width of the digest column, or null for the CSS default. */
    function readSideWidth() {
      try {
        const raw = window.localStorage.getItem(SIDE_KEY)
        const value = Number(raw)
        if (Number.isFinite(value) && value >= 240 && value <= 900) return Math.round(value)
      } catch (error) {
        return null
      }
      return null
    }

    /** Where digests are written. Empty means the Host's default folder. */
    const DIGEST_DIR_KEY = 'dsh-workspace-session-filter:digestdir.v1'

    function readDigestDir() {
      const store = storageOrNull()
      if (!store) return ''
      try {
        return store.getItem(DIGEST_DIR_KEY) || ''
      } catch (error) {
        return ''
      }
    }

    function saveDigestDir(value) {
      const store = storageOrNull()
      if (!store) return
      try {
        const next = String(value || '').trim()
        if (next === '') store.removeItem(DIGEST_DIR_KEY)
        else store.setItem(DIGEST_DIR_KEY, next)
      } catch (error) {
        /* storage may be full or blocked; the value still applies to this mount */
      }
    }

    /**
     * How "Recent" is counted: one fixed choice at a time, and the footer chip
     * carries the chosen name instead of a generic "Recent".
     *
     * "today" is measured from local midnight, which matters when the workday
     * must not spill over from yesterday evening; the others are rolling
     * windows. Stored beside the digest folder and read on every derive, so a
     * change on the plugin detail page lands without a reload.
     */
    const RECENT_KEY = 'dsh-workspace-session-filter:recent.v1'
    const RECENT_DEFAULT_KEY = 'day'
    const RECENT_OPTIONS = [
      { key: 'today', ms: 0 },
      { key: 'day', ms: DAY },
      { key: '3days', ms: 3 * DAY },
      { key: 'week', ms: 7 * DAY },
      { key: 'month', ms: 30 * DAY },
    ]

    function startOfDay(ms) {
      const date = new Date(ms)
      date.setHours(0, 0, 0, 0)
      return date.getTime()
    }

    function normalizeRecent(payload) {
      if (payload && typeof payload === 'object') {
        if (RECENT_OPTIONS.some((option) => option.key === payload.key)) return { key: payload.key }
        /* v1 kept a rolling hour count beside a "today" mode; map that shape
         * onto the nearest fixed window so an old choice still applies. */
        if (payload.mode === 'today') return { key: 'today' }
        if (payload.mode === 'rolling') {
          const hours = Number(payload.hours)
          if (Number.isFinite(hours) && hours >= 1) {
            if (hours <= 24) return { key: 'day' }
            if (hours <= 72) return { key: '3days' }
            if (hours <= 168) return { key: 'week' }
            return { key: 'month' }
          }
        }
      }
      return { key: RECENT_DEFAULT_KEY }
    }

    function recentMs(key) {
      const option = RECENT_OPTIONS.find((entry) => entry.key === key)
      return option ? option.ms : DAY
    }

    function readRecentConfig() {
      const store = storageOrNull()
      if (!store) return normalizeRecent(null)
      try {
        return normalizeRecent(JSON.parse(store.getItem(RECENT_KEY) || 'null'))
      } catch (error) {
        return normalizeRecent(null)
      }
    }

    function saveRecentConfig(payload) {
      const config = normalizeRecent(payload)
      const store = storageOrNull()
      try {
        if (store) store.setItem(RECENT_KEY, JSON.stringify(config))
      } catch (error) {
        /* storage may be full or blocked; the value still applies to this mount */
      }
      try {
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function'
          && typeof CustomEvent === 'function') {
          window.dispatchEvent(new CustomEvent('dwsf:recent', { detail: config }))
        }
      } catch (error) {
        /* a host without CustomEvent just skips the live refresh */
      }
      return config
    }

    /** True when the stamp falls inside the configured recent window. */
    function withinRecent(stamp, now, config) {
      const value = Number(stamp) || 0
      if (value <= 0) return false
      const rule = config || readRecentConfig()
      if (rule.key === 'today') return value >= startOfDay(now)
      return now - value <= recentMs(rule.key)
    }

    /** Config plus live updates, so Settings and the chips never disagree. */
    function useRecentConfig() {
      const [config, setConfig] = useState(() => readRecentConfig())
      useEffect(() => {
        if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return undefined
        const sync = () => setConfig(readRecentConfig())
        window.addEventListener('storage', sync)
        window.addEventListener('dwsf:recent', sync)
        return () => {
          window.removeEventListener('storage', sync)
          window.removeEventListener('dwsf:recent', sync)
        }
      }, [])
      return config
    }

    /** Sessions the user starred, kept in this browser only. */
    const FAV_KEY = 'dsh-workspace-session-filter:fav.v1'
    const favoriteCache = { loaded: false, set: new Set() }

    function loadFavorites() {
      if (favoriteCache.loaded) return favoriteCache.set
      favoriteCache.loaded = true
      const storage = seenStorage()
      if (!storage) return favoriteCache.set
      try {
        const raw = JSON.parse(storage.getItem(FAV_KEY) || '[]')
        if (Array.isArray(raw)) favoriteCache.set = new Set(raw.filter((value) => typeof value === 'string'))
      } catch (error) {
        console.error('[workspace-session-filter] favorites are unreadable', error)
      }
      return favoriteCache.set
    }

    function isFavorite(sessionId) {
      return loadFavorites().has(String(sessionId))
    }

    function setFavorite(sessionId) {
      const set = loadFavorites()
      const id = String(sessionId)
      if (set.has(id)) set.delete(id)
      else set.add(id)
      const storage = seenStorage()
      if (storage) {
        try {
          storage.setItem(FAV_KEY, JSON.stringify(Array.from(set)))
        } catch (error) {
          console.error('[workspace-session-filter] favorites cannot be saved', error)
        }
      }
      return set.has(id)
    }

    const SEEN_KEY = 'dsh-workspace-session-filter:seen.v1'
    const seenCache = { loaded: false, map: {}, timer: null }

    function seenStorage() {
      try {
        return typeof localStorage === 'undefined' ? null : localStorage
      } catch (error) {
        return null
      }
    }

    function storageOrNull() {
      try {
        return typeof localStorage === 'undefined' ? null : localStorage
      } catch (error) {
        return null
      }
    }

    function loadSeen() {
      if (seenCache.loaded) return seenCache.map
      seenCache.loaded = true
      const store = seenStorage()
      if (!store) return seenCache.map
      try {
        const parsed = JSON.parse(store.getItem(SEEN_KEY) || 'null')
        if (parsed && typeof parsed === 'object') seenCache.map = parsed
      } catch (error) {
        seenCache.map = {}
      }
      return seenCache.map
    }

    function flushSeen() {
      const store = seenStorage()
      if (!store) return
      try {
        const ids = Object.keys(seenCache.map)
        if (ids.length > 400) {
          ids.sort((left, right) => (seenCache.map[right] || 0) - (seenCache.map[left] || 0))
          for (const id of ids.slice(400)) delete seenCache.map[id]
        }
        store.setItem(SEEN_KEY, JSON.stringify(seenCache.map))
      } catch (error) {
        /* quota or private mode: the bookkeeping is best effort */
      }
    }

    function markSeen(sessionId, stamp) {
      if (!(stamp > 0)) return
      const map = loadSeen()
      const previous = map[sessionId]
      if (previous !== undefined && previous >= stamp) return
      map[sessionId] = stamp
      if (seenCache.timer === null && typeof setTimeout === 'function') {
        seenCache.timer = setTimeout(() => { seenCache.timer = null; flushSeen() }, 400)
      }
    }

    /** One flat row model, mirroring the shipped sidebar's status precedence. */
    function buildRow(summary, status, subagents, t, lastSeen) {
      const kind = pendingKindOf(status)
      const running = status && status.running !== undefined ? status.running === true : Boolean(summary.running)
      const completed = Boolean(status && status.completionUnread === true)
      const activityNew = completed !== true
        && kind === undefined
        && running !== true
        && subagents === 0
        && lastSeen !== undefined
        && (Number(summary.updatedAt) || 0) > lastSeen
      let dot = 'idle'
      let label = ''
      if (kind !== undefined) {
        dot = 'warning'
        label = kind === 'approval'
          ? t('status.waitingApproval')
          : kind === 'plan-review' ? t('status.planReview') : t('status.waitingAnswer')
      } else if (running) {
        dot = 'ongoing'
        label = t('status.running')
      } else if (subagents > 0) {
        dot = 'ongoing'
        label = t('status.subagentsRunning', { n: subagents })
      } else if (completed) {
        dot = 'done'
        label = t('filter.unread')
      } else if (activityNew) {
        label = t('filter.unread')
      }
      return {
        id: summary.id,
        title: titleOf(summary, t),
        blank: summary.blank === true,
        updatedAt: summary.updatedAt,
        dot,
        label,
        awaiting: kind !== undefined,
        running: running || subagents > 0,
        unread: completed || activityNew,
      }
    }

    /* Sessions this window moved to the trash, and the ids the relay still finds
     * on disk. Both shrink the list without waiting for the Host catalog to reload. */
    const trashedIds = new Set()
    let diskIds = null
    let diskIdsAt = 0
    let diskMismatchWarned = false

    /**
     * The disk id set, but only while it overlaps the catalog this window sees.
     * An empty overlap means the relay answered for another profile's home.
     */
    function usableDiskIds(catalogIds) {
      if (!diskIds || diskIds.size === 0) return null
      for (const id of catalogIds) {
        if (diskIds.has(bareSessionId(id))) return diskIds
      }
      if (!diskMismatchWarned) {
        diskMismatchWarned = true
        console.warn('[workspace-session-filter] the local relay reports sessions from a different profile; ignoring it')
      }
      return null
    }

    function deriveView(props, statusFilter, range, now, archivedLocal, recentConfig, workspaceFilter, sortDir, grouping, sortKey) {
      const list = props.useSessions((state) => state)
      const workspaces = props.useWorkspaces((state) => state)
      const statuses = props.useSessionStatus((state) => state)
      const t = props.t

      const byId = list.byId || {}
      let currentId
      for (const id of list.ids || []) {
        const summary = byId[id]
        if (summary && summary.retainedBy && (summary.retainedBy.mainView || 0) > 0) { currentId = id; break }
      }

      /* The relay scans whatever DSH homes this machine has; a second profile
       * (for example `dsh web` next to the desktop app) sees a different set.
       * Only trust the disk set when it actually contains a session this window
       * knows about, otherwise every row would look deleted. */
      const diskFilter = usableDiskIds(list.ids || [])
      const archived = new Set(workspaces.archivedSessionIds || [])
      /* A local override covers the moment between asking the Host to archive a
       * session and the workspace store echoing that change back. */
      const isArchived = (id) => (archivedLocal && archivedLocal.has(id)
        ? archivedLocal.get(id)
        : archived.has(id))
      const cutoff = range ? now - (RANGE_MS[range] || 0) : 0
      const recentRule = recentConfig || readRecentConfig()
      /* The workspace column and the workspace filter both read from this map,
       * so a session the catalog knows but no workspace lists still renders. */
      const workspaceTitle = new Map()
      const workspaceOwner = new Map()
      const workspaceOptions = []
      for (const workspace of workspaces.items || []) {
        const title = (workspace.title || '').trim() || basename(workspace.path) || t('group.ungrouped')
        workspaceOptions.push({ value: workspace.workspaceId, label: title })
        for (const id of workspace.sessionIds || []) {
          workspaceTitle.set(id, title)
          workspaceOwner.set(id, workspace.workspaceId)
        }
      }
      /* One comparator behind the three sortable headers: time by default, name
       * and workspace when those headers are clicked. Ties fall back to the name
       * so equal workspaces keep a readable order. */
      const direction = sortDir === 'asc' ? 1 : -1
      const compareRows = (left, right) => {
        if (sortKey === 'title') return (left.title || '').localeCompare(right.title || '', 'zh-Hans-CN')
        if (sortKey === 'workspace') {
          const byWorkspace = (left.workspaceTitle || '').localeCompare(right.workspaceTitle || '', 'zh-Hans-CN')
          if (byWorkspace !== 0) return byWorkspace
          return (left.title || '').localeCompare(right.title || '', 'zh-Hans-CN')
        }
        return (left.updatedAt || 0) - (right.updatedAt || 0)
      }
      const byOrder = (left, right) => direction * compareRows(left, right)
      const rows = new Map()
      const base = []
      const subRows = []
      let archivedSeen = 0
      const archivedIds = new Set()
      const includeArchived = statusFilter === 'archived'
      for (const id of list.ids || []) {
        const summary = byId[id]
        if (!summary) continue
        if (summary.blank && summary.id !== currentId) continue
        if (trashedIds.has(bareSessionId(summary.id))) continue
        const status = statuses ? statuses.get(summary.id) : undefined
        const stamp = Number(summary.updatedAt) || 0
        const seen = loadSeen()
        let lastSeen = seen[summary.id]
        if (summary.id === currentId || lastSeen === undefined) {
          markSeen(summary.id, stamp)
          if (lastSeen === undefined) lastSeen = stamp
        }
        const row = buildRow(summary, status, runningSubagents(list, summary.id, statuses || new Map()), t, lastSeen)
        /* `summary.updatedAt` is `max(createdAt, lastPromptAt)` in the shipped
         * controller, so it tracks the last submitted prompt, not the last
         * activity. A session working through a long turn — or one whose list
         * metadata has not reached this window yet — keeps a stale stamp and
         * would drop out of 近期 while 运行中 still lists it. A live session is
         * recent by definition, so recency is judged against the live flags as
         * well as the stamp. */
        const isLive = row.running || row.awaiting
        row.recent = isLive || withinRecent(stamp, now, recentRule)
        row.favorite = isFavorite(summary.id)
        row.subagent = summary.origin === 'subagent'
        row.archived = isArchived(summary.id)
        row.current = summary.id === currentId
        row.workspaceTitle = workspaceTitle.get(summary.id) || ''
        row.workspaceId = workspaceOwner.get(summary.id) || ''
        if (row.archived) {
          archivedSeen += 1
          archivedIds.add(summary.id)
        }
        /* Rows that pass every record-side filter make up the ordinary lists.
         * A session that is running or waiting on you is still worth surfacing
         * when one of them says otherwise — it is archived, the relay's disk scan
         * missed it (a subagent session's directory carries a prefix such as
         * `mnemon-run-v1-` that never matches its catalog id), or it fell out of
         * the recency window — so those become "live extras" the activity chips
         * count and list, while 全部 and the time/unread chips stay quiet. */
        /* The snapshot can only speak for sessions that existed when it was
         * requested. A session created or updated after that moment may simply
         * have no directory in the older set, so it is not gone. */
        const offDisk = Boolean(diskFilter) && !summary.blank && stamp > 0
          && stamp < diskIdsAt && !diskFilter.has(bareSessionId(summary.id))
        /* Archived sessions are opt-in: they join the ordinary lists only while
         * the 已归档 filter is on, and then only behind their own tag. A subagent
         * stays out of the plain lists unless it is archived, which is a
         * deliberate act by the user. */
        const ordinary = !offDisk
          && (row.archived ? includeArchived : !row.subagent)
          /* The range only ever narrows what the stamp can prove. A live session
           * is inside every range — its stamp may predate the window because a
           * long turn was started before it. */
          && !(cutoff && !isLive && !(stamp >= cutoff))
        if (!ordinary && !isLive) continue
        rows.set(summary.id, row)
        if (ordinary) base.push(row)
        else subRows.push(row)
      }

      const matches = (row) => statusFilter === 'all'
        || (statusFilter === 'archived' ? row.archived
        : statusFilter === 'running' ? row.running
          : statusFilter === 'awaiting' ? row.awaiting
            : statusFilter === 'recent' ? row.recent
              : statusFilter === 'favorite' ? row.favorite
                : row.unread)
      const live = base.concat(subRows)
      /* Archived rows are in these lists only while the 已归档 filter is on, so
       * the plain chips must not count them: 全部 stays "sessions you are still
       * working with", 已归档 counts the rest. */
      const plain = base.filter((row) => row.archived !== true)
      const counts = {
        all: plain.length,
        /* Activity chips stay cross-cutting: a session that is running or
         * waiting on you is worth surfacing even after it was archived. */
        running: live.filter((row) => row.running).length,
        awaiting: live.filter((row) => row.awaiting).length,
        unread: plain.filter((row) => row.unread).length,
        recent: plain.filter((row) => row.recent).length,
        favorite: plain.filter((row) => row.favorite).length,
        archived: archivedSeen,
      }
      /* Live extras (subagent sessions, archived-but-running ones) only show up in
       * the two chips that are about activity, never in the plain lists. */
      const showSubagents = statusFilter === 'running' || statusFilter === 'awaiting'
      const ordinaryIds = new Set(base.map((row) => row.id))

      const groups = []
      const accounted = new Set()
      for (const workspace of workspaces.items || []) {
        const members = []
        const inScope = !workspaceFilter || workspaceFilter === workspace.workspaceId
        for (const id of workspace.sessionIds || []) {
          accounted.add(id)
          if (!inScope) continue
          const row = rows.get(id)
          if (!row) continue
          if (!ordinaryIds.has(row.id) && !showSubagents) continue
          if (matches(row)) members.push(row)
        }
        if (members.length === 0) continue
        members.sort(byOrder)
        const title = (workspace.title || '').trim() || basename(workspace.path) || t('group.ungrouped')
        groups.push({ key: workspace.workspaceId, title, rows: members })
      }

      const stray = []
      const strayInScope = !workspaceFilter || workspaceFilter === '__ungrouped__'
      for (const id of list.ids || []) {
        if (accounted.has(id) || !strayInScope) continue
        const row = rows.get(id)
        if (!row) continue
        if (!ordinaryIds.has(row.id) && !showSubagents) continue
        if (matches(row)) stray.push(row)
      }
      if (stray.length > 0) {
        stray.sort(byOrder)
        groups.push({ key: '__ungrouped__', title: '', rows: stray })
      }

      const workspaceTotal = groups.length
      /* A flat table is the default: one header, one sort order across every
       * session, the workspace column carrying what the group titles used to. */
      if (grouping !== true) {
        const all = []
        for (const group of groups) for (const row of group.rows) all.push(row)
        all.sort(byOrder)
        groups.length = 0
        if (all.length > 0) groups.push({ key: '__all__', title: '', rows: all })
      }

      return {
        t,
        groups,
        workspaceOptions,
        workspaceTotal,
        catalogIds: list.ids || [],
        counts,
        /* Permanent deletion is archived-only: the panel needs the full set,
         * not just the rows the active filter kept. */
        archivedIds,
        currentId,
        total: groups.reduce((sum, group) => sum + group.rows.length, 0),
        loading: list.phase !== undefined && list.phase !== 'ready' && base.length === 0,
      }
    }

    /* ------------------------------------------------------------------ *
     * Components
     * ------------------------------------------------------------------ */

    function FilterTab(props) {
      return h('button', {
        type: 'button',
        className: 'dwsf-filter',
        'data-active': props.active ? 'true' : 'false',
        'aria-pressed': props.active ? 'true' : 'false',
        title: props.title,
        onClick: props.onClick,
      },
        h('span', null, props.label),
        props.count === undefined ? null : h('span', { className: 'dwsf-filterCount' }, String(props.count))
      )
    }

    function RangeMenu(props) {
      const [open, setOpen] = useState(false)
      const wrapRef = useRef(null)
      const refocusRef = useRef(false)
      const t = props.t
      const value = props.value === undefined ? null : props.value
      const activeRange = value ? RANGES.find((entry) => entry.key === value) : undefined
      /* The 更多 menu carries the rolling time ranges. */
      const label = activeRange ? t('range.' + activeRange.key) : t('filter.more')

      useEffect(() => {
        if (!open) return undefined
        function onPointerDown(event) {
          const node = wrapRef.current
          if (node && event.target instanceof Node && node.contains(event.target)) return
          setOpen(false)
        }
        function onKeyDown(event) {
          if (event.key !== 'Escape') return
          event.preventDefault()
          event.stopPropagation()
          setOpen(false)
        }
        document.addEventListener('pointerdown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          document.removeEventListener('pointerdown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown, true)
        }
      }, [open])

      const item = (key, text, checked) => h('button', {
        type: 'button',
        role: 'menuitemradio',
        className: 'dwsf-menuItem',
        'aria-checked': checked ? 'true' : 'false',
        onClick: () => { props.onChange(key); setOpen(false) },
      },
        h('span', { className: 'dwsf-menuItemLabel' }, text),
        h('span', { className: 'dwsf-check' }, checked ? h(CheckGlyph) : null)
      )

      return h('div', { className: 'dwsf-moreWrap', ref: wrapRef },
        h('button', {
          type: 'button',
          className: 'dwsf-filter',
          'data-active': activeRange ? 'true' : 'false',
          'aria-haspopup': 'menu',
          'aria-expanded': open ? 'true' : 'false',
          onClick: () => setOpen(!open),
        },
          h('span', null, label),
          h('span', { className: 'dwsf-caret', 'data-open': open ? 'true' : 'false' }, h(ChevronGlyph))
        ),
        open
          ? h('div', { className: 'dwsf-menu', role: 'menu', 'aria-label': t('filter.more') },
              item(null, t('range.any'), activeRange === undefined),
              h('div', { className: 'dwsf-menuSep', role: 'separator' }),
              RANGES.map((entry) => item(entry.key, t('range.' + entry.key), value === entry.key))
            )
          : null
      )
    }

    /**
     * Renders a localized message instead of letting a failure inside the panel
     * blank the main column (a `main` occupant is replaced, so nothing wraps it).
     */
    class PanelBoundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { failed: false }
      }

      static getDerivedStateFromError() {
        return { failed: true }
      }

      componentDidCatch(error) {
        console.error('[workspace-session-filter] panel render failed', error)
      }

      render() {
        if (!this.state.failed) return this.props.children
        const t = this.props.t
        return h('div', { className: 'dwsf-page' },
          h('div', { className: 'dwsf-scroll' },
            h('div', { className: 'dwsf-content' },
              h('div', { className: 'dwsf-empty' },
                h('div', { className: 'dwsf-emptyTitle' }, t('empty.title')),
                h('div', { className: 'dwsf-emptyHint' }, t('empty.hint'))
              )
            )
          )
        )
      }
    }

    /** One hover action on a session row; it must not also open the session. */
    /* The operations column lists what can be done as words: an icon alone makes
     * the reader hover to find out, and this column is scanned, not explored. */
    function RowAction(props) {
      /* A disabled button fires no pointer events, so its tooltip would never
       * appear; the wrapper carries the reason for hover instead. */
      const button = h('button', {
        type: 'button',
        className: 'dwsf-act',
        'data-tone': props.tone || 'normal',
        disabled: props.disabled === true ? true : undefined,
        title: props.disabled === true ? props.blockedHint : (props.hint || props.label),
        'aria-label': props.disabled === true ? `${props.label} — ${props.blockedHint}` : props.label,
        onClick: (event) => {
          event.stopPropagation()
          props.onClick()
        },
      }, props.label)
      if (props.disabled !== true) return button
      return h('span', { className: 'dwsf-actWrap', title: props.blockedHint }, button)
    }

    /** The actions a row does not need every day, kept one click deep. */
    function RowMenu(props) {
      const [open, setOpen] = useState(false)
      const [anchor, setAnchor] = useState(null)
      const wrap = useRef(null)
      useEffect(() => {
        if (!open) return undefined
        const close = (event) => {
          if (wrap.current && !wrap.current.contains(event.target)) setOpen(false)
        }
        const escape = (event) => {
          if (event.key === 'Escape') setOpen(false)
        }
        document.addEventListener('mousedown', close)
        document.addEventListener('keydown', escape)
        return () => {
          document.removeEventListener('mousedown', close)
          document.removeEventListener('keydown', escape)
        }
      }, [open])
      const toggle = (event) => {
        event.stopPropagation()
        const rect = event.currentTarget.getBoundingClientRect()
        const right = Math.round(Math.max(8, window.innerWidth - rect.right))
        /* Two items fit in ~90px; flip above the button when the row sits low. */
        const below = rect.bottom + 96 < window.innerHeight
        setAnchor(below
          ? { top: Math.round(rect.bottom + 4), right }
          : { bottom: Math.round(window.innerHeight - rect.top + 4), right })
        setOpen((value) => !value)
      }
      return h('span', { className: 'dwsf-rowMenuWrap', ref: wrap },
        h('button', {
          type: 'button',
          className: 'dwsf-act dwsf-more',
          'aria-haspopup': 'menu',
          'aria-expanded': open ? 'true' : 'false',
          title: props.label,
          onClick: toggle,
        }, props.label, h('span', { className: 'dwsf-caret', 'aria-hidden': 'true' }, '\u25be')),
        open && anchor
          ? h('div', {
              className: 'dwsf-rowMenu',
              role: 'menu',
              style: { top: anchor.top + 'px', right: anchor.right + 'px' },
            }, props.items.map((item) => h('button', {
              key: item.key,
              type: 'button',
              role: 'menuitem',
              className: 'dwsf-rowMenuItem',
              onClick: (event) => {
                event.stopPropagation()
                setOpen(false)
                item.onClick()
              },
            }, item.label)))
          : null
      )
    }

    function SessionRow(props) {
      const row = props.row
      const t = props.t
      const managing = props.managing === true
      const locked = managing && props.locked === true
      const picked = props.picked === true
      const meta = []
      if (row.subagent === true) {
        meta.push(h('span', { key: 'sub', className: 'dwsf-tag' }, t('row.subagent')))
      }
      if (row.archived === true) {
        meta.push(h('span', { key: 'arc', className: 'dwsf-tag', 'data-archived': 'true' }, t('row.archived')))
      }
      if (row.label !== '') {
        meta.push(h('span', { key: 'state', className: 'dwsf-state', 'data-state': row.dot }, row.label))
      }
      const time = row.blank ? '' : timeLabel(row.updatedAt, props.now, t)
      /* The panel draws a real table (workspace + time columns under a header);
       * the sidebar popover keeps the compact single-line row. */
      const columns = props.columns === true
      /* The sidebar popover stacks two lines per row (title, then state + time)
       * under a workspace heading; the panel keeps the single-line table row. */
      const stacked = props.stacked === true && !columns
      /* The popover keeps the time on the title line, at the far right; the
       * second line only carries tags and the run state. */
      if (!stacked && !columns && time !== '') {
        meta.push(h('span', { key: 'time', className: 'dwsf-time', title: t('time.ago', { t: time }) }, time))
      }
      const timeNode = stacked && time !== ''
        ? h('span', { className: 'dwsf-time', title: t('time.ago', { t: time }) }, time)
        : null
      const activate = () => {
        if (managing) {
          if (!locked) props.onToggle(row.id)
          return
        }
        props.onOpen(row.id)
      }

      const dotNode = h('span', { className: 'dwsf-dotSlot', 'data-managing': managing ? 'true' : 'false' },
        managing
          ? h('span', { className: 'dwsf-check', 'data-on': picked ? 'true' : 'false', 'aria-hidden': 'true' },
              picked ? h(CheckGlyph, null) : null)
          : h(StatusDot, { state: row.dot }))
      const titleNode = h('span', { className: 'dwsf-title' }, row.title)

      return h('div', {
        className: 'dwsf-row',
        role: 'button',
        tabIndex: 0,
        'data-state': row.dot,
        'data-blank': row.blank ? 'true' : 'false',
        'data-current': row.id === props.currentId ? 'true' : 'false',
        'data-managing': managing ? 'true' : 'false',
        'data-picked': picked ? 'true' : 'false',
        'data-locked': locked ? 'true' : 'false',
        'data-stacked': stacked ? 'true' : 'false',
        title: locked ? t('manage.locked') : row.title,
        'aria-pressed': managing ? (picked ? 'true' : 'false') : undefined,
        'aria-label': managing
          ? `${picked ? '\u2713 ' : ''}${row.title}`
          : t('session.open', { name: row.title }),
        onClick: activate,
        onKeyDown: (event) => {
          if (event.target !== event.currentTarget) return
          if (event.key !== 'Enter' && event.key !== ' ') return
          event.preventDefault()
          activate()
        },
      },
        stacked ? h('span', { className: 'dwsf-rowLine' }, dotNode, titleNode, timeNode) : dotNode,
        stacked ? null : titleNode,
        meta.length > 0 ? h('span', { className: stacked ? 'dwsf-rowSub' : 'dwsf-meta' }, meta) : null,
        columns
          ? h('button', {
              type: 'button',
              className: 'dwsf-workspace',
              'data-empty': row.workspaceTitle ? 'false' : 'true',
              'data-active': props.workspaceFilter === (row.workspaceId || '__ungrouped__') ? 'true' : 'false',
              title: t('action.filterWorkspace'),
              onClick: (event) => {
                event.stopPropagation()
                props.onFilterWorkspace(row.workspaceId || '__ungrouped__')
              },
            }, row.workspaceTitle || t('filter.ungrouped'))
          : null,
        columns
          ? h('span', { className: 'dwsf-time', title: t('time.ago', { t: time || row.title }) }, time)
          : null,
        props.onDelete
          ? h('span', { className: 'dwsf-acts' },
              row.archived === true
                ? h(RowAction, {
                    key: 'unarchive', label: t('action.unarchive'),
                    onClick: () => props.onUnarchive(row),
                  })
                : h(RowAction, {
                    key: 'archive', label: t('action.archive'),
                    onClick: () => props.onArchive(row),
                  }),
              h(RowAction, {
                key: 'delete', label: t('action.delete'), hint: t('action.deleteHint'),
                tone: 'danger',
                /* Two sessions cannot be deleted from here: one that is still
                 * working, and the one this window has open. Say which, rather
                 * than offering a button that refuses. */
                disabled: row.running === true || row.current === true,
                blockedHint: row.running === true ? t('action.runningBlocked') : t('action.currentBlocked'),
                onClick: () => props.onDelete(row),
              }),
              h(RowMenu, {
                key: 'more',
                label: t('action.more'),
                items: [
                  { key: 'digest', label: t('action.digest'), onClick: () => props.onDigest(row) },
                ].concat(props.onFavorite
                  ? [{
                      key: 'favorite',
                      label: row.favorite ? t('action.unfavorite') : t('action.favorite'),
                      onClick: () => props.onFavorite(row.id),
                    }]
                  : []),
              })
            )
          : null
      )
    }

    /** Column header: the three data columns sort, each with its own arrow. */
    function TableHeader(props) {
      const t = props.t
      const sortKey = props.sortKey || 'time'
      const ascending = props.sortDir === 'asc'
      const column = (key, className, label, hint) => {
        const active = sortKey === key
        return h('button', {
          type: 'button',
          className: 'dwsf-th ' + className,
          role: 'columnheader',
          'data-active': active ? 'true' : 'false',
          'aria-sort': active ? (ascending ? 'ascending' : 'descending') : 'none',
          title: hint,
          onClick: () => props.onToggleSort(key),
        },
          label,
          h('span', {
            className: 'dwsf-sortMark',
            'data-dir': active ? (ascending ? 'asc' : 'desc') : 'none',
            'aria-hidden': 'true',
          }, active ? (ascending ? '\u2191' : '\u2193') : '\u2195')
        )
      }
      return h('div', { className: 'dwsf-tableHead', role: 'row' },
        column('title', 'dwsf-thTitle', t('col.session'), t('col.sessionHint')),
        column('workspace', 'dwsf-thWorkspace', t('col.workspace'), t('col.workspaceHint')),
        column('time', 'dwsf-thTime', t('col.time'), t('col.timeHint')),
        props.showActions === false
          ? null
          : h('span', { className: 'dwsf-th dwsf-thActs', role: 'columnheader' }, t('col.actions'))
      )
    }

    /** Workspace-grouped session rows, shared by the panel and the sidebar popover. */
    /** A circular arrow, used by the manual "refresh now" control. */
    function RefreshGlyph(props) {
      const size = props && props.size ? props.size : 12
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': 'true',
      },
        h('path', { d: 'M13.2 8a5.2 5.2 0 1 1-1.7-3.86' }),
        h('path', { d: 'M13.4 2.2v3.2h-3.2' })
      )
    }

    function Groups(props) {
      const { view, t, now, onOpen, managing, picked, onToggle } = props
      if (view.groups.length === 0) {
        return h('div', { className: 'dwsf-empty' },
          h('div', { className: 'dwsf-emptyTitle' }, t('empty.title')),
          h('div', { className: 'dwsf-emptyHint' }, t('empty.hint'))
        )
      }
      return h('div', { className: 'dwsf-groups' }, view.groups.map((group) => h('section', {
        key: group.key,
        className: 'dwsf-group',
      },
        group.title !== ''
          ? h('div', { className: 'dwsf-groupHead' },
              h('span', { className: 'dwsf-groupTitle', title: group.title }, group.title),
              h('span', { className: 'dwsf-groupCount' }, t('group.count', { n: group.rows.length }))
            )
          : null,
        h('div', { className: 'dwsf-rows' }, group.rows.map((row) => h(SessionRow, {
          key: row.id,
          row,
          t,
          now,
          columns: props.columns === true,
          stacked: props.stacked === true,
          workspaceFilter: props.workspaceFilter || '',
          onFilterWorkspace: props.onFilterWorkspace,
          currentId: view.currentId,
          onOpen,
          managing,
          locked: managing === true && row.id === view.currentId,
          picked: Boolean(picked && picked.has(row.id)),
          onToggle,
          onFavorite: props.onFavorite,
          onDigest: props.onDigest,
          onArchive: props.onArchive,
          onUnarchive: props.onUnarchive,
          onDelete: props.onDelete,
        })))
      )))
    }

    /** Keyword narrow: keeps rows whose title or workspace path matches. */
    function narrowView(view, needle) {
      const groups = []
      for (const group of view.groups) {
        const rows = group.rows.filter((row) => {
          const haystack = `${row.title}\n${row.cwd || ''}\n${group.title}`.toLowerCase()
          return haystack.indexOf(needle) !== -1
        })
        if (rows.length > 0) groups.push({ key: group.key, title: group.title, rows })
      }
      const total = groups.reduce((sum, group) => sum + group.rows.length, 0)
      return { groups, total, currentId: view.currentId, loading: view.loading }
    }

    function SessionFilterPage(props) {
      const t = props.t
      const [statusFilter, setStatusFilter] = useState('all')
      const [range, setRange] = useState(null)
      const [managing, setManaging] = useState(false)
      const [query, setQuery] = useState('')
      const [picked, setPicked] = useState(() => new Set())
      const [busy, setBusy] = useState(false)
      const [notice, setNotice] = useState('')
      const [confirming, setConfirming] = useState(false)
      const [understood, setUnderstood] = useState(false)
      const [digest, setDigest] = useState(null)
      const [digests, setDigests] = useState(null)
      const [sideWidth, setSideWidth] = useState(() => readSideWidth())
      const [sideFull, setSideFull] = useState(false)
      const [sort, setSort] = useState(() => ({ key: 'time', dir: 'desc' }))
      const sortDir = sort.dir
      const sortKey = sort.key
      const [workspaceFilter, setWorkspaceFilter] = useState('')
      const [grouping, setGrouping] = useState(false)
      const [archivedLocal, setArchivedLocal] = useState(() => new Map())
      const [rowTarget, setRowTarget] = useState(null)
      const [pendingDelete, setPendingDelete] = useState(null)
      const [digestDir, setDigestDir] = useState(() => readDigestDir())
      const recentConfig = useRecentConfig()
      const [, setTick] = useState(0)
      const onFavorite = (sessionId) => { setFavorite(sessionId); setTick((value) => value + 1) }
      /* Clicking a header sorts by it; clicking the same header reverses. */
      const toggleSort = (key) => setSort((current) => (
        current.key === key
          ? { key, dir: current.dir === 'desc' ? 'asc' : 'desc' }
          : { key, dir: key === 'time' ? 'desc' : 'asc' }
      ))
      const toggleWorkspace = (workspaceId) => {
        setWorkspaceFilter((current) => (current === workspaceId ? '' : workspaceId))
      }

      useEffect(() => {
        const timer = setInterval(() => setTick((value) => value + 1), 60000)
        return () => clearInterval(timer)
      }, [])

      useEffect(() => {
        if (sideWidth === null) return
        try {
          window.localStorage.setItem(SIDE_KEY, String(sideWidth))
        } catch (error) {
          /* a blocked storage keeps the width for this mount only */
        }
      }, [sideWidth])

      /* Drop sessions that no longer exist on disk, so a trashed row leaves the
       * list even though the Host catalog still remembers it. */
      useEffect(() => {
        let alive = true
        const preferred = [view.currentId].concat(view.catalogIds || []).filter(Boolean)
        pickRelay(preferred)
          .then(() => loadDiskIds())
          .then(() => { if (alive) setTick((value) => value + 1) }, () => {})
        return () => { alive = false }
      }, [])

      const now = Date.now()
      const base = deriveView(props, statusFilter, range, now, archivedLocal, recentConfig, workspaceFilter, sortDir, grouping, sortKey)
      const needle = query.trim().toLowerCase()
      const view = needle === '' ? base : narrowView(base, needle)
      const rows = view.groups.reduce((all, group) => all.concat(group.rows), [])
      const ids = rows.filter((row) => row.id !== base.currentId).map((row) => row.id)
      const allPicked = ids.length > 0 && ids.every((id) => picked.has(id))
      const onOpen = (sessionId) => {
        markSeen(sessionId, Date.now())
        props.onOpen(sessionId)
      }
      const toggle = (sessionId) => setPicked((current) => {
        const next = new Set(current)
        if (next.has(sessionId)) next.delete(sessionId)
        else next.add(sessionId)
        return next
      })
      const toggleAll = () => setPicked(allPicked ? new Set() : new Set(ids))
      const leaveManaging = () => {
        setManaging(false)
        setConfirming(false)
        setUnderstood(false)
        setPicked(new Set())
        setRowTarget(null)
        setNotice('')
      }
      /* A row action deletes exactly that row; the manage bar deletes the
       * selection. Both funnel into the same confirmation dialog. */
      const targetIds = () => (rowTarget ? [rowTarget.id] : [...picked].filter((id) => id !== base.currentId))
      const targetCount = rowTarget ? 1 : picked.size
      const targetTitles = () => {
        if (rowTarget) return { [rowTarget.id]: rowTarget.title }
        return titles()
      }
      const titles = () => {
        const map = {}
        for (const row of rows) map[row.id] = row.title
        return map
      }
      const openDigest = async (name) => {
        if (!name) return
        setDigest({ name, loading: true })
        try {
          const data = await relayGet(`/digest?file=${encodeURIComponent(name)}&dir=${encodeURIComponent(digestDir)}`)
          setDigest({ name, text: data.text || '', path: data.path || '' })
        } catch (error) {
          setDigest({ name, error: (error && error.message) || String(error) })
        }
      }
      const closeDigests = () => { setDigests(null); setDigest(null) }
      const openDigests = async () => {
        setDigests({ loading: true })
        try {
          const data = await relayGet(`/digests?dir=${encodeURIComponent(digestDir)}`)
          setDigests({ items: Array.isArray(data.items) ? data.items : [], folder: data.folder || '' })
        } catch (error) {
          setDigests({ error: (error && error.message) || String(error) })
        }
      }
      const exportNow = async (idsList, titleMap) => {
        const payload = { ids: idsList, titles: titleMap, note: '', dir: digestDir }
        const result = await relayCall('/export', payload)
        if (!result || result.ok === false) throw new Error((result && result.error) || 'export failed')
        return result
      }
      const runExport = async () => {
        if (picked.size === 0 || busy) return
        setBusy(true)
        setNotice('')
        try {
          const result = await exportNow([...picked], titles())
          const skipped = Array.isArray(result.missing) && result.missing.length > 0
            ? t('manage.missing', { n: String(result.missing.length) })
            : ''
          setNotice(t('manage.exported', { n: String(result.sessions || picked.size), path: result.file || '' }) + skipped)
          setDigest({ name: result.name || String(result.file || '').split('/').pop() })
        } catch (error) {
          setNotice(t('manage.failed', { error: (error && error.message) || String(error) }))
        } finally {
          setBusy(false)
        }
      }
      const runTrash = async () => {
        if (picked.size === 0 || busy) return
        setBusy(true)
        setConfirming(null)
        setUnderstood(false)
        const targets = targetIds()
        let exported = null
        try {
          exported = await exportNow(targets, targetTitles())
        } catch (error) {
          /* A digest that matches nothing must not block the cleanup itself. */
          console.error('[workspace-session-filter] digest export failed', error)
        }
        try {
          const result = await relayCall('/trash', { ids: targets })
          if (!result || result.ok === false) {
            throw new Error(result && result.failed && result.failed[0] ? result.failed[0].reason : 'trash failed')
          }
          for (const id of (result.moved || [])) trashedIds.add(bareSessionId(id))
          setNotice(t('manage.trashed', { n: String((result.moved || []).length) }))
          if (exported) setDigest({ name: exported.name || String(exported.file || '').split('/').pop() })
          setPicked(new Set())
          setRowTarget(null)
          loadDiskIds().then(() => setTick((value) => value + 1), () => {})
        } catch (error) {
          setNotice(t('manage.failed', { error: (error && error.message) || String(error) }))
        } finally {
          setBusy(false)
        }
      }
      const runningIds = () => new Set(
        (base.groups || []).reduce((all, group) => all.concat(group.rows), [])
          .filter((row) => row.running === true)
          .map((row) => row.id)
      )
      const runPurge = async () => {
        if (picked.size === 0 || busy) return
        setBusy(true)
        setConfirming(null)
        setUnderstood(false)
        /* Deleting for good is archived-only; anything else goes to the trash,
         * which can be undone. */
        const wanted = targetIds()
        if (wanted.some((id) => !base.archivedIds.has(id))) {
          setNotice(t('manage.purgeGuard'))
          setBusy(false)
          return
        }
        /* A running session is off limits: its directory is being written to. */
        const live = runningIds()
        const targets = wanted.filter((id) => !live.has(id))
        const skipped = wanted.length - targets.length
        if (targets.length === 0) {
          setNotice(t('manage.purgeRunning'))
          setBusy(false)
          return
        }
        let exported = null
        try {
          exported = await exportNow(targets, targetTitles())
        } catch (error) {
          /* The digest is a courtesy: a failed export must not block the delete. */
          console.error('[workspace-session-filter] digest export failed', error)
        }
        try {
          const result = await relayCall('/purge', { ids: targets })
          if (!result || result.ok === false) {
            throw new Error((result && result.error) || 'purge failed')
          }
          const purged = Array.isArray(result.purged) ? result.purged : targets
          for (const id of purged) trashedIds.add(bareSessionId(id))
          setNotice(skipped > 0
            ? t('manage.purgedSkipped', { n: String(purged.length), s: String(skipped) })
            : t('manage.purged', { n: String(purged.length) }))
          if (exported) setDigest({ name: exported.name || String(exported.file || '').split('/').pop() })
          setPicked(new Set())
          setRowTarget(null)
          loadDiskIds().then(() => setTick((value) => value + 1), () => {})
        } catch (error) {
          setNotice(t('manage.failed', { error: (error && error.message) || String(error) }))
        } finally {
          setBusy(false)
        }
      }
      const shiftArchive = async (idsList, wantArchived) => {
        if (idsList.length === 0 || busy) return
        setBusy(true)
        setNotice('')
        try {
          const result = await relayCall(wantArchived ? '/archive' : '/unarchive', { ids: idsList })
          if (!result || result.ok === false) {
            const first = result && Array.isArray(result.failed) && result.failed[0]
            throw new Error((first && first.reason) || (result && result.error) || 'archive failed')
          }
          const done = (wantArchived ? result.archived : result.restored) || idsList
          setArchivedLocal((current) => {
            const next = new Map(current)
            for (const id of done) next.set(id, wantArchived)
            return next
          })
          setNotice(t(wantArchived ? 'manage.archived' : 'manage.unarchived', { n: String(done.length) }))
          setPicked(new Set())
          setRowTarget(null)
          setTick((value) => value + 1)
        } catch (error) {
          setNotice(t('manage.failed', { error: (error && error.message) || String(error) }))
        } finally {
          setBusy(false)
        }
      }
      const digestOne = async (row) => {
        if (busy) return
        setBusy(true)
        setNotice('')
        try {
          const result = await exportNow([row.id], { [row.id]: row.title })
          setNotice(t('manage.exported', { n: '1', path: result.file || '' }))
          setDigest({ name: result.name || String(result.file || '').split('/').pop() })
        } catch (error) {
          setNotice(t('manage.failed', { error: (error && error.message) || String(error) }))
        } finally {
          setBusy(false)
        }
      }
      /* A row delete removes the directory itself: no trash copy, no digest.
       * The row button only opens the dialog; the dialog does the deleting. */
      const onRowDelete = (row) => {
        if (busy || row.running === true) return
        setNotice('')
        setPendingDelete(row)
      }
      const applyRowDelete = async () => {
        const row = pendingDelete
        setPendingDelete(null)
        if (!row || busy) return
        if (row.id === base.currentId) {
          setNotice(t('manage.locked'))
          return
        }
        setBusy(true)
        setNotice('')
        try {
          const result = await relayCall('/purge', { ids: [row.id] })
          if (!result || result.ok !== true) {
            const first = result && Array.isArray(result.failed) && result.failed[0]
            throw new Error((first && first.reason) || (result && result.error) || 'delete failed')
          }
          const purged = Array.isArray(result.purged) && result.purged.length > 0 ? result.purged : [row.id]
          for (const id of purged) trashedIds.add(bareSessionId(id))
          setNotice(t('manage.purged', { n: String(purged.length) }))
          loadDiskIds().then(() => setTick((value) => value + 1), () => {})
        } catch (error) {
          const reason = (error && error.message) || String(error)
          console.warn('[workspace-session-filter] delete failed for', row.id, reason)
          setNotice(t('manage.failed', { error: reason }))
        } finally {
          setBusy(false)
        }
      }
      /* Deleting for good is archived-only: the trash route stays open for
       * everything else, because it can be undone. */
      const purgeBlocked = picked.size > 0 && [...picked].some((id) => !base.archivedIds.has(id))
      const filtered = statusFilter !== 'all' || range !== null || workspaceFilter !== ''

      const toolbar = managing
        ? h('div', { className: 'dwsf-manageBar' },
            h('input', {
              className: 'dwsf-search',
              type: 'search',
              value: query,
              placeholder: t('manage.search'),
              'aria-label': t('manage.search'),
              onChange: (event) => setQuery(event.target.value),
            }),
            h('span', { className: 'dwsf-manageCount' }, t('manage.picked', { n: String(picked.size) })),
            h('button', {
              type: 'button', className: 'dwsf-btn dwsf-btnGhost',
              onClick: toggleAll,
            }, allPicked ? t('manage.clear') : t('manage.selectAll')),
            h('span', { className: 'dwsf-spacer' }),
            h('button', {
              type: 'button', className: 'dwsf-btn dwsf-btnGhost', disabled: picked.size === 0 || busy,
              onClick: () => shiftArchive([...picked].filter((id) => id !== base.currentId), true),
            }, t('manage.archive')),
            h('button', {
              type: 'button', className: 'dwsf-btn dwsf-btnGhost', disabled: picked.size === 0 || busy,
              onClick: () => shiftArchive([...picked].filter((id) => id !== base.currentId), false),
            }, t('manage.unarchive')),
            h('button', {
              type: 'button', className: 'dwsf-btn dwsf-btnGhost', disabled: picked.size === 0 || busy,
              onClick: runExport,
            }, t('manage.export')),
            h('button', {
              type: 'button', className: 'dwsf-btn dwsf-btnDanger', disabled: picked.size === 0 || busy,
              onClick: () => setConfirming('trash'),
            }, t('manage.trash')),
            h('button', {
              type: 'button', className: 'dwsf-btn dwsf-btnDanger',
              disabled: picked.size === 0 || busy || purgeBlocked,
              title: purgeBlocked ? t('manage.purgeGuard') : undefined,
              /* A disabled button fires no click in a browser, but the guard
               * lives here as well so the rule cannot be bypassed. */
              onClick: () => { if (picked.size > 0 && !busy && !purgeBlocked) setConfirming('purge') },
            }, t('manage.purge'))
          )
        : null

      const purgeMode = confirming === 'purge'
      const dialog = confirming
        ? h('div', { className: 'dwsf-modalBackdrop', role: 'presentation' },
            h('div', {
              className: 'dwsf-modal', role: 'dialog', 'aria-modal': 'true',
              'aria-label': purgeMode ? t('manage.purgeTitle') : t('manage.confirmTitle'),
            },
              h('div', { className: 'dwsf-modalTitle' }, purgeMode ? t('manage.purgeTitle') : t('manage.confirmTitle')),
              h('div', { className: 'dwsf-modalBody' },
                purgeMode
                  ? t('manage.purgeBody', { n: String(targetCount) })
                  : t('manage.confirmBody', { n: String(targetCount) })),
              h('label', { className: 'dwsf-confirmAsk' },
                h('input', {
                  type: 'checkbox',
                  checked: understood,
                  onChange: (event) => setUnderstood(event.target.checked),
                }),
                h('span', null, purgeMode ? t('manage.purgeAsk') : t('manage.confirmCheck'))
              ),
              h('div', { className: 'dwsf-modalActions' },
                h('button', {
                  type: 'button', className: 'dwsf-btn dwsf-btnGhost',
                  onClick: () => { setConfirming(null); setUnderstood(false); setRowTarget(null) },
                }, t('manage.confirmCancel')),
                h('button', {
                  type: 'button', className: 'dwsf-btn dwsf-btnDanger',
                  disabled: !understood || targetCount === 0,
                  onClick: purgeMode ? runPurge : runTrash,
                }, purgeMode ? t('manage.purgeOk') : t('manage.confirmOk'))
              )
            )
          )
        : null

      const rowDialog = pendingDelete
        ? h('div', {
            className: 'dwsf-modalBackdrop', role: 'presentation',
            onClick: () => setPendingDelete(null),
          },
            h('div', {
              className: 'dwsf-modal', role: 'dialog', 'aria-modal': 'true',
              'aria-label': t('action.deleteTitle'), onClick: (event) => event.stopPropagation(),
            },
              h('div', { className: 'dwsf-modalTitle' }, t('action.deleteTitle')),
              h('div', { className: 'dwsf-modalBody' }, pendingDelete.title),
              h('div', { className: 'dwsf-modalBody' }, t('action.deleteBody')),
              h('div', { className: 'dwsf-modalActions' },
                h('button', {
                  type: 'button', className: 'dwsf-btn dwsf-btnGhost', autoFocus: true,
                  onClick: () => setPendingDelete(null),
                }, t('manage.confirmCancel')),
                h('button', {
                  type: 'button', className: 'dwsf-btn dwsf-btnDanger', onClick: applyRowDelete,
                }, t('action.deleteConfirm'))
              )
            )
          )
        : null

      return h('div', { className: 'dwsf-page', 'data-full': sideFull ? 'true' : 'false' },
        h('div', { className: 'dwsf-scroll' },
          h('div', { className: 'dwsf-content' },
            h('header', { className: 'dwsf-heading' },
              h('h1', { tabIndex: -1 }, t('panel.title')),
              h('span', { className: 'dwsf-headingMeta' },
                t('panel.summary', { n: view.total, w: base.workspaceTotal })),
              h('span', { className: 'dwsf-headingHint' }, t('manage.hint'))
            ),
            toolbar,
            h('div', { className: 'dwsf-filters', role: 'group', 'aria-label': t('filter.aria') },
              h('div', { className: 'dwsf-fgroup', 'data-group': 'status', role: 'group', 'aria-label': t('filter.groupStatus') },
                h(FilterTab, {
                  label: t('filter.all'), count: base.counts.all, active: statusFilter === 'all',
                  title: t('filter.hint.all'),
                  onClick: () => setStatusFilter('all'),
                }),
                h(FilterTab, {
                  label: t('filter.favorite'), count: base.counts.favorite, active: statusFilter === 'favorite',
                  title: t('filter.hint.favorite'),
                  onClick: () => setStatusFilter(statusFilter === 'favorite' ? 'all' : 'favorite'),
                }),
                h(FilterTab, {
                  label: t('show.archived'), count: base.counts.archived, active: statusFilter === 'archived',
                  title: t('filter.hint.archived'),
                  onClick: () => setStatusFilter(statusFilter === 'archived' ? 'all' : 'archived'),
                })
              ),
              h('div', { className: 'dwsf-fgroup', 'data-group': 'scope', role: 'group', 'aria-label': t('filter.groupScope') },
                h('button', {
                  type: 'button',
                  className: 'dwsf-selectBtn',
                  'data-active': grouping ? 'true' : 'false',
                  'aria-pressed': grouping ? 'true' : 'false',
                  title: t('filter.groupingHint'),
                  onClick: () => setGrouping((value) => !value),
                },
                  h('span', null, t('filter.grouping'))
                ),
                h('select', {
                  className: 'dwsf-select',
                  'aria-label': t('filter.workspace'),
                  title: t('filter.workspaceHint'),
                  value: workspaceFilter,
                  onChange: (event) => { setWorkspaceFilter(event.target.value); setPicked(new Set()) },
                },
                  h('option', { value: '' }, t('filter.allWorkspaces')),
                  base.workspaceOptions.map((option) => h('option', { key: option.value, value: option.value }, option.label)),
                  h('option', { value: '__ungrouped__' }, t('filter.ungrouped'))
                ),
                h(RangeMenu, {
                  t,
                  value: range,
                  onChange: setRange,
                })
              ),
              h('div', { className: 'dwsf-fgroup', 'data-group': 'batch', role: 'group', 'aria-label': t('filter.groupBatch') },
                h('button', {
                  type: 'button',
                  className: 'dwsf-selectBtn',
                  'data-active': managing ? 'true' : 'false',
                  'aria-pressed': managing ? 'true' : 'false',
                  onClick: () => (managing ? leaveManaging() : setManaging(true)),
                },
                  h(TrashGlyph, { size: 14 }),
                  h('span', null, managing ? t('manage.close') : t('manage.open'))
                ),
                h('button', {
                  type: 'button',
                  className: 'dwsf-selectBtn',
                  'data-active': digests ? 'true' : 'false',
                  'aria-pressed': digests ? 'true' : 'false',
                  onClick: () => (digests ? closeDigests() : openDigests()),
                },
                  h(DocGlyph, { size: 14 }),
                  h('span', null, t('manage.digests'))
                )
              ),
              h('span', { className: 'dwsf-spacer' }),
              filtered
                ? h('button', {
                    type: 'button',
                    className: 'dwsf-reset',
                    onClick: () => {
                      setStatusFilter('all')
                      setRange(null)
                      setWorkspaceFilter('')
                    },
                  }, t('filter.reset'))
                : null
            ),
            notice !== ''
              ? h('div', { className: 'dwsf-notice', role: 'status' },
                  h('span', { className: 'dwsf-noticeText' }, notice),
                  digest && digest.name
                    ? h('button', {
                        type: 'button',
                        className: 'dwsf-link',
                        onClick: () => { if (!digests) openDigests(); openDigest(digest.name) },
                      }, t('manage.preview'))
                    : null
                )
              : null,
            view.loading
              ? h('div', { className: 'dwsf-empty' }, h('div', null, t('empty.loading')))
              : view.total === 0 && needle !== ''
                ? h('div', { className: 'dwsf-empty' }, h('div', null, t('manage.empty')))
                : [
                    h(TableHeader, {
                      key: 'head',
                      t,
                      sortKey,
                      sortDir,
                      onToggleSort: toggleSort,
                      showActions: true,
                    }),
                    h(Groups, {
                      key: 'rows',
                      columns: true,
                      view, t, now, onOpen, managing, picked, onToggle: toggle, onFavorite,
                      workspaceFilter,
                      onFilterWorkspace: toggleWorkspace,
                      onDigest: digestOne,
                      onArchive: (row) => shiftArchive([row.id], true),
                      onUnarchive: (row) => shiftArchive([row.id], false),
                      onDelete: onRowDelete,
                    }),
                  ],
            dialog,
            rowDialog
          )
        ),
        digests && sideFull !== true
          ? h('div', {
              className: 'dwsf-resizer',
              role: 'separator',
              'aria-orientation': 'vertical',
              'aria-label': t('manage.resize'),
              title: t('manage.resize'),
              onPointerDown: (event) => beginSideResize(event, sideWidth || 340, setSideWidth),
            })
          : null,
        digests
          ? h(DigestSidePanel, {
              t,
              digests,
              digest,
              full: sideFull,
              width: sideWidth,
              onToggleFull: () => setSideFull((value) => !value),
              onOpen: openDigest,
              onClear: () => { setSideFull(false); setDigest(null) },
              onRefresh: openDigests,
              folder: digestDir,
              onClose: () => { setSideFull(false); closeDigests() },
            })
          : null
      )
    }

    /** Markdown → a small, readable tree. Only what the digest writer emits. */
    function renderDigest(text) {
      const source = String(text || '')
      const lines = source.split('\n')
      const inline = (value) => {
        const parts = []
        const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g
        let last = 0
        let match = pattern.exec(value)
        let key = 0
        while (match) {
          if (match.index > last) parts.push(value.slice(last, match.index))
          const token = match[0]
          if (token.startsWith('**')) parts.push(h('strong', { key: `b${key++}` }, token.slice(2, -2)))
          else parts.push(h('code', { key: `c${key++}` }, token.slice(1, -1)))
          last = match.index + token.length
          match = pattern.exec(value)
        }
        if (last < value.length) parts.push(value.slice(last))
        return parts
      }
      const cells = (line) => line.replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim())
      const out = []
      let index = 0
      let key = 0
      while (index < lines.length) {
        const line = lines[index]
        if (/^```/.test(line)) {
          const body = []
          index += 1
          while (index < lines.length && !/^```/.test(lines[index])) { body.push(lines[index]); index += 1 }
          index += 1
          out.push(h('pre', { key: `pre${key++}`, className: 'dwsf-pre' }, body.join('\n')))
          continue
        }
        if (/^#{1,3}\s/.test(line)) {
          const level = /^#/.test(line) ? line.match(/^#{1,3}/)[0].length : 1
          const tag = level === 1 ? 'h1' : level === 2 ? 'h2' : 'h3'
          out.push(h(tag, { key: `h${key++}`, className: `dwsf-mdh dwsf-mdh${level}` }, inline(line.replace(/^#{1,3}\s/, ''))))
          index += 1
          continue
        }
        if (/^\|/.test(line)) {
          const tableRows = []
          while (index < lines.length && /^\|/.test(lines[index])) { tableRows.push(lines[index]); index += 1 }
          const head = cells(tableRows[0])
          const bodyRows = tableRows.slice(1).filter((row) => !/^\|[\s:|-]+\|?$/.test(row)).map(cells)
          out.push(h('table', { key: `t${key++}`, className: 'dwsf-table' },
            h('thead', null, h('tr', null, head.map((cell, cellIndex) => h('th', { key: `th${cellIndex}` }, inline(cell))))),
            h('tbody', null, bodyRows.map((row, rowIndex) => h('tr', { key: `tr${rowIndex}` },
              row.map((cell, cellIndex) => h('td', { key: `td${cellIndex}` }, inline(cell))))))
          ))
          continue
        }
        if (/^[-*]\s/.test(line)) {
          const items = []
          while (index < lines.length && /^[-*]\s/.test(lines[index])) {
            items.push(h('li', { key: `li${key++}` }, inline(lines[index].replace(/^[-*]\s/, ''))))
            index += 1
          }
          out.push(h('ul', { key: `ul${key++}`, className: 'dwsf-ul' }, items))
          continue
        }
        if (line.trim() === '') { index += 1; continue }
        const paragraph = []
        while (index < lines.length && lines[index].trim() !== '' && !/^(#{1,3}\s|\||[-*]\s|```)/.test(lines[index])) {
          paragraph.push(lines[index])
          index += 1
        }
        out.push(h('p', { key: `p${key++}`, className: 'dwsf-mdp' }, inline(paragraph.join(' '))))
      }
      return out
    }

    /* The Markdown digests already written for this profile, docked as a column so the
     * session list stays visible beside them. */
    function ExpandGlyph({ size = 15 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true',
      },
        h('path', { d: 'M6.2 2.6H2.6v3.6', stroke: 'currentColor', 'stroke-width': 1.3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
        h('path', { d: 'M2.6 2.6l3.9 3.9', stroke: 'currentColor', 'stroke-width': 1.3, 'stroke-linecap': 'round' }),
        h('path', { d: 'M9.8 13.4h3.6V9.8', stroke: 'currentColor', 'stroke-width': 1.3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
        h('path', { d: 'M13.4 13.4l-3.9-3.9', stroke: 'currentColor', 'stroke-width': 1.3, 'stroke-linecap': 'round' })
      )
    }

    function CollapseGlyph({ size = 15 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true',
      },
        h('path', { d: 'M2.6 6.4h3.8V2.6', stroke: 'currentColor', 'stroke-width': 1.3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
        h('path', { d: 'M2.6 2.6l4 4', stroke: 'currentColor', 'stroke-width': 1.3, 'stroke-linecap': 'round' }),
        h('path', { d: 'M13.4 9.6H9.6v3.8', stroke: 'currentColor', 'stroke-width': 1.3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
        h('path', { d: 'M13.4 13.4l-4-4', stroke: 'currentColor', 'stroke-width': 1.3, 'stroke-linecap': 'round' })
      )
    }

    /**
     * Starts a horizontal drag on the divider. The digest column is measured
     * first so the first move does not jump when no explicit width was stored.
     */
    function beginSideResize(event, fallbackWidth, onChange) {
      event.preventDefault()
      const startX = event.clientX
      const host = event.currentTarget.parentElement
      const aside = host ? host.querySelector('.dwsf-side') : null
      const startWidth = aside ? aside.getBoundingClientRect().width : fallbackWidth
      const move = (moveEvent) => {
        const widest = Math.max(320, Math.min(760, window.innerWidth - 360))
        const next = Math.round(Math.max(240, Math.min(widest, startWidth + (startX - moveEvent.clientX))))
        onChange(next)
      }
      const stop = () => {
        document.removeEventListener('pointermove', move)
        document.removeEventListener('pointerup', stop)
        document.removeEventListener('pointercancel', stop)
        document.body.style.cursor = ''
        document.body.style.userSelect = ''
      }
      document.body.style.cursor = 'col-resize'
      document.body.style.userSelect = 'none'
      document.addEventListener('pointermove', move)
      document.addEventListener('pointerup', stop)
      document.addEventListener('pointercancel', stop)
    }

    function DigestSidePanel(props) {
      const t = props.t
      const state = props.digests || {}
      const selected = props.digest
      const items = state.items || []
      const list = state.error
        ? h('div', { className: 'dwsf-sideEmpty' }, t('manage.failed', { error: state.error }))
        : state.loading === true
          ? h('div', { className: 'dwsf-sideEmpty' }, t('manage.digestsLoading'))
          : items.length === 0
            ? h('div', { className: 'dwsf-sideEmpty' }, t('manage.digestsEmpty'))
            : h('div', { className: 'dwsf-digestList' }, items.map((item) => h('button', {
                key: item.name,
                type: 'button',
                className: 'dwsf-digestRow',
                'data-active': selected && selected.name === item.name ? 'true' : 'false',
                onClick: () => props.onOpen(item.name),
              },
                h(DocGlyph, { size: 15 }),
                h('span', { className: 'dwsf-digestName' }, item.name),
                h('span', { className: 'dwsf-digestMeta' }, t('manage.digestMeta', {
                  size: `${Math.max(1, Math.round((item.size || 0) / 1024))} KB`,
                  time: clockOf(item.mtime),
                }))
              )))
      const body = selected
        ? h('div', { className: 'dwsf-sideBody' },
            h('div', { className: 'dwsf-previewPath' }, selected.name),
            selected.error
              ? h('div', { className: 'dwsf-sideEmpty' }, t('manage.previewFailed', { error: selected.error }))
              : selected.text === undefined
                ? h('div', { className: 'dwsf-sideEmpty' }, t('manage.previewLoading'))
                : h('div', { className: 'dwsf-previewBody' }, renderDigest(selected.text))
          )
        : h('div', { className: 'dwsf-sideBody' },
            h('div', { className: 'dwsf-sideHint' }, t('manage.digestsHint')),
            state.folder
              ? h('div', { className: 'dwsf-sideFolder', title: state.folder }, t('manage.digestsDir', { path: state.folder }))
              : null,
            list
          )
      const wide = typeof props.width === 'number' && props.width > 0
      return h('aside', {
        className: 'dwsf-side',
        'aria-label': t('manage.digestsTitle'),
        style: wide && props.full !== true ? { flexBasis: `${props.width}px` } : undefined,
      },
        h('div', { className: 'dwsf-sideHead' },
          h('div', { className: 'dwsf-sideTitle' }, selected ? t('manage.previewTitle') : t('manage.digestsTitle')),
          h('span', { className: 'dwsf-spacer' }),
          selected
            ? h('button', { type: 'button', className: 'dwsf-link', onClick: props.onClear }, t('manage.digestsBack'))
            : null,
          h('button', {
            type: 'button',
            className: 'dwsf-iconBtn',
            'aria-pressed': props.full ? 'true' : 'false',
            'aria-label': props.full ? t('manage.restore') : t('manage.full'),
            title: props.full ? t('manage.restore') : t('manage.full'),
            onClick: props.onToggleFull,
          }, props.full ? h(CollapseGlyph, { size: 15 }) : h(ExpandGlyph, { size: 15 })),
          h('button', { type: 'button', className: 'dwsf-link', onClick: props.onRefresh }, t('manage.digestsRefresh')),
          h('button', {
            type: 'button', className: 'dwsf-link', onClick: props.onClose, 'aria-label': t('manage.digestsClose'), title: t('manage.digestsClose'),
          }, '×')
        ),
        body
      )
    }

    /**
     * Entry point for the `main` slot: verifies the standard snapshot props are
     * present before the child calls them as hooks, and keeps any render failure
     * inside a boundary so the main column never goes blank.
     */
    function PanelRoot(props) {
      const t = props.t
      const ready = typeof props.useSessions === 'function'
        && typeof props.useWorkspaces === 'function'
        && typeof props.useSessionStatus === 'function'
      if (!ready) {
        console.error('[workspace-session-filter] snapshot hooks are unavailable on the main slot', props)
        return h(PanelBoundary, { t },
          h('div', { className: 'dwsf-page' },
            h('div', { className: 'dwsf-scroll' },
              h('div', { className: 'dwsf-content' },
                h('div', { className: 'dwsf-empty' },
                  h('div', { className: 'dwsf-emptyTitle' }, t('empty.title')),
                  h('div', { className: 'dwsf-emptyHint' }, t('empty.hint'))
                )
              )
            )
          )
        )
      }
      return h(PanelBoundary, { t }, h(SessionFilterPage, props))
    }

    /* ------------------------------------------------------------------ *
     * DeepSeek service status
     *
     * status.deepseek.com answers without CORS headers, and a bundle's Client
     * half cannot call its own Host half, so index.js publishes the parsed
     * feed on a loopback port and this dot polls it. When the relay is absent
     * the dot stays grey instead of claiming "operational".
     * ------------------------------------------------------------------ */
    const STATUS_PORTS = [47100, 47101, 47102, 47103, 47104, 47105]
    const STATUS_POLL_MS = 60_000
    /* A cold relay may still be fetching the feed, so allow a slow first answer. */
    /* Stamped by hand so a screenshot tells us which copy of the module is live. */
    const CLIENT_BUILD = '2026-11-19 10:12'
    const STATUS_TIMEOUT_MS = 6_000
    const STATUS_RETRY_MS = 3_000
    let statusPort = null

    /* Several DSH processes can run at once (the desktop app plus `dsh web`),
     * each with its own relay and its own data home. Pick the relay that knows
     * the session this window has open instead of trusting the first port that
     * answers. */
    let relayTries = 0

    async function pickRelay(preferredIds) {
      if (typeof fetch !== 'function') return null
      if (statusPort !== null) return statusPort
      if (relayTries >= 3) return statusPort
      relayTries += 1
      const wanted = new Set((preferredIds || []).map(bareSessionId).filter((id) => id !== ''))
      let fallback = null
      for (const port of STATUS_PORTS) {
        const controller = typeof AbortController === 'function' ? new AbortController() : null
        const timer = controller ? setTimeout(() => controller.abort(), 1500) : null
        try {
          const response = await fetch(`http://127.0.0.1:${port}/sessions`, controller
            ? { signal: controller.signal, cache: 'no-store' }
            : { cache: 'no-store' })
          if (timer) clearTimeout(timer)
          if (!response || !response.ok) continue
          const data = await response.json()
          if (fallback === null) fallback = port
          if (!data || data.ok === false || !Array.isArray(data.ids)) continue
          if (wanted.size === 0) {
            statusPort = port
            return port
          }
          for (const id of data.ids) {
            if (wanted.has(bareSessionId(id))) {
              statusPort = port
              return port
            }
          }
        } catch (error) {
          if (timer) clearTimeout(timer)
        }
      }
      statusPort = fallback
      return fallback
    }

    async function relayGet(path) {
      if (typeof fetch !== 'function') throw new Error('fetch unavailable')
      const ports = statusPort === null ? STATUS_PORTS : [statusPort, ...STATUS_PORTS.filter((port) => port !== statusPort)]
      let lastError = null
      for (const port of ports) {
        try {
          const response = await fetch(`http://127.0.0.1:${port}${path}`, { cache: 'no-store' })
          if (!response || !response.ok) {
            attempts.push(`${port}:${response ? response.status : 'unreachable'}`)
            lastError = new Error(`relay ${response ? response.status : 'unreachable'}`)
            continue
          }
          const data = await response.json()
          if (data && typeof data === 'object') {
            if (statusPort === null) statusPort = port
            return data
          }
        } catch (error) {
          lastError = error
        }
      }
      throw lastError || new Error('relay unavailable')
    }

    /* The Host catalog keeps a trashed session until it rescans; ask the relay
     * which ids still exist on disk so the list stops showing them at once. */
    /* Host ids carry the `session-` prefix; directory names do not. Compare bare uuids. */
    function bareSessionId(id) {
      return String(id).replace(/^session-/, '')
    }

    async function loadDiskIds() {
      const requestedAt = Date.now()
      try {
        const data = await relayGet('/sessions')
        if (data && data.ok !== false && Array.isArray(data.ids)) {
          const ids = data.ids.map(bareSessionId).filter((id) => id !== '')
          diskIds = new Set(ids)
          diskIdsAt = requestedAt
          return diskIds
        }
      } catch (error) { /* relay not up yet: leave the list as the Host reports it */ }
      return null
    }

    async function relayCall(path, payload) {
      if (typeof fetch !== 'function') throw new Error('fetch unavailable')
      const ports = statusPort === null ? STATUS_PORTS : [statusPort, ...STATUS_PORTS.filter((port) => port !== statusPort)]
      let lastError = null
      const attempts = []
      for (const port of ports) {
        try {
          const response = await fetch(`http://127.0.0.1:${port}${path}`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-dsh-relay': '1' },
            body: JSON.stringify(payload || {}),
            cache: 'no-store',
          })
          if (!response || !response.ok) {
            lastError = new Error(`relay ${response ? response.status : 'unreachable'}`)
            continue
          }
          const data = await response.json()
          if (data && typeof data === 'object') {
            statusPort = port
            return data
          }
        } catch (error) {
          attempts.push(`${port}:${(error && error.message) || 'failed'}`)
          lastError = error
        }
      }
      console.warn('[workspace-session-filter] POST ' + path + ' failed:', attempts.join(' '))
      throw lastError || new Error('relay unavailable')
    }

    /* Probe every sibling port at once. Walking them one by one burns the whole
       timeout on each dead port, so a restart that moved the relay would leave the
       dot grey for half a minute before anything could show up. */
    async function probeRelay() {
      if (typeof fetch !== 'function') return null
      const attempts = STATUS_PORTS.map((port) => {
        const controller = typeof AbortController === 'function' ? new AbortController() : null
        const timer = controller ? setTimeout(() => controller.abort(), 1_200) : null
        const options = controller ? { signal: controller.signal, cache: 'no-store' } : { cache: 'no-store' }
        return fetch(`http://127.0.0.1:${port}/health`, options)
          .then((response) => (response && response.ok ? port : null))
          .catch(() => null)
          .finally(() => { if (timer) clearTimeout(timer) })
      })
      const found = await Promise.all(attempts)
      const hit = found.filter((port) => port !== null)
      return hit.length > 0 ? hit[0] : null
    }

    async function requestStatus(port, force) {
      const controller = typeof AbortController === 'function' ? new AbortController() : null
      /* A forced refresh waits for the relay's own fetch, so give it more room. */
      const budget = force ? STATUS_TIMEOUT_MS * 2 : STATUS_TIMEOUT_MS
      const timer = controller ? setTimeout(() => controller.abort(), budget) : null
      const options = controller ? { signal: controller.signal, cache: 'no-store' } : { cache: 'no-store' }
      try {
        const response = await fetch(`http://127.0.0.1:${port}/status${force ? '?refresh=1' : ''}`, options)
        if (timer) clearTimeout(timer)
        if (!response || !response.ok) {
          relayError = `HTTP ${response ? response.status : 'no response'} on 127.0.0.1:${port}`
          return null
        }
        const data = await response.json()
        return data && typeof data === 'object' ? data : null
      } catch (error) {
        if (timer) clearTimeout(timer)
        relayError = `${error && error.name ? error.name : 'Error'}: ${error && error.message ? error.message : String(error)}`
        return null
      }
    }

    /* A relay left behind by an older copy of this plugin answers on its own port too,
       but its payload predates `pending` / `lastSuccess` / `fails`. Prefer the relay that
       speaks the current shape, otherwise the card can only say "never refreshed". */
    function relayContract(data) {
      if (!data || typeof data !== 'object') return 0
      if (typeof data.fails === 'number' || 'lastSuccess' in data || 'pending' in data) return 2
      return 1
    }

    let staleRelayRetryAt = 0
    /* Last transport failure, surfaced in the card: without it a grey dot gives a
       human nothing to act on ("Failed to fetch" at least names the layer). */
    let relayError = ''

    async function findCurrentRelay(avoid) {
      const ports = STATUS_PORTS.filter((port) => port !== avoid)
      let fallback = null
      for (const port of ports) {
        const data = await requestStatus(port, false)
        if (!data) continue
        if (relayContract(data) >= 2) {
          statusPort = port
          return data
        }
        if (fallback === null) fallback = data
      }
      return fallback
    }

    /* Insurance for a window whose fetch to loopback is blocked by the browser
       (CORS/PNA quirks in some Electron builds): a <script> tag is not subject to
       CORS, and the relay answers /status.js with `window.__dshWsfStatus = {...}`. */
    function loadStatusScript(port) {
      return new Promise((resolve) => {
        if (typeof document === 'undefined' || !document.head) {
          resolve(null)
          return
        }
        const key = '__dshWsfStatus'
        const script = document.createElement('script')
        let settled = false
        const finish = (value) => {
          if (settled) return
          settled = true
          script.remove()
          try { delete window[key] } catch (error) { /* non-configurable: ignore */ }
          resolve(value && typeof value === 'object' ? value : null)
        }
        script.async = true
        script.src = `http://127.0.0.1:${port}/status.js?t=${Date.now()}`
        script.onload = () => finish(window[key])
        script.onerror = () => finish(null)
        setTimeout(() => finish(null), 4_000)
        document.head.appendChild(script)
      })
    }

    async function readStatusByScript() {
      for (const port of STATUS_PORTS) {
        const data = await loadStatusScript(port)
        if (data) {
          statusPort = port
          return data
        }
      }
      return null
    }

    async function readServiceStatus(force) {
      if (typeof fetch !== 'function') return null
      if (statusPort !== null) {
        const data = await requestStatus(statusPort, force)
        /* Only a stale relay when a fresher one may exist: switch, but never block the
           card while doing it. Retry the wider scan at most every five minutes. */
        if (data && relayContract(data) >= 2) return data
        if (data && Date.now() >= staleRelayRetryAt) {
          staleRelayRetryAt = Date.now() + 300_000
          const better = await findCurrentRelay(statusPort)
          if (better && relayContract(better) >= 2) return better
          return data
        }
        if (data) return data
        statusPort = null
        const viaScript = await readStatusByScript()
        if (viaScript) return viaScript
      }
      const found = await findCurrentRelay(null)
      if (found) return found
      const direct = await requestStatus(STATUS_PORTS[0], force)
      if (direct) return direct
      return readStatusByScript()
    }

    function useServiceStatus() {
      const [info, setInfo] = useState(null)
      const [gone, setGone] = useState(false)
      const [reason, setReason] = useState(null)
      const [refreshing, setRefreshing] = useState(false)
      const [why, setWhy] = useState('')
      useEffect(() => {
        let alive = true
        let timer = null
        const schedule = (delay) => {
          if (!alive) return
          timer = setTimeout(tick, delay)
        }
        const tick = () => {
          readServiceStatus().then((next) => {
            if (!alive) return
            if (next === null) {
              /* No relay answered: say so, and retry soon instead of in a minute. */
              setGone(true)
              setReason('relay')
              setWhy(relayError)
              schedule(STATUS_RETRY_MS)
              return
            }
            setGone(false)
            setInfo(next)
            setReason(next.pending ? null : (next.ok === false || next.state === 'unknown') ? 'feed' : null)
            schedule(next.pending ? STATUS_RETRY_MS : STATUS_POLL_MS)
          }, () => {
            if (!alive) return
            setGone(true)
            setReason('relay')
            schedule(STATUS_RETRY_MS)
          })
        }
        tick()
        return () => { alive = false; if (timer) clearTimeout(timer) }
      }, [])
      /* Manual refresh: ask the relay to fetch now and fold the answer in. */
      const refreshNow = () => {
        setRefreshing(true)
        readServiceStatus(true).then((next) => {
          setRefreshing(false)
          if (next === null) {
            setGone(true)
            setReason('relay')
            return
          }
          setGone(false)
          setReason(next.pending ? null : (next.ok === false || next.state === 'unknown') ? 'feed' : null)
          setInfo(next)
        }, () => {
          setRefreshing(false)
          setGone(true)
          setReason('relay')
        })
      }
      return { info, gone, reason, why, refreshNow, refreshing }
    }

    function clockOf(stamp) {
      const date = new Date(stamp)
      if (Number.isNaN(date.getTime())) return ''
      const pad = (value) => (value < 10 ? `0${value}` : String(value))
      return `${pad(date.getHours())}:${pad(date.getMinutes())}`
    }

    function dateOf(stamp) {
      const date = new Date(stamp)
      if (Number.isNaN(date.getTime())) return ''
      const pad = (value) => (value < 10 ? `0${value}` : String(value))
      return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
    }

    function incidentTone(status) {
      if (status === 'resolved' || status === 'postmortem') return 'ok'
      if (status === 'monitoring' || status === 'verifying' || status === 'scheduled' || status === 'maintenance') return 'degraded'
      if (status === 'investigating' || status === 'identified') return 'down'
      return 'unknown'
    }

    function incidentLabel(status, t) {
      return status === 'resolved' || status === 'postmortem' ? t('incident.resolved')
        : status === 'monitoring' || status === 'verifying' ? t('incident.monitoring')
          : status === 'identified' ? t('incident.identified')
            : status === 'investigating' ? t('incident.investigating')
              : status === 'scheduled' || status === 'maintenance' ? t('incident.maintenance')
                : status ? status : t('incident.unknown')
    }

    /** The three newest feed entries, resolved or not, as a compact list. */
    function recentIncidents(info, t) {
      const entries = info && Array.isArray(info.incidents) ? info.incidents.slice(0, 3) : []
      return h('div', { className: 'dwsf-statusRecent' },
        h('div', { className: 'dwsf-statusRecentHead' }, t('status.recent')),
        entries.length === 0
          ? h('div', { className: 'dwsf-statusMeta' }, t('status.recentNone'))
          : entries.map((entry, index) => {
            const updated = Date.parse(entry.updated || 0)
            return h('div', { key: index, className: 'dwsf-statusRecentRow' },
              h('span', {
                className: 'dwsf-statusRecentDot',
                'data-state': incidentTone(entry.status),
                'aria-hidden': 'true',
              }),
              h('span', { className: 'dwsf-statusRecentText' }, entry.title || entry.fullTitle || ''),
              h('span', { className: 'dwsf-statusRecentWhen' },
                `${incidentLabel(entry.status, t)}${Number.isFinite(updated) && updated > 0 ? ` · ${dateOf(updated)}` : ''}`)
            )
          })
      )
    }

    function shorten(text, limit) {
      const value = String(text || '').trim()
      return value.length > limit ? `${value.slice(0, limit - 1)}…` : value
    }

    function ServiceStatus(props) {
      const t = props.t
      const { info, gone, reason, why, refreshNow, refreshing } = useServiceStatus()
      const [hover, setHover] = useState(false)
      const [spot, setSpot] = useState(null)
      /**
       * The card floats above the button, so a plain mouseleave would unmount it
       * while the pointer crosses the gap — closing it before anyone can click the
       * refresh control inside. Hold it open for a moment instead.
       */
      const holdTimer = useRef(null)
      const keepOpen = (node) => {
        if (holdTimer.current) { clearTimeout(holdTimer.current); holdTimer.current = null }
        if (node) place(node)
        setHover(true)
      }
      const closeSoon = () => {
        if (holdTimer.current) clearTimeout(holdTimer.current)
        holdTimer.current = setTimeout(() => { holdTimer.current = null; setHover(false) }, 220)
      }
      useEffect(() => () => { if (holdTimer.current) clearTimeout(holdTimer.current) }, [])
      const state = gone || !info ? 'unknown' : info.pending ? 'checking' : (info.state || 'unknown')
      const stateLabel = state === 'ok' ? t('status.serviceOk')
        : state === 'degraded' ? t('status.serviceDegraded')
          : state === 'down' ? t('status.serviceDown')
            : state === 'checking' ? t('status.checking')
              : t('status.serviceUnknown')
      const name = `${t('status.service')} · ${stateLabel}`
      const open = () => {
        try { window.open('https://status.deepseek.com/', '_blank', 'noopener,noreferrer') } catch (error) { /* popup blocked */ }
      }
      /**
       * The status button sits at the far right of a narrow sidebar, so an
       * absolutely positioned card would grow past the window edge and get
       * clipped. Anchor it to the button in viewport coordinates and clamp it
       * inside the window instead.
       */
      const place = (node) => {
        if (!node || typeof window === 'undefined') return
        const rect = node.getBoundingClientRect()
        const width = Math.max(200, Math.min(320, window.innerWidth - 16))
        const left = Math.min(Math.max(rect.right - width, 8), window.innerWidth - width - 8)
        const bottom = Math.min(window.innerHeight - rect.top + 8, window.innerHeight - 16)
        setSpot({ left: Math.round(left), bottom: Math.round(bottom), width: Math.round(width) })
      }
      const card = hover && spot
        ? h('div', {
            className: 'dwsf-statusCard',
            role: 'tooltip',
            style: { left: `${spot.left}px`, bottom: `${spot.bottom}px`, width: `${spot.width}px` },
            onMouseEnter: () => keepOpen(),
            onMouseLeave: closeSoon,
          },
            h('div', { className: 'dwsf-statusHead' },
              h('span', { className: 'dwsf-statusDot', 'data-state': state, 'aria-hidden': 'true' }),
              h('span', { className: 'dwsf-statusName' }, name),
              h('button', {
                type: 'button',
                className: 'dwsf-statusRefresh',
                'data-busy': refreshing ? 'true' : 'false',
                title: t('status.refresh'),
                'aria-label': t('status.refresh'),
                onClick: (event) => { event.stopPropagation(); refreshNow() },
              }, h(RefreshGlyph, { size: 12 }))
            ),
            info ? (info.headline ? h('div', { className: 'dwsf-statusLine' }, info.headline) : null) : null,
            info && info.state !== 'ok' && info.detail
              ? h('div', { className: 'dwsf-statusLine' }, info.detail)
              : null,
            info ? null : h('div', { className: 'dwsf-statusLine' },
              reason === 'relay' ? t('status.reasonRelay')
                : reason === 'feed' ? t('status.reasonFeed')
                  : t('status.offline')),
            !info && why ? h('div', { className: 'dwsf-statusMeta dwsf-statusWarn' }, why) : null,
            info && info.pending ? h('div', { className: 'dwsf-statusLine' }, t('status.checking')) : null,
            info ? recentIncidents(info, t) : null,
            info
              ? h('div', { className: 'dwsf-statusMeta' },
                  refreshing ? t('status.refreshing')
                    : info.lastSuccess
                      ? `${t('status.lastOk', { t: clockOf(info.lastSuccess) })} · ${t('status.lastOkAgo', { n: Math.max(0, Math.round((Date.now() - info.lastSuccess) / 60000)) })}`
                      : t('status.lastOkNever'))
              : null,
            info && info.fails > 0
              ? h('div', { className: 'dwsf-statusMeta dwsf-statusWarn' }, t('status.fails', { n: info.fails }))
              : info && info.stale ? h('div', { className: 'dwsf-statusMeta' }, t('status.stale')) : null,
            h('div', { className: 'dwsf-statusMeta' }, 'dsh-workspace-session-filter \u00b7 ' + CLIENT_BUILD),
            h('div', { className: 'dwsf-statusMeta' }, t('status.pollNote')),
            h('div', { className: 'dwsf-statusMeta' }, t('status.openSite'))
          )
        : null
      return h('div', { className: 'dwsf-status' },
        h('button', {
          type: 'button',
          className: 'dwsf-statusButton',
          'data-state': state,
          'aria-label': name,
          'aria-describedby': undefined,
          title: name,
          onClick: open,
          onMouseEnter: (event) => keepOpen(event.currentTarget),
          onMouseLeave: closeSoon,
          onFocus: (event) => keepOpen(event.currentTarget),
          onBlur: closeSoon,
        },
          h('span', { className: 'dwsf-statusDot', 'data-state': state, 'aria-hidden': 'true' })
        ),
        card
      )
    }

    /**
     * The sidebar-foot filter bar. Two chips cover the states worth interrupting a
     * human for and expand a workspace-grouped popover upwards; a collapsed
     * sidebar gets one icon button with a combined badge instead.
     */
    function FooterBar(props) {
      const t = props.t
      const wide = props.wide !== false
      const [mode, setMode] = useState('running')
      const [open, setOpen] = useState(false)
      const [anchor, setAnchor] = useState(undefined)
      const rootRef = useRef(null)
      const recentConfig = useRecentConfig()
      const recentHint = t('recent.hint.' + recentConfig.key)
      const [, setTick] = useState(0)

      useEffect(() => {
        const timer = setInterval(() => setTick((value) => value + 1), 60000)
        return () => clearInterval(timer)
      }, [])

      const place = () => {
        const node = rootRef.current
        if (!node || typeof node.getBoundingClientRect !== 'function' || typeof window === 'undefined') {
          setAnchor({ left: 24, bottom: 120 })
          return
        }
        const rect = node.getBoundingClientRect()
        /* A zero rect means the bar is mounted but not laid out (a hidden copy, or a
           detached mount): anchor to the bottom-left corner instead of off-screen. */
        if (!rect.width && !rect.height) {
          setAnchor({ left: 24, bottom: 120, width: 320 })
          return
        }
        // A fixed popover is only clipped by the window itself, so clamp both edges:
        // anchored at a narrow rail or a right-docked sidebar, `left` alone can push
        // the right half of every row off-screen. React turns these numbers into px.
        const viewport = window.innerWidth
        const bottom = Math.round(wide
          ? window.innerHeight - rect.top + 8
          : window.innerHeight - rect.bottom)
        // The popover may cross the sidebar edge and float over the main column: take
        // the width that fits up to 360px, and only clamp the window's own edge.
        const preferred = wide ? rect.left : rect.right + 8
        const ceiling = Math.min(360, viewport - 16)
        const width = Math.round(Math.max(200, Math.min(ceiling, viewport - preferred - 8)))
        const left = Math.round(Math.min(Math.max(8, preferred), Math.max(8, viewport - width - 8)))
        setAnchor({ left, bottom, width })
      }

      useEffect(() => {
        if (!open) return undefined
        const onResize = () => place()
        window.addEventListener('resize', onResize)
        return () => window.removeEventListener('resize', onResize)
      }, [open, wide])

      useEffect(() => {
        if (!open) return undefined
        const onPointerDown = (event) => {
          const node = rootRef.current
          const target = event.target
          if (node && target && typeof node.contains === 'function' && node.contains(target)) return
          setOpen(false)
        }
        const onKeyDown = (event) => {
          if (event.key !== 'Escape' || event.defaultPrevented) return
          event.preventDefault()
          setOpen(false)
        }
        document.addEventListener('pointerdown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          document.removeEventListener('pointerdown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown, true)
        }
      }, [open])

      /* Some sidebar builds paint another footer entry (or a transparent hit layer)
         over the bar, so a chip can be visible yet never receive its own click. A
         capture-phase hit test on the chips' boxes keeps the bar usable regardless:
         it only acts when the real target is outside this entry. */
      useEffect(() => {
        if (typeof document === 'undefined') return undefined
        const onPointerDown = (event) => {
          const node = rootRef.current
          if (!node || typeof node.querySelectorAll !== 'function') return
          const target = event.target
          if (target && typeof node.contains === 'function' && node.contains(target)) return
          const chips = node.querySelectorAll('[data-filter]')
          for (let index = 0; index < chips.length; index += 1) {
            const rect = chips[index].getBoundingClientRect()
            if (rect.width <= 0 || rect.height <= 0) continue
            if (event.clientX < rect.left || event.clientX > rect.right) continue
            if (event.clientY < rect.top || event.clientY > rect.bottom) continue
            event.preventDefault()
            event.stopPropagation()
            openWith(chips[index].getAttribute('data-filter'))
            return
          }
        }
        document.addEventListener('pointerdown', onPointerDown, true)
        return () => document.removeEventListener('pointerdown', onPointerDown, true)
      }, [open, mode])

      const openWith = (nextMode) => {
        if (open && mode === nextMode) {
          setOpen(false)
          return
        }
        setMode(nextMode)
        place()
        setOpen(true)
      }

      const toggle = () => {
        if (open) {
          setOpen(false)
          return
        }
        place()
        setOpen(true)
      }

      const now = Date.now()
      /* The popover reads like a small list, not a table: one heading per
       * workspace, two lines per session. */
      const view = deriveView(props, mode, null, now, undefined, recentConfig, '', undefined, true)
      const onOpen = (sessionId) => {
        markSeen(sessionId, Date.now())
        setOpen(false)
        props.onOpen(sessionId)
      }

      const chip = (key, label, count, hint) => h('button', {
        key,
        type: 'button',
        className: 'dwsf-footChip',
        'data-filter': key,
        title: hint,
        /* Highlight only while its popover is open: a chip that stays tinted
         * reads as "this filter is applied" even when nothing is filtered. */
        'data-active': open && mode === key ? 'true' : 'false',
        'aria-pressed': open && mode === key ? 'true' : 'false',
        'aria-label': count > 0 ? `${label} \u00b7 ${count}` : label,
        onClick: () => openWith(key),
      },
        h('span', { className: 'dwsf-footChipLabel' }, label),
        count > 0 ? h('span', { className: 'dwsf-footChipCount' }, String(count)) : null
      )

      const filters = h('div', { className: 'dwsf-footChips', role: 'group', 'aria-label': t('filter.aria') },
        chip('running', t('filter.running'), view.counts.running, t('filter.hint.running')),
        chip('awaiting', t('filter.awaitingShort'), view.counts.awaiting, t('filter.hint.awaiting')),
        chip('unread', t('filter.unread'), view.counts.unread, t('filter.hint.unread')),
        chip('recent', t('recent.' + recentConfig.key), view.counts.recent, recentHint)
      )

      const popover = open && anchor !== undefined
        ? h('section', {
            className: 'dwsf-pop',
            style: anchor,
            role: 'dialog',
            'aria-label': t('panel.label'),
          },
            h('header', { className: 'dwsf-popHead' },
              h('span', { className: 'dwsf-popTitle' }, t('panel.label')),
              h('span', { className: 'dwsf-popCount' },
                t('panel.summary', { n: view.total, w: view.workspaceTotal }))
            ),
            wide ? null : h('div', { className: 'dwsf-popFilters' }, filters),
            h('div', { className: 'dwsf-popBody' },
              view.loading
                ? h('div', { className: 'dwsf-empty' }, h('div', null, t('empty.loading')))
                : h(Groups, { view, t, now, onOpen, stacked: true })
            ),
            h('div', { className: 'dwsf-popFoot' },
              h('button', {
                type: 'button',
                className: 'dwsf-link',
                title: t('settings.openSettingsHint'),
                onClick: () => {
                  setOpen(false)
                  if (typeof props.onOpenSettings === 'function') props.onOpenSettings()
                },
              }, t('settings.openSettings')),
              h('button', {
                type: 'button',
                className: 'dwsf-link',
                title: t('settings.openLink'),
                onClick: () => {
                  setOpen(false)
                  if (typeof props.onOpenPanel === 'function') props.onOpenPanel()
                },
              }, t('settings.openLink'))
            )
          )
        : null

      if (!wide) {
        const waiting = view.counts.running + view.counts.awaiting + view.counts.unread
        return h('div', { ref: rootRef, className: 'dwsf-footRail' },
          popover,
          h('button', {
            type: 'button',
            className: 'dwsf-footRailButton',
            'data-active': open ? 'true' : 'false',
            'aria-expanded': open ? 'true' : 'false',
            'aria-label': t('panel.label'),
            title: t('panel.label'),
            onClick: toggle,
          },
            h(PanelGlyph, { size: 18, active: open }),
            waiting > 0 ? h('span', { className: 'dwsf-footBadge', 'aria-hidden': 'true' }, String(waiting)) : null
          )
        )
      }

      return h('div', { ref: rootRef, className: 'dwsf-foot' }, popover, filters, h(ServiceStatus, { t }))
    }

    /**
     * The plugin's settings, shown only on its page in the plugin manager's
     * detail view.
     */

    function SettingsPage(props) {
      const t = props.t
      const [dir, setDir] = useState(() => readDigestDir())
      const [saved, setSaved] = useState(false)
      const [recent, setRecent] = useState(() => readRecentConfig())
      const [recentSaved, setRecentSaved] = useState(false)
      const commitRecent = (payload) => {
        setRecent(saveRecentConfig(payload))
        setRecentSaved(true)
      }
      const commit = (value) => {
        saveDigestDir(value)
        setDir(value)
        setSaved(true)
        if (typeof props.onDigestDirChange === 'function') props.onDigestDirChange(value)
      }

      return h('div', { className: 'dwsf-settings' },
        h('div', { className: 'dwsf-settingRow' },
          h('div', { className: 'dwsf-settingCopy' },
            h('span', { className: 'dwsf-settingLabel' }, t('settings.digestDir')),
            h('span', { className: 'dwsf-settingHint' }, t('settings.digestDirHint'))
          ),
          h('div', { className: 'dwsf-settingActions' },
            h('input', {
              type: 'text',
              className: 'dwsf-input',
              value: dir,
              placeholder: t('settings.digestDirPlaceholder'),
              'aria-label': t('settings.digestDir'),
              spellCheck: false,
              onChange: (event) => { setDir(event.target.value); setSaved(false) },
              onKeyDown: (event) => { if (event.key === 'Enter') commit(event.currentTarget.value) },
            }),
            h('button', {
              type: 'button', className: 'dwsf-btn', onClick: () => commit(dir),
            }, t('settings.digestDirSave')),
            h('button', {
              type: 'button', className: 'dwsf-btn dwsf-btnGhost',
              onClick: () => commit(''),
            }, t('settings.digestDirReset')),
            saved ? h('span', { className: 'dwsf-settingSaved' }, t('settings.digestDirSaved')) : null
          )
        ),
        h('div', { className: 'dwsf-settingRow' },
          h('div', { className: 'dwsf-settingCopy' },
            h('span', { className: 'dwsf-settingLabel' }, t('settings.recent')),
            h('span', { className: 'dwsf-settingHint' }, t('settings.recentHint'))
          ),
          h('div', { className: 'dwsf-settingActions' },
            h('select', {
              className: 'dwsf-input dwsf-select',
              value: recent.key,
              'aria-label': t('settings.recent'),
              title: t('settings.recentHint'),
              onChange: (event) => commitRecent({ key: event.target.value }),
            },
              RECENT_OPTIONS.map((option) => h('option', { key: option.key, value: option.key }, t('recent.' + option.key)))
            ),
            recentSaved ? h('span', { className: 'dwsf-settingSaved' }, t('settings.recentSaved')) : null
          )
        ),
        h('div', { className: 'dwsf-settingRow' },
          h('div', { className: 'dwsf-settingCopy' },
            h('span', { className: 'dwsf-settingLabel' }, t('settings.panel')),
            h('span', { className: 'dwsf-settingHint' }, t('settings.panelHint'))
          ),
          h('button', {
            type: 'button',
            className: 'dwsf-btn',
            onClick: () => { if (typeof props.onOpenPanel === 'function') props.onOpenPanel() },
          }, t('settings.openPanel'))
        )
      )
    }

    /**
     * Settings only on this plugin's own page in the plugin manager. The slot
     * is global, so every other subject gets nothing back.
     */
    function SettingsDetailSection(props) {
      const subject = props.subject
      const pkg = subject && (subject.kind === 'bundle' || subject.kind === 'row') ? subject.pkg : null
      if (!pkg || pkg.name !== PACKAGE_NAME) return null
      return h('section', { className: 'dwsf-detailSection', 'data-dwsf-settings': 'true' },
        h('h4', { className: 'dwsf-detailTitle' }, props.t('settings.detailTitle')),
        h(SettingsPage, { t: props.t, onOpenPanel: props.onOpenPanel })
      )
    }

    /** Sidebar entry: guards the standard hooks and keeps a crash out of the sidebar. */
    function FooterEntry(props) {
      const ready = typeof props.useSessions === 'function'
        && typeof props.useWorkspaces === 'function'
        && typeof props.useSessionStatus === 'function'
      if (!ready) {
        console.error('[workspace-session-filter] snapshot hooks are unavailable on sidebar.footer.action', props)
        return null
      }
      return h(FooterBoundary, null, h(FooterBar, props))
    }

    class FooterBoundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { failed: false }
      }

      static getDerivedStateFromError() {
        return { failed: true }
      }

      componentDidCatch(error) {
        console.error('[workspace-session-filter] sidebar filter bar failed', error)
      }

      render() {
        return this.state.failed ? null : this.props.children
      }
    }

    /* ------------------------------------------------------------------ *
     * Styles
     * ------------------------------------------------------------------ */

    const css = `
.dwsf-page{width:100%;min-width:0;height:100%;min-height:0;display:flex;overflow:hidden;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);font-size:14px;line-height:1.6}
.dwsf-scroll{flex:1;min-height:0;overflow:auto;scrollbar-gutter:stable;--dsh-scrollbar-width:9px;--dsh-scrollbar-thumb-border:2px}
.dwsf-content{max-width:960px;margin:0 auto;padding:0 clamp(24px,4vw,48px) 48px}
/* The panel title, its session/workspace count and the manage hint are one
 * centered block; the hint no longer tries to float right, which it could not
 * do outside a flex container anyway. */
.dwsf-heading{display:flex;flex-direction:column;align-items:center;gap:2px;margin:0 0 16px;text-align:center}
[data-platform=darwin] .dwsf-heading{padding-top:calc(28px + var(--dsh-frame-top-clearance,0px))}
.dwsf-filters{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:0 0 14px}
.dwsf-selectBtn{display:inline-flex;flex:none;align-items:center;gap:5px;height:28px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l1);border-radius:14px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;line-height:20px;cursor:pointer}
.dwsf-selectBtn:hover{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dwsf-selectBtn[data-active="true"]{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary-inverted)}
.dwsf-selectBtn[data-active="true"]:hover{background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary-inverted)}
.dwsf-selectBtn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dwsf-headingHint{color:var(--dsw-alias-label-caption);font-size:12px;line-height:18px}
.dwsf-filter{height:28px;display:inline-flex;align-items:center;gap:5px;flex:none;padding:0 10px;border:0;border-radius:14px;background:0 0;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:14px;line-height:22px;white-space:nowrap;cursor:pointer}
.dwsf-filter:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dwsf-filter[data-active="true"]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dwsf-filter:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dwsf-filterCount{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:16px;font-variant-numeric:tabular-nums}
.dwsf-filter[data-active="true"] .dwsf-filterCount{color:var(--dsw-alias-label-secondary)}
.dwsf-caret{display:inline-flex;color:currentColor;opacity:.8;transition:transform .16s ease}
.dwsf-caret[data-open="true"]{transform:rotate(180deg)}
.dwsf-spacer{flex:1 1 auto}
.dwsf-acts{flex:none;display:flex;align-items:center;justify-content:flex-end;gap:2px;width:196px;margin-left:10px;padding-left:10px;border-left:1px solid var(--dsw-alias-border-l2)}
.dwsf-act{height:22px;padding:0 7px;display:inline-flex;align-items:center;border:0;border-radius:var(--dsw-radius-sm);background:0 0;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:12px;line-height:22px;white-space:nowrap;cursor:pointer}
.dwsf-actWrap{display:inline-flex;flex:none}
.dwsf-act:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dwsf-act[data-tone="danger"]:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-state-error-primary)}
.dwsf-act:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
.dwsf-act:disabled{opacity:.4;cursor:not-allowed}
.dwsf-act:disabled:hover{background:0 0;color:var(--dsw-alias-label-tertiary)}
.dwsf-reset{height:28px;flex:none;padding:0 10px;border:0;border-radius:14px;background:0 0;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:13px;line-height:20px;cursor:pointer}
.dwsf-reset:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dwsf-reset:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dwsf-moreWrap{position:relative;flex:none;display:inline-flex}
.dwsf-menu{box-sizing:border-box;position:absolute;top:calc(100% + 4px);right:0;z-index:100;display:flex;flex-direction:column;min-width:168px;max-width:320px;padding:4px;border:0;border-radius:var(--dsw-radius-lg);background:var(--dsw-specific-menu);backdrop-filter:var(--dsw-menu-backdrop-filter);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent)}
.dwsf-menuItem{display:flex;align-items:center;gap:6px;width:100%;min-height:34px;padding:6px 8px;border:0;border-radius:var(--dsw-radius-md);background:0 0;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;text-align:left;cursor:pointer}
.dwsf-menuItem:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dwsf-menuItem:focus-visible{background:var(--dsw-alias-interactive-bg-hover);outline:none}
.dwsf-menuItemLabel{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dwsf-menuSep{height:.5px;margin:3px 2px;background:var(--dsw-alias-border-l2)}
.dwsf-check{display:inline-flex;flex:none;width:14px;height:14px;align-items:center;justify-content:center;color:var(--dsw-alias-state-business-primary)}
.dwsf-fgroup{display:contents}
.dwsf-select{flex:none;height:28px;max-width:180px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l1);border-radius:14px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;line-height:20px;cursor:pointer}
.dwsf-select:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dwsf-tableHead{position:sticky;top:0;z-index:6;display:flex;align-items:center;gap:8px;height:30px;padding:0 10px;margin:0 0 2px;border-bottom:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:16px}
.dwsf-th{flex:none;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}
.dwsf-thTitle{flex:1;padding-left:20px;justify-content:flex-start}
.dwsf-thWorkspace{width:124px;justify-content:flex-start}
.dwsf-thTime{width:64px;justify-content:flex-end}
.dwsf-tableHead .dwsf-th{display:inline-flex;align-items:center;gap:3px;padding:0;border:0;border-radius:4px;background:0 0;color:inherit;font:inherit;font-size:12px;font-weight:500;cursor:pointer}
.dwsf-thTitle{padding-left:20px}
.dwsf-th[data-active="true"]{color:var(--dsw-alias-label-primary)}
.dwsf-tableHead .dwsf-th:hover{color:var(--dsw-alias-label-primary)}
.dwsf-tableHead .dwsf-th:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dwsf-sortMark[data-dir="none"]{opacity:.45}
.dwsf-thActs{width:196px;margin-left:10px;padding-left:10px;text-align:right}
.dwsf-sortMark{font-size:10px;line-height:1;color:var(--dsw-alias-label-tertiary)}
.dwsf-dotSlot{flex:none;display:inline-flex;align-items:center;justify-content:center;width:12px;height:12px}
.dwsf-row[data-stacked="true"]{flex-wrap:wrap;align-items:flex-start;height:auto;min-height:34px;padding:5px 10px 6px;row-gap:1px}
.dwsf-row[data-stacked="true"] .dwsf-rowLine{display:flex;align-items:center;gap:8px;width:100%;min-width:0}
.dwsf-row[data-stacked="true"] .dwsf-rowLine .dwsf-title{flex:1;min-width:0}
.dwsf-row[data-stacked="true"] .dwsf-rowLine .dwsf-time{flex:none;font-size:11px;line-height:16px;color:var(--dsw-alias-label-caption)}
.dwsf-row[data-stacked="true"] .dwsf-rowSub{display:flex;align-items:center;gap:6px;width:100%;padding-left:16px;font-size:11px;line-height:16px;color:var(--dsw-alias-label-caption)}
.dwsf-workspace{flex:none;width:124px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0;border:0;border-radius:4px;background:0 0;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:12px;line-height:16px;text-align:left;cursor:pointer}
.dwsf-workspace:hover{color:var(--dsw-alias-label-primary);text-decoration:underline;text-underline-offset:2px}
.dwsf-workspace[data-active="true"]{color:var(--dsw-alias-state-business-primary)}
.dwsf-workspace:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dwsf-workspace[data-empty="true"]{font-style:italic;opacity:.7}
.dwsf-rowMenuWrap{flex:none;display:inline-flex}
.dwsf-caret{margin-left:2px;font-size:9px;line-height:1;opacity:.7}
.dwsf-rowMenu{position:fixed;z-index:70;min-width:132px;padding:4px;border-radius:8px;border:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-specific-menu);box-shadow:var(--dsw-elevation-prominent)}
.dwsf-rowMenuItem{display:block;width:100%;padding:6px 8px;border:0;border-radius:4px;background:0 0;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:16px;text-align:left;white-space:nowrap;cursor:pointer}
.dwsf-rowMenuItem:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dwsf-groups{display:flex;flex-direction:column;gap:2px}
.dwsf-groupHead{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 10px 6px}
.dwsf-groupTitle{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:16px;font-weight:500}
.dwsf-groupCount{flex:none;color:var(--dsw-alias-label-caption);font-size:11px;line-height:16px;font-variant-numeric:tabular-nums}
.dwsf-rows{display:flex;flex-direction:column;gap:2px}
.dwsf-row{display:flex;align-items:center;gap:8px;width:100%;height:36px;padding:0 10px;border:0;border-radius:var(--dsw-radius-md);background:0 0;color:inherit;font:inherit;font-size:14px;line-height:20px;text-align:left;cursor:pointer}
.dwsf-row:hover,.dwsf-row[data-current="true"]{background:var(--dsw-alias-interactive-bg-hover)}
.dwsf-row:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
.dwsf-dot{position:relative;display:inline-block;flex:none;color:var(--dsw-alias-state-idle-primary)}
.dwsf-dot::after{content:"";position:absolute;inset:20%;border-radius:50%;background:currentColor}
.dwsf-dot[data-state="done"]{color:var(--dsw-alias-state-success-primary)}
.dwsf-dot[data-state="warning"]{color:var(--dsw-alias-state-warn-primary)}
.dwsf-dot[data-state="error"]{color:var(--dsw-alias-state-error-primary)}
.dwsf-spinner{color:var(--dsw-alias-label-tertiary)}
.dwsf-spinner::after{content:none}
.dwsf-spinnerMotion{transform-origin:center;animation:dwsf-dot-spin 1.5s linear infinite}
.dwsf-spinnerTrack,.dwsf-spinnerArc{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}
.dwsf-spinnerTrack{opacity:.25}
.dwsf-spinnerArc{stroke-dasharray:12 150;animation:dwsf-dot-dash 1.5s ease-in-out infinite}
@keyframes dwsf-dot-spin{to{transform:rotate(360deg)}}
@keyframes dwsf-dot-dash{0%{stroke-dasharray:12 150;stroke-dashoffset:0}50%{stroke-dasharray:24 150;stroke-dashoffset:-6}to{stroke-dasharray:12 150;stroke-dashoffset:0}}
.dwsf-title{flex:1;min-width:0;margin:0 6px 0 4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dwsf-row[data-blank="true"] .dwsf-title{color:var(--dsw-alias-label-tertiary)}
.dwsf-meta{flex:none;display:flex;align-items:center;gap:10px}
.dwsf-tag{flex:none;padding:0 4px;height:14px;line-height:12px;border-radius:3px;font-size:9px;border:.5px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-tertiary)}
.dwsf-tag[data-archived="true"]{color:var(--dsw-alias-label-secondary);border-color:var(--dsw-alias-label-caption)}
.dwsf-state{white-space:nowrap;font-size:12px;line-height:16px}
.dwsf-state[data-state="ongoing"]{color:var(--dsw-alias-state-success-primary)}
.dwsf-state[data-state="warning"]{color:var(--dsw-alias-state-warn-primary)}
.dwsf-state[data-state="done"]{color:var(--dsw-alias-label-tertiary)}
.dwsf-time{flex:none;width:64px;text-align:right;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dwsf-empty{display:flex;flex-direction:column;align-items:center;gap:8px;padding:48px 20px;color:var(--dsw-alias-label-tertiary);font-size:14px;line-height:1.6;text-align:center}
.dwsf-emptyTitle{color:var(--dsw-alias-label-tertiary);font-size:14px;font-weight:400;line-height:1.6}
.dwsf-emptyHint{color:var(--dsw-alias-label-caption);font-size:13px;line-height:20px}
[data-slot="sidebar.footer.action"]{display:flex !important;flex-wrap:wrap;width:100%;min-width:0;align-items:flex-start;column-gap:0;row-gap:0}
.dwsf-foot{flex:1 0 100%;display:flex;align-items:center;min-width:0;max-width:100%;margin:8px 0 2px;padding:0 2px}
.dwsf-footChips{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-start;gap:4px 2px;min-width:0;flex:1 1 auto}
.dwsf-footChip{flex:0 1 auto;min-width:0;max-width:100%;height:28px;display:inline-flex;align-items:center;justify-content:center;gap:3px;padding:0 7px;border:0;border-radius:999px;background:0 0;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:12px;line-height:18px;white-space:nowrap;cursor:pointer;overflow:hidden}
.dwsf-footChip:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dwsf-footChip[data-active="true"]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dwsf-footChip:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
.dwsf-footChipLabel{flex:0 0 auto;white-space:nowrap}
.dwsf-footChipCount{flex:none;color:var(--dsw-alias-label-caption);font-size:10px;line-height:14px;font-variant-numeric:tabular-nums}
.dwsf-footChip[data-active="true"] .dwsf-footChipCount{color:var(--dsw-alias-label-secondary)}
.dwsf-status{position:relative;flex:0 0 auto;display:flex;align-items:center;padding-left:4px}
.dwsf-statusButton{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;padding:0;border:0;border-radius:999px;background:0 0;cursor:pointer}
.dwsf-statusButton:hover,.dwsf-statusButton:focus-visible{background:var(--dsw-alias-interactive-bg-hover)}
.dwsf-statusButton:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
.dwsf-statusDot{flex:0 0 auto;width:8px;height:8px;border-radius:999px;background:var(--dsw-alias-label-caption)}
.dwsf-statusDot[data-state="checking"]{background:var(--dsw-alias-label-tertiary);animation:dwsf-statusPulse 1.4s ease-in-out infinite}
@keyframes dwsf-statusPulse{0%,100%{opacity:.45}50%{opacity:1}}
.dwsf-statusDot[data-state="ok"]{background:var(--dsw-alias-state-success-primary)}
.dwsf-statusDot[data-state="degraded"]{background:var(--dsw-alias-state-warn-primary)}
.dwsf-statusDot[data-state="down"]{background:var(--dsw-alias-state-error-primary)}
.dwsf-statusCard{position:fixed;z-index:80;display:flex;flex-direction:column;gap:3px;max-height:min(72vh,460px);overflow-y:auto;overscroll-behavior:contain;padding:9px 11px;border-radius:10px;background:var(--dsw-specific-menu);backdrop-filter:var(--dsw-menu-backdrop-filter);box-shadow:var(--dsw-elevation-prominent);text-align:left}
.dwsf-statusHead{display:flex;align-items:center;gap:6px}
.dwsf-statusName{flex:1 1 auto;min-width:0}
.dwsf-statusRefresh{flex:none;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer}
.dwsf-statusRefresh:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dwsf-statusRefresh[data-busy="true"] svg{animation:dwsf-relaySpin .9s linear infinite}
@keyframes dwsf-relaySpin{to{transform:rotate(360deg)}}
.dwsf-statusWarn{color:var(--dsw-alias-state-warn-primary)}
.dwsf-statusName{font-size:12px;line-height:18px;font-weight:500;color:var(--dsw-alias-label-primary)}
.dwsf-statusLine{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.dwsf-statusMeta{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.dwsf-statusRecent{display:flex;flex-direction:column;gap:3px;margin-top:5px;padding-top:6px;border-top:.5px solid var(--dsw-alias-border-l2)}
.dwsf-statusRecentHead{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.dwsf-statusRecentRow{display:flex;align-items:flex-start;gap:6px}
.dwsf-statusRecentDot{flex:0 0 auto;width:6px;height:6px;margin-top:5px;border-radius:999px;background:var(--dsw-alias-label-caption)}
.dwsf-statusRecentDot[data-state="ok"]{background:var(--dsw-alias-state-success-primary)}
.dwsf-statusRecentDot[data-state="degraded"]{background:var(--dsw-alias-state-warn-primary)}
.dwsf-statusRecentDot[data-state="down"]{background:var(--dsw-alias-state-error-primary)}
.dwsf-statusRecentText{flex:1 1 auto;min-width:0;font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary);white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.dwsf-statusRecentWhen{flex:0 0 auto;margin-left:auto;padding-left:6px;font-size:10px;line-height:16px;color:var(--dsw-alias-label-caption);font-variant-numeric:tabular-nums}
.dwsf-footRail{flex:0 0 auto;display:flex;justify-content:center;width:100%}
.dwsf-footRailButton{position:relative;display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;padding:0;border:0;border-radius:50%;background:0 0;color:var(--dsw-alias-label-primary);cursor:pointer}
.dwsf-footRailButton:hover,.dwsf-footRailButton[data-active="true"]{background:var(--dsw-alias-interactive-bg-hover)}
.dwsf-footRailButton:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
.dwsf-footBadge{position:absolute;top:4px;right:2px;min-width:15px;height:15px;padding:0 3px;border-radius:999px;background:var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-label-primary-inverted);font-size:9px;line-height:15px;text-align:center;font-variant-numeric:tabular-nums}
.dwsf-settings{display:flex;flex-direction:column;gap:8px;color:var(--dsw-alias-label-primary)}
.dwsf-detailSection{display:flex;flex-direction:column;gap:8px;padding-top:4px}
.dwsf-detailTitle{margin:0;font-size:13px;line-height:20px;font-weight:600;color:var(--dsw-alias-label-secondary)}
.dwsf-settingRow{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:12px 14px;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1)}
.dwsf-settingCopy{display:flex;flex-direction:column;gap:2px;min-width:0}
.dwsf-settingLabel{font-size:13px;line-height:20px}
.dwsf-settingHint{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.dwsf-settingActions{display:flex;flex:none;align-items:center;gap:8px;padding-top:1px;flex-wrap:wrap;justify-content:flex-end}
.dwsf-input{width:min(320px,40vw);height:28px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:18px}
.dwsf-input::placeholder{color:var(--dsw-alias-label-caption)}
.dwsf-input:focus{outline:none;border-color:var(--dsw-alias-brand-primary)}
.dwsf-select{width:auto;min-width:8em;cursor:pointer}
.dwsf-settingSaved{flex:none;color:var(--dsw-alias-state-success-primary);font-size:12px;line-height:18px}
.dwsf-link{padding:0;border:0;background:0 0;color:var(--dsw-alias-brand-primary);font:inherit;font-size:12px;line-height:18px;cursor:pointer;text-decoration:underline;text-underline-offset:2px}
.dwsf-link:hover{color:var(--dsw-alias-label-primary)}
.dwsf-btn{flex:none;height:28px;padding:0 12px;border:0;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);font-size:12px;line-height:18px;cursor:pointer}
.dwsf-btn:hover{background:var(--dsw-alias-interactive-bg-active)}
.dwsf-pop{position:fixed;z-index:60;box-sizing:border-box;display:flex;flex-direction:column;width:min(360px,calc(100vw - 16px));max-width:calc(100vw - 16px);max-height:60vh;border-radius:12px;background:var(--dsw-specific-menu);backdrop-filter:var(--dsw-menu-backdrop-filter);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);overflow:hidden}
.dwsf-popFoot{flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 12px;border-top:.5px solid var(--dsw-alias-border-l2);font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.dwsf-popHead{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;padding:10px 12px 4px}
.dwsf-popTitle{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-primary);font-size:14px;font-weight:500;line-height:20px}
.dwsf-popCount{flex:none;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:16px;font-variant-numeric:tabular-nums}
.dwsf-popFilters{flex:none;display:flex;padding:0 10px 4px}
.dwsf-popBody{flex:1;min-height:0;padding:0 8px 10px;overflow:auto;--dsh-scrollbar-width:9px}
.dwsf-pop,.dwsf-pop *{box-sizing:border-box}
.dwsf-pop .dwsf-groupHead{padding:10px 8px 4px}
.dwsf-pop .dwsf-empty{padding:28px 16px}
.dwsf-manageBar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 12px}
.dwsf-search{flex:1 1 200px;min-width:140px;height:30px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px}
.dwsf-search::placeholder{color:var(--dsw-alias-label-caption)}
.dwsf-search:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-1px}
.dwsf-manageCount{flex:none;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;font-variant-numeric:tabular-nums}
.dwsf-btn{display:inline-flex;align-items:center;justify-content:center;height:28px;padding:0 12px;border:0;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:18px;cursor:pointer}
.dwsf-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dwsf-btn[disabled]{opacity:.45;cursor:default}
.dwsf-btnGhost{background:0 0;color:var(--dsw-alias-label-secondary)}
.dwsf-btnGhost:hover,.dwsf-btnGhost[data-active="true"]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dwsf-btnDanger{background:0 0;color:var(--dsw-alias-state-error-primary)}
.dwsf-btnDanger{border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 40%,transparent)}
.dwsf-btnDanger:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dwsf-headingMeta{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;font-variant-numeric:tabular-nums}
.dwsf-check{flex:none;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border:1px solid var(--dsw-alias-border-l1);border-radius:5px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary-inverted)}
.dwsf-check[data-on="true"]{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-brand-primary)}
.dwsf-row[data-managing="true"][data-picked="true"]{background:var(--dsw-alias-interactive-bg-hover)}
.dwsf-row[data-locked="true"]{opacity:.5;cursor:default}
.dwsf-notice{margin:0 0 12px;padding:8px 10px;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;word-break:break-word}
.dwsf-modalBackdrop{position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;padding:24px;background:var(--dsw-alias-bg-overlay)}
.dwsf-modal{width:min(420px,100%);padding:18px 18px 14px;border-radius:var(--dsw-radius-lg);background:var(--dsw-specific-menu);box-shadow:var(--dsw-elevation-prominent)}
.dwsf-modalTitle{color:var(--dsw-alias-label-primary);font-size:15px;font-weight:500;line-height:22px}
.dwsf-modalBody{margin-top:6px;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
.dwsf-modalActions{display:flex;justify-content:flex-end;gap:8px;margin-top:16px}
.dwsf-confirmAsk{display:flex;align-items:flex-start;gap:8px;margin-top:12px;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;cursor:pointer}
.dwsf-confirmAsk input{margin:2px 0 0;accent-color:var(--dsw-alias-brand-primary)}
.dwsf-previewModal{display:flex;flex-direction:column;width:min(760px,100%);max-height:min(80vh,720px)}
.dwsf-previewPath{margin-top:4px;color:var(--dsw-alias-label-caption);font-size:11px;line-height:16px;word-break:break-all}
.dwsf-previewBody{margin-top:12px;padding-right:4px;overflow:auto;color:var(--dsw-alias-label-primary);font-size:13px;line-height:21px}
.dwsf-previewBody h1{margin:0 0 8px;font-size:17px;font-weight:600;line-height:24px}
.dwsf-previewBody h2{margin:16px 0 6px;padding-top:10px;border-top:.5px solid var(--dsw-alias-border-l1);font-size:14px;font-weight:600;line-height:22px}
.dwsf-previewBody h3{margin:12px 0 4px;font-size:13px;font-weight:600;line-height:20px}
.dwsf-previewBody p{margin:0 0 8px}
.dwsf-previewBody ul{margin:0 0 8px;padding-left:18px}
.dwsf-previewBody li{margin:2px 0}
.dwsf-previewBody table{width:100%;margin:6px 0 10px;border-collapse:collapse;font-size:12px;line-height:18px}
.dwsf-previewBody th,.dwsf-previewBody td{padding:4px 6px;border:.5px solid var(--dsw-alias-border-l1);text-align:left;vertical-align:top}
.dwsf-previewBody th{background:var(--dsw-alias-interactive-bg-hover);font-weight:600}
.dwsf-previewBody code{padding:1px 4px;border-radius:4px;background:var(--dsw-alias-interactive-bg-hover);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px}
.dwsf-previewBody pre{margin:6px 0 10px;padding:8px 10px;overflow:auto;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-interactive-bg-hover);font-size:12px;line-height:18px}
.dwsf-previewBody pre code{padding:0;background:0 0}
.dwsf-previewBody strong{font-weight:600}

.dwsf-digestList{display:flex;flex-direction:column;gap:2px}
.dwsf-digestRow{display:grid;grid-template-columns:16px minmax(0,1fr) auto;align-items:center;gap:8px;width:100%;padding:7px 8px;border:0;border-radius:var(--dsw-radius-md);background:0 0;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:18px;text-align:left;cursor:pointer}
.dwsf-digestRow:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dwsf-digestRow:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-1px}
.dwsf-digestName{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dwsf-digestMeta{flex:none;color:var(--dsw-alias-label-tertiary);font-size:11px;font-variant-numeric:tabular-nums}

.dwsf-side{flex:0 0 clamp(280px,34%,400px);display:flex;flex-direction:column;min-width:0;min-height:0;border-left:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.dwsf-sideHead{flex:none;display:flex;align-items:center;gap:10px;padding:14px 14px 10px;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.dwsf-sideTitle{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-primary);font-size:13px;font-weight:500;line-height:20px}
.dwsf-sideBody{flex:1;min-height:0;overflow:auto;padding:12px 14px 18px;scrollbar-gutter:stable}
.dwsf-sideHint{margin:0 0 6px;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}
.dwsf-sideFolder{margin:0 0 10px;color:var(--dsw-alias-label-caption);font-size:11px;line-height:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dwsf-sideEmpty{padding:18px 2px;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}
.dwsf-side .dwsf-previewBody{margin-top:8px;padding-right:0;overflow:visible}
.dwsf-side .dwsf-digestName{font-size:12px}
.dwsf-digestRow[data-active="true"]{background:var(--dsw-alias-interactive-bg-active)}

.dwsf-resizer{flex:0 0 7px;align-self:stretch;position:relative;background:transparent;cursor:col-resize;touch-action:none}
.dwsf-resizer::after{content:'';position:absolute;top:0;bottom:0;left:3px;width:1px;background:var(--dsw-alias-border-l1);transition:background .15s ease,width .15s ease}
.dwsf-resizer:hover::after,.dwsf-resizer:active::after{left:2px;width:2px;background:var(--dsw-alias-brand-primary)}
.dwsf-iconBtn{flex:none;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}
.dwsf-iconBtn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dwsf-iconBtn[aria-pressed="true"]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dwsf-page[data-full="true"] .dwsf-scroll{display:none}
.dwsf-page[data-full="true"] .dwsf-side{flex:1 1 auto;width:auto;max-width:none;border-left:0}
.dwsf-page[data-full="true"] .dwsf-side .dwsf-previewBody{max-width:960px;margin:0 auto;padding:8px clamp(20px,4vw,48px) 40px}

`

    /* ------------------------------------------------------------------ *
     * Plugin
     * ------------------------------------------------------------------ */

    return {
      inject: ['slots'],
      apply(ctx) {
        const locale = ctx.get('locale')
        const fallback = (key, params) => {
          let text = zh[key] !== undefined ? zh[key] : (en[key] !== undefined ? en[key] : key)
          if (params) for (const name of Object.keys(params)) text = text.split('{' + name + '}').join(String(params[name]))
          return text
        }
        const t = locale ? locale.bind(NS) : fallback

        ctx.effect(() => {
          if (!locale) return undefined
          const dispose = locale.register(NS, { zh, en })
          return () => { if (typeof dispose === 'function') dispose() }
        }, 'workspace-session-filter: dictionaries')

        ctx.effect(() => {
          const styles = ctx.get('styles')
          if (styles && typeof styles.insert === 'function') {
            const dispose = styles.insert(css)
            return () => { if (typeof dispose === 'function') dispose() }
          }
          const tag = document.createElement('style')
          tag.dataset.plugin = PANEL_ID
          tag.textContent = css
          document.head.appendChild(tag)
          return () => { tag.remove() }
        }, 'workspace-session-filter: styles')

        const openPanel = () => {
        const layout = ctx.get('layout')
        if (!layout || typeof layout.selectPanel !== 'function') {
          console.error('[workspace-session-filter] layout service is unavailable')
          return
        }
        layout.selectPanel(PANEL_ID)
      }

      const openSession = (sessionId) => {
          const uiWorkspace = ctx.get('uiWorkspace')
          if (!uiWorkspace) {
            console.error('[workspace-session-filter] uiWorkspace service is unavailable')
            return
          }
          uiWorkspace.openSession(sessionId)
        }

        const openSettings = () => {
          const navigation = ctx.get('pluginNavigation')
          if (!navigation || typeof navigation.openBundle !== 'function') {
            console.error('[workspace-session-filter] pluginNavigation service is unavailable')
            return
          }
          navigation.openBundle(PACKAGE_NAME)
        }

        ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          inject: () => ({ t, onOpen: openSession }),
        }, PanelRoot)), 'workspace-session-filter: panel')

        ctx.effect(() => ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action',
          id: PANEL_ID,
          order: 10,
          label: () => t('panel.label'),
          inject: () => ({ t, onOpen: openSession, onOpenPanel: openPanel, onOpenSettings: openSettings }),
        }, FooterEntry)), 'workspace-session-filter: sidebar footer')

        ctx.effect(() => ctx.slots.inject('plugins.detail.section', () => ctx.slots.register({
          name: 'plugins.detail.section',
          id: 'session-filter-settings',
          order: 20,
          locale: NS,
          inject: () => ({ t, onOpenPanel: openPanel }),
        }, SettingsDetailSection)), 'workspace-session-filter: plugin detail settings')

      },
    }
  },
})
