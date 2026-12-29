import assert from 'node:assert/strict'
import test from 'node:test'
import { runnerImport } from 'vite'

const { module: markdown } = await runnerImport('./vite/markdown.ts', { configFile: false })
const { md } = markdown.createMarkdown()

test('Chinese prose can mix highlights, punctuation and bold', () => {
  assert.equal(
    md.renderInline('一个==持续的循环==，也叫**智能体循环**。这是==“重点”==。'),
    '一个<mark>持续的循环</mark>，也叫<strong>智能体循环</strong>。这是<mark>“重点”</mark>。',
  )
  assert.equal(md.renderInline('甲==一==和==二==乙'), '甲<mark>一</mark>和<mark>二</mark>乙')
})

test('highlight and bold can nest in either order', () => {
  assert.equal(
    md.renderInline('一个**==重点==**示例'),
    '一个<strong><mark>重点</mark></strong>示例',
  )
  assert.equal(
    md.renderInline('针对对象的==**多层属性访问问题**=='),
    '针对对象的<mark><strong>多层属性访问问题</strong></mark>',
  )
  assert.equal(
    md.renderInline('**相同的组件实例将被==重复使用==**'),
    '<strong>相同的组件实例将被<mark>重复使用</mark></strong>',
  )
})

test('link labels support highlights without rewriting destinations', () => {
  assert.equal(
    md.renderInline('[==说明==](https://example.org/a==b==)'),
    '<a href="https://example.org/a==b=="><mark>说明</mark></a>',
  )
})

test('task labels keep the closing tag and render their text only once', () => {
  const html = md.render('- [ ] **任务**中的==重点==')
  assert.match(html, /<strong>任务<\/strong>中的<mark>重点<\/mark><\/label>/)
  assert.equal(html.match(/重点/g).length, 1)
})

test('code, escaped markers, unmatched pairs and comparisons stay literal', () => {
  for (const text of ['==未闭合', '== 空格 ==', 'a == b 或 c == d', 'a==b 或 c!==d', 'a===b 或 c===d', '====']) {
    assert.equal(md.renderInline(text), text)
  }
  assert.equal(md.renderInline('\\==转义=='), '==转义==')
  assert.equal(md.renderInline('`==代码==`'), '<code>==代码==</code>')
  const { md: fenced, pending } = markdown.createMarkdown()
  fenced.render('~~~\n==代码==\n~~~')
  assert.equal(pending.get(0).code, '==代码==\n')
})
