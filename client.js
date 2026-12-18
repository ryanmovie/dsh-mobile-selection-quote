/**
 * Mobile selection quote dock.
 *
 * The official quote pill is positioned above the browser selection, which is
 * exactly where Android and iOS draw their native selection menus. This
 * plugin puts the same selection in the composer's input.dock instead — the
 * slot that already hosts the timeline card — and hides the official pill on
 * mobile only.
 */
window.__ModuleLoader__.load({
  id: 'dsh-mobile-selection-quote',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'mobileSelectionQuote'
    const zh = {
      'quote': '引用',
      'sidechat': '侧聊',
      'label': '选中的文本',
    }
    const en = {
      'quote': 'Quote',
      'sidechat': 'Side chat',
      'label': 'Selected text',
    }
    const ja = {
      'quote': '引用',
      'sidechat': 'サイドチャット',
      'label': '選択したテキスト',
    }
    const de = {
      'quote': 'Zitieren',
      'sidechat': 'Seitenchat',
      'label': 'Ausgewählter Text',
    }
    const es = {
      'quote': 'Citar',
      'sidechat': 'Charla lateral',
      'label': 'Texto seleccionado',
    }
    const fr = {
      'quote': 'Citer',
      'sidechat': 'Chat latéral',
      'label': 'Texte sélectionné',
    }
    const pt = {
      'quote': 'Citar',
      'sidechat': 'Chat lateral',
      'label': 'Texto selecionado',
    }
    const ru = {
      'quote': 'Цитировать',
      'sidechat': 'Боковой чат',
      'label': 'Выбранный текст',
    }

    // ---- Visible-text projection, ported from the host's text-selection.ts. ----
    // The official quote interaction projects a DOM range to the visible text
    // (block boundaries as newlines, renderer chrome excluded). Reusing the
    // same projection keeps a quote here identical to the official one.
    const PROJECTED_BLOCK_TAGS = new Set([
      'ADDRESS', 'ARTICLE', 'ASIDE', 'BLOCKQUOTE', 'DD', 'DIV', 'DL', 'DT', 'FIGCAPTION',
      'FIGURE', 'FOOTER', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'HEADER', 'LI', 'MAIN',
      'NAV', 'OL', 'P', 'PRE', 'SECTION', 'TABLE', 'TBODY', 'TFOOT', 'THEAD', 'TR', 'UL',
    ])
    const PROJECTED_CELL_TAGS = new Set(['TD', 'TH'])

    function excluded(element) {
      if (element.matches('.katex-mathml, [data-text-interaction-exclude], [hidden], .sr-only')) return true
      if (element.matches('[aria-hidden="true"]') && !element.matches('.katex-html')) return true
      return element.tagName === 'BUTTON' && element.parentElement?.tagName !== 'CODE'
    }

    function projectedBoundary(node) {
      const tag = node.tagName
      if (PROJECTED_CELL_TAGS.has(tag)) return '\t'
      return PROJECTED_BLOCK_TAGS.has(tag) ? '\n' : ''
    }

    function projectedSeparator(previous, current) {
      const left = projectedBoundary(previous)
      const right = projectedBoundary(current)
      if (left === '\n' || right === '\n') return '\n'
      return left === '\t' || right === '\t' ? '\t' : ''
    }

    function projectedText(node) {
      const source = node.data
      const parent = node.parentElement
      const view = node.ownerDocument.defaultView
      const whiteSpace = parent === null || view === null ? '' : view.getComputedStyle(parent).whiteSpace
      const preservesBreaks = whiteSpace === 'pre' || whiteSpace === 'pre-wrap'
        || whiteSpace === 'pre-line' || whiteSpace === 'break-spaces'
      const offsets = new Array(source.length + 1).fill(0)
      const structuralWhitespace = !preservesBreaks
        && /^[\t\n\f\r ]*$/u.test(source)
        && [node.previousSibling, node.nextSibling].some(
          sibling => sibling !== null && projectedBoundary(sibling) !== '',
        )
      if (structuralWhitespace) return { text: '', offsets }
      let text = ''
      let cursor = 0
      if (!preservesBreaks && node.previousSibling?.tagName === 'BR' && source.startsWith('\n')) {
        cursor = 1
      }
      while (cursor < source.length) {
        const softBreak = preservesBreaks ? null : /^[ \t]*[\r\n]+[ \t]*/u.exec(source.slice(cursor))
        if (softBreak !== null) {
          const end = cursor + softBreak[0].length
          for (let index = cursor; index < end; index++) offsets[index] = text.length
          text += ' '
          offsets[end] = text.length
          cursor = end
          continue
        }
        offsets[cursor] = text.length
        text += source.charAt(cursor)
        cursor += 1
        offsets[cursor] = text.length
      }
      return { text, offsets }
    }

    function projectedFragment(node) {
      if (node.nodeType === 3) {
        const projected = projectedText(node)
        return {
          text: projected.text,
          spans: projected.offsets.length <= 1
            ? []
            : [{ node, start: 0, offsets: projected.offsets }],
          boundaries: [],
        }
      }
      if (node.nodeType !== 1) return { text: '', spans: [], boundaries: [] }
      if (excluded(node)) return { text: '', spans: [], boundaries: [] }
      if (node.tagName === 'BR') return { text: '\n', spans: [], boundaries: [] }
      let text = ''
      let previous = null
      const spans = []
      const boundaries = []
      const offsets = new Array(node.childNodes.length + 1).fill(0)
      for (const [index, child] of [...node.childNodes].entries()) {
        const fragment = projectedFragment(child)
        if (fragment.text !== '' && previous !== null) {
          const separator = projectedSeparator(previous, child)
          const needsSeparator = separator === '\n'
            ? !text.endsWith('\n') && !fragment.text.startsWith('\n')
            : separator === '\t' && !/[\t\n]$/u.test(text) && !/^[\t\n]/u.test(fragment.text)
          if (needsSeparator) text += separator
        }
        offsets[index] = text.length
        const base = text.length
        text += fragment.text
        for (const span of fragment.spans) {
          spans.push({ node: span.node, start: base + span.start, offsets: span.offsets })
        }
        for (const [owner, childOffsets] of fragment.boundaries) {
          boundaries.push([owner, childOffsets.map(offset => base + offset)])
        }
        if (fragment.text !== '') previous = child
        offsets[index + 1] = text.length
      }
      boundaries.push([node, offsets])
      return { text, spans, boundaries }
    }

    function projectedOffset(projection, container, offset) {
      if (container.nodeType === 3) {
        const span = projection.spans.find(candidate => candidate.node === container)
        const projected = span?.offsets[offset]
        return span === undefined || projected === undefined ? null : span.start + projected
      }
      const boundaries = projection.boundaries.find(([owner]) => owner === container)?.[1]
      return boundaries?.[offset] ?? null
    }

    function endInSource(range, source) {
      if (source.contains(range.endContainer)) return range
      const tail = range.cloneRange()
      tail.setStart(source, source.childNodes.length)
      if (tail.toString().trim() !== '') return null
      const clamped = range.cloneRange()
      clamped.setEnd(source, source.childNodes.length)
      return clamped.collapsed ? null : clamped
    }

    function readTextSelection(selection) {
      if (selection === null || selection.rangeCount !== 1 || selection.isCollapsed) return null
      const sourceOf = node => node.closest?.('[data-text-interaction-source]')
        ?? node.parentElement?.closest?.('[data-text-interaction-source]') ?? null
      const selected = selection.getRangeAt(0)
      const source = sourceOf(selected.startContainer)
      if (source === null || source.closest('[hidden], [inert], [data-text-interaction-exclude]') !== null) return null
      const range = endInSource(selected, source)
      return range === null || sourceOf(range.endContainer) !== source ? null : { source, range }
    }

    function selectedText(selection) {
      const { source, range } = selection
      const projection = projectedFragment(source)
      const start = projectedOffset(projection, range.startContainer, range.startOffset)
      const end = projectedOffset(projection, range.endContainer, range.endOffset)
      if (start === null || end === null) return null
      const text = projection.text.slice(start, end).trim()
      return text === '' ? null : text
    }

    function readSelectedText() {
      const selection = readTextSelection(document.getSelection())
      return selection === null ? '' : (selectedText(selection) ?? '')
    }

    const STYLE = [
      '.dsh-msq-dock{box-sizing:border-box;width:calc(100% - 2 * var(--dsh-composer-side-clearance) - 4 * var(--dsh-composer-dock-inset));margin:0 auto;color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}',
      '.dsh-msq-bar{box-sizing:border-box;display:flex;align-items:center;gap:10px;height:36px;max-width:calc(var(--dsh-composer-card-max-width) - 4 * var(--dsh-composer-dock-inset));margin:0 auto;padding:4px 5px 4px 12px;position:relative;isolation:isolate;--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md);box-shadow:var(--dsw-elevation-panel);background:var(--dsw-specific-menu);backdrop-filter:var(--dsw-menu-backdrop-filter);user-select:none;-webkit-user-select:none}',
      '.dsh-msq-mark{flex:none;color:var(--dsw-alias-label-secondary);font-size:16px;line-height:1}',
      '.dsh-msq-text{flex:1 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:clip;-webkit-mask-image:linear-gradient(to right,#000 0,#000 calc(100% - 32px),transparent 100%);mask-image:linear-gradient(to right,#000 0,#000 calc(100% - 32px),transparent 100%)}',
      '.dsh-msq-actions{flex:none;display:flex;height:28px;border-radius:999px;corner-shape:round;overflow:hidden;background:var(--dsw-alias-button-floating-fill);box-shadow:var(--dsw-elevation-panel)}',
      '.dsh-msq-action{box-sizing:border-box;flex:none;height:28px;padding:4px 10px;border:0;background:transparent;color:var(--dsw-alias-label-primary);font-family:inherit;font-size:13px;line-height:20px;cursor:pointer;white-space:nowrap;touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
      '.dsh-msq-action+.dsh-msq-action{border-inline-start:0.5px solid var(--dsw-alias-border-l3)}',
      '.dsh-msq-action:active{background:var(--dsw-alias-button-floating-hover)}',
      '.dsh-msq-action:focus-visible{outline:2px solid var(--dsw-alias-link);outline-offset:-2px}',
      '[data-selection-action-bar]{display:none !important}',
    ].join('\n')

    function SelectionQuoteDock(props) {
      const { useMobile, useSession, inputActions, sessionId, t, findSidechatButton } = props
      const mobile = useMobile()
      const enabled = useSession(state => !state.removed && (state.subagent === null
        || state.subagent.address.mode === 'continuable'))
      const [text, setText] = React.useState('')
      const [hasSidechat, setHasSidechat] = React.useState(false)

      // Per-view state: a new Session mounts a fresh dock with an empty text,
      // and the previous view's timer and listener are disposed with it.
      React.useEffect(() => {
        if (!mobile || !enabled) { setText(''); setHasSidechat(false); return }
        let timer
        const refreshSidechat = () => setHasSidechat(findSidechatButton() !== null)
        const observer = new MutationObserver(refreshSidechat)
        const update = () => {
          timer = undefined
          const selected = readSelectedText()
          setText(selected)
          if (selected === '') {
            observer.disconnect()
            setHasSidechat(false)
          } else {
            // The official action may mount or change after our debounce.
            observer.observe(document.body, {
              childList: true,
              subtree: true,
              attributes: true,
              attributeFilter: ['aria-label', 'disabled', 'data-selection-action-bar'],
            })
            refreshSidechat()
          }
        }
        const schedule = () => {
          if (timer !== undefined) clearTimeout(timer)
          timer = setTimeout(update, 150)
        }
        document.addEventListener('selectionchange', schedule)
        return () => {
          document.removeEventListener('selectionchange', schedule)
          if (timer !== undefined) clearTimeout(timer)
          observer.disconnect()
        }
      }, [mobile, enabled, sessionId, findSidechatButton])

      if (!mobile || !enabled) return null

      const quote = () => {
        if (text === '') return
        if (!inputActions.insertQuote(text)) return
        const selection = window.getSelection()
        if (selection !== null) selection.removeAllRanges()
        setText('')
      }

      return h(React.Fragment, null,
        h('style', null, STYLE),
        text === ''
          ? null
          : h('section', {
              className: 'dsh-msq-dock',
              'aria-label': t('label'),
              'data-dsh-msq': '',
            },
              h('div', { className: 'dsh-msq-bar' },
                h('span', { className: 'dsh-msq-mark', 'aria-hidden': true }, '\u275d'),
                h('span', { className: 'dsh-msq-text' }, text),
                h('div', { className: 'dsh-msq-actions' },
                  hasSidechat && h('button', {
                    type: 'button',
                    className: 'dsh-msq-action',
                    'data-dsh-msq-sidechat': '',
                    onClick: () => findSidechatButton()?.click(),
                  }, t('sidechat')),
                  h('button', {
                    type: 'button',
                    className: 'dsh-msq-action',
                    onPointerDown: event => { event.preventDefault() },
                    onClick: quote,
                  }, t('quote')),
                ),
              ),
            ),
      )
    }

    return {
      inject: ['slots', 'locale', 'uiResponsive'],
      apply(ctx) {
        const findSidechatButton = () => {
          let title
          try {
            title = ctx.locale.bind('sidechat')('title')
          } catch {
            return null
          }
          if (typeof title !== 'string' || title === '') return null
          for (const bar of document.querySelectorAll('[data-selection-action-bar]')) {
            // The first button is the official quote action.
            const buttons = [...bar.querySelectorAll('button')].slice(1)
            const button = buttons.find(candidate => !candidate.disabled
              && candidate.getAttribute('aria-label') === title)
            if (button) return button
          }
          return null
        }

        ctx.effect(
          () => ctx.locale.register(NS, { zh, en, ja, de, es, fr, pt, ru }),
          'mobile-selection-quote: dictionaries',
        )

        // The official chat surface dismisses on document-capture pointerdown.
        // Keep that surface alive only for our dock's sidechat button so its
        // click can invoke the official action before selection is dismissed.
        ctx.effect(() => {
          const onPointerDown = event => {
            if (!(event.target instanceof Element)) return
            if (event.target.closest('[data-dsh-msq-sidechat]') === null) return
            event.preventDefault()
            event.stopPropagation()
          }
          window.addEventListener('pointerdown', onPointerDown, { capture: true })
          return () => {
            window.removeEventListener('pointerdown', onPointerDown, { capture: true })
          }
        }, 'mobile-selection-quote: sidechat pointerdown')

        ctx.slots.inject('conversation.input.dock', () =>
          ctx.slots.register({
            name: 'conversation.input.dock',
            id: 'mobile-selection-quote',
            order: 15,
            locale: NS,
          }, props => h(SelectionQuoteDock, { ...props, findSidechatButton })))
      },
    }
  },
})
