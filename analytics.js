/* Set endpoint only after the owner has created and verified their GoatCounter site.
 * This is a public collection address, never an API key or password. */
(() => {
  'use strict'
  const endpoint = 'https://medxjournal.goatcounter.com/count'
  const productionHost = 'medxjournal.github.io'
  const params = new URLSearchParams(window.location.search)
  if (!endpoint || window.location.hostname !== productionHost ||
      window.location.protocol !== 'https:' || params.get('analytics') === 'off') return

  const channels = {
    wechat: '微信公众号', wechat_menu: '公众号菜单',
    wechat_article: '公众号文章', wechat_group: '微信群',
    conference: '学术会议', email: '邮件', qr: '二维码', github: 'GitHub'
  }
  const campaign = params.get('utm_source')
  let referrer = campaign ? (Object.hasOwn(channels, campaign) ? channels[campaign] : '其他推广渠道') : ''
  if (!campaign && document.referrer) {
    try {
      const url = new URL(document.referrer)
      if (/^https?:$/.test(url.protocol) && url.hostname !== productionHost)
        referrer = url.origin
    } catch (_) { /* Malformed referrers are treated as direct/unknown visits. */ }
  }

  // Avoid sending search terms, URL parameters, paper titles or author information.
  window.goatcounter = { no_onload: true, no_events: true }
  let ready = false
  let failed = false
  const queue = []
  function send(event) {
    if (failed) return
    if (!ready) {
      if (queue.length < 100) queue.push(event)
      return
    }
    try { window.goatcounter.count({ ...event, referrer }) }
    catch (_) { /* Analytics must never interrupt search or reference downloads. */ }
  }

  window.medxAnalytics = {
    citationDownload(format, scope) {
      const labels = { xml: 'EndNote XML', ris: 'RIS', bib: 'BibTeX' }
      if (!Object.hasOwn(labels, format) || !['single', 'batch'].includes(scope)) return
      send({
        path: 'citation-download/' + format + '/' + scope,
        title: '引用下载 · ' + labels[format] + ' · ' + (scope === 'batch' ? '批量' : '单篇'),
        event: true,
        no_session: true
      })
    }
  }

  const script = document.createElement('script')
  script.src = 'https://gc.zgo.at/count.js'
  script.async = true
  script.setAttribute('data-goatcounter', endpoint)
  script.referrerPolicy = 'no-referrer'
  script.onload = () => {
    if (typeof window.goatcounter.count !== 'function') {
      failed = true
      queue.length = 0
      return
    }
    ready = true
    send({ path: '/', title: 'Med-X 文献检索平台', event: false })
    queue.splice(0).forEach(send)
  }
  script.onerror = () => { failed = true; queue.length = 0 }
  document.head.appendChild(script)
})()
