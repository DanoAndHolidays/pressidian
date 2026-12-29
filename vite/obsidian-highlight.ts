import type MarkdownIt from 'markdown-it'

const marker = '='.charCodeAt(0)

/** Pair Obsidian's == markers alongside Markdown emphasis, outside code and URLs. */
export function obsidianHighlight(md: MarkdownIt) {
  md.inline.ruler.before('emphasis', 'obsidian-highlight', (state, silent) => {
    const { src, pos, posMax } = state
    if (silent || pos + 2 > posMax) return false

    const highlight = src.startsWith('==', pos)
    // Markdown treats '=' as punctuation and rejects the outer bold in 中文**==重点==**中文.
    // Leave all other emphasis runs to the built-in rule.
    if (!highlight) {
      if (!src.startsWith('**', pos)) return false
      if (!src.startsWith('==', pos + 2) && src.slice(pos - 2, pos) !== '==') return false
    }

    const before = src[pos - 1] ?? ''
    const after = pos + 2 < posMax ? src[pos + 2] : ''
    if (before === src[pos] || after === src[pos]) return false
    // Leave compact comparisons between identifiers (a==b, x!==y) alone.
    if (highlight && /[\w!]/.test(before) && /\w/.test(after)) return false

    const open = /\S/.test(after)
    const close = /\S/.test(before)
    if (!open && !close) return false

    // Markdown-it pairs each asterisk separately, while == is one delimiter.
    const count = highlight ? 1 : 2
    for (let i = 0; i < count; i++) {
      state.push('text', '', 0).content = highlight ? '==' : '*'
      state.delimiters.push({
        marker: src.charCodeAt(pos),
        length: highlight ? 0 : 2,
        token: state.tokens.length - 1,
        end: -1,
        open,
        close,
      })
    }
    state.pos += 2
    return true
  })

  md.inline.ruler2.after('balance_pairs', 'obsidian-highlight', (state) => {
    function applyMarks(delimiters: typeof state.delimiters) {
      for (const start of delimiters) {
        if (start.marker !== marker || start.end < 0) continue
        const end = delimiters[start.end]
        const common = { tag: 'mark', markup: '==', content: '' }
        Object.assign(state.tokens[start.token], common, { type: 'mark_open', nesting: 1 })
        Object.assign(state.tokens[end.token], common, { type: 'mark_close', nesting: -1 })
      }
    }

    applyMarks(state.delimiters)
    // Link labels have their own delimiter lists.
    for (const meta of state.tokens_meta) {
      if (meta?.delimiters) applyMarks(meta.delimiters)
    }
    return true
  })
}
