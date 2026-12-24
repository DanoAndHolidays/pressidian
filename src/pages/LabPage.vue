<script setup lang="ts">
import { computed, ref, useTemplateRef, watch, watchEffect } from 'vue'
import { ArrowUpRight, Binary, ChevronRight, Github, Grid2x2, Layers, RotateCcw, Waves } from 'lucide-vue-next'
import BendCardDemo from '@/components/ui/bend-card/BendCard.demo.vue'
import DecryptText from '@/components/ui/decrypt-text/DecryptText.vue'
import Velaris from '@/components/ui/velaris/Velaris.vue'
import { useReducedMotion } from '@/composables/useMediaQuery'
import { useUiStore } from '@/stores/ui'

const experiments = [
  {
    id: 'grid',
    title: '交互点阵',
    tech: 'Canvas 2D',
    icon: Grid2x2,
    detail: '移动光标或在画布上横向滑动，附近的像素会向光标聚拢。调大半径，看看狐狸的轮廓会怎么变。',
  },
  {
    id: 'shader',
    title: '橙色星云',
    tech: 'WebGL',
    icon: Waves,
    detail: '三层 Simplex 噪声互相扰动，叠加暗角和胶片颗粒。调整流动速度，或切换站点主题查看另一组配色。',
  },
  {
    id: 'decrypt',
    title: '文字解密',
    tech: 'requestAnimationFrame',
    icon: Binary,
    detail: '每个字符都从随机符号逐渐变回原文。重播动画，留意相邻字符停下来的时间差。',
  },
  {
    id: 'fold',
    title: '折页卡片',
    tech: 'dano-ui',
    icon: Layers,
    detail: '悬停时卡片展开，图片逐渐清晰，折线下方的文字显现。触屏设备默认展开。',
  },
] as const

const selected = ref(0)
const current = computed(() => experiments[selected.value])
const reduced = useReducedMotion()
const ui = useUiStore()
const speed = ref(1.6)
const replay = ref(0)
const radius = ref(130)
const canvasRef = useTemplateRef<HTMLCanvasElement>('canvas')

const LAB_BG: [string, string] = ['#f0e3d1', '#101109']
const LAB_COLORS: [string[], string[]] = [
  ['#e79a63', '#cd7448', '#a95a35', '#f0e3d1'],
  ['#f0642f', '#a8401f', '#33180c', '#101109'],
]

// Half of a symmetric pixel mask, read from the left ear to the centreline.
// Letters select the coat, highlights, muzzle and eyes from the current theme.
const fox = [
  'o........',
  'oo.......',
  'oho......',
  'ohho.....',
  'ohhoo.ooo',
  'ohhoooooo',
  '.ooooooho',
  '.oohooooo',
  '.oooeeooo',
  'oowweeooh',
  'wwwwwoooo',
  '.wwwwwooo',
  '..wwwwwoo',
  '....wwwwe',
  '......wwe',
  '........w',
]

let pointer: { x: number; y: number } | null = null
let frame: number | null = null

function draw() {
  frame = null
  const canvas = canvasRef.value
  const ctx = canvas?.getContext('2d')
  if (!canvas || !ctx) return

  const width = canvas.clientWidth
  const height = canvas.clientHeight
  const theme = getComputedStyle(canvas)
  const colors: Record<string, string> = {
    o: theme.getPropertyValue('--ember'),
    h: theme.getPropertyValue('--ember-soft'),
    w: theme.getPropertyValue(ui.isDark ? '--ink' : '--line-strong'),
    e: theme.getPropertyValue(ui.isDark ? '--canvas' : '--ink'),
    '.': theme.getPropertyValue('--muted'),
  }
  const gap = Math.min(16, width / 23, height / 22)
  if (gap <= 0) return
  ctx.clearRect(0, 0, width, height)

  const cols = Math.ceil(width / (2 * gap))
  const rows = Math.ceil(height / (2 * gap))
  for (let row = -rows; row <= rows; row++) {
    for (let col = -cols; col <= cols; col++) {
      const code = fox[row + 8]?.[8 - Math.abs(col)] ?? '.'
      const x = width / 2 + col * gap
      const y = height / 2 + (row + .5) * gap
      const dx = (pointer?.x ?? x) - x
      const dy = (pointer?.y ?? y) - y
      const pull = pointer ? Math.max(0, 1 - Math.hypot(dx, dy) / radius.value) : 0
      const size = (code === '.' ? 2 : gap * .78) + pull * gap * .35
      const offset = reduced.value ? 0 : pull * .36

      ctx.fillStyle = colors[code === '.' && pull > 0 ? 'o' : code]
      ctx.globalAlpha = code === '.' ? .34 + .66 * pull : 1
      ctx.beginPath()
      ctx.roundRect(x + dx * offset - size / 2, y + dy * offset - size / 2, size, size, 1.6)
      ctx.fill()
    }
  }
}

// Coalesce pointer events. The grid consumes no frames when it is idle.
function refresh(event?: PointerEvent) {
  const bounds = canvasRef.value?.getBoundingClientRect()
  pointer = event && bounds ? { x: event.clientX - bounds.left, y: event.clientY - bounds.top } : null
  if (frame == null) frame = requestAnimationFrame(draw)
}

watchEffect((cleanup) => {
  const canvas = canvasRef.value
  if (!canvas) return
  const observer = new ResizeObserver(() => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(canvas.clientWidth * dpr)
    canvas.height = Math.round(canvas.clientHeight * dpr)
    canvas.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0)
    refresh()
  })
  observer.observe(canvas)
  cleanup(() => {
    observer.disconnect()
    if (frame != null) cancelAnimationFrame(frame)
    frame = null
  })
}, { flush: 'post' })

watch([() => ui.isDark, radius, reduced], () => {
  if (canvasRef.value) refresh()
}, { flush: 'post' })
</script>

<template>
  <div class="shell-wide pt-10 md:pt-16">
    <header>
      <p class="eyebrow">Playground</p>
      <h1 class="mt-3 font-sans text-[clamp(2rem,4.3vw,3.25rem)] leading-tight font-semibold tracking-[-0.045em]">
        狐狸实验室
      </h1>
      <p class="mt-3 text-sm leading-relaxed text-muted">我在这里试验像素、着色器和界面动效。</p>
    </header>

    <div class="mt-8 grid items-start gap-5 border-t border-line pt-6 md:mt-10 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-9">
      <div role="group" aria-label="选择实验" class="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-1">
        <button
          v-for="(item, index) in experiments"
          :key="item.id"
          type="button"
          class="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[7px] border border-transparent px-3 py-2 text-left text-[13px] text-ink-soft transition-colors hover:bg-paper-2 aria-pressed:border-line aria-pressed:bg-paper aria-pressed:text-ink lg:gap-3 lg:py-3"
          :aria-pressed="selected === index"
          aria-controls="lab-preview"
          @click="selected = index"
        >
          <component :is="item.icon" :size="16" :class="selected === index ? 'text-ember' : 'text-muted'" />
          <span class="min-w-0">
            <span class="block font-medium">{{ item.title }}</span>
            <span class="mt-0.5 hidden font-mono text-[11px] text-muted lg:block">{{ item.tech }}</span>
          </span>
          <ChevronRight v-if="selected === index" :size="14" class="ml-auto hidden text-ember lg:block" />
        </button>
      </div>

      <section id="lab-preview" :aria-label="current.title" class="min-w-0">
        <div class="overflow-hidden rounded-[10px] border border-line bg-paper">
          <div class="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2 text-xs sm:px-5">
            <div class="flex items-center gap-2.5">
              <span class="font-mono text-muted">0{{ selected + 1 }}</span>
              <h2 class="font-sans text-sm font-medium">{{ current.title }}</h2>
            </div>
            <label v-if="current.id === 'grid'" class="flex items-center gap-3 text-muted">
              半径
              <input v-model.number="radius" class="w-16 cursor-pointer accent-ember sm:w-24" type="range" min="60" max="240" step="10" />
              <span class="w-10 text-right font-mono">{{ radius }}px</span>
            </label>
            <label v-else-if="current.id === 'shader' && !reduced" class="flex items-center gap-3 text-muted">
              速度
              <input v-model.number="speed" type="range" min="0.2" max="3" step="0.2" class="w-16 cursor-pointer accent-ember sm:w-24" />
              <span class="w-8 text-right font-mono">{{ speed.toFixed(1) }}×</span>
            </label>
            <button
              v-else-if="current.id === 'decrypt' && !reduced"
              type="button"
              class="flex cursor-pointer items-center gap-2 py-1 text-ink-soft hover:text-ember"
              @click="replay++"
            >
              <RotateCcw :size="13" /> 重播
            </button>
          </div>

          <div class="lab-stage">
            <canvas
              v-if="current.id === 'grid'"
              ref="canvas"
              class="absolute inset-0 size-full touch-pan-y cursor-crosshair"
              aria-label="会跟随光标变形的像素狐狸"
              @pointerdown="refresh"
              @pointermove="refresh"
              @pointercancel="refresh()"
              @pointerleave="refresh()"
            />
            <Velaris
              v-else-if="current.id === 'shader'"
              :colors="LAB_COLORS"
              :bg="LAB_BG"
              :glow="[0.12, 0.3]"
              :vignette="[0.32, 0.8]"
              :speed="speed"
              :grain="0.4"
              height="100%"
              class="absolute! inset-0"
            />
            <DecryptText
              v-else-if="current.id === 'decrypt'"
              :key="replay"
              text="让想法生长。"
              trigger="mount"
              :loop="false"
              :glow="false"
              class="text-center font-sans text-[clamp(1.75rem,6vw,4.5rem)] font-semibold"
            />
            <BendCardDemo v-else class="fold-preview w-full px-3 py-6" />
          </div>
        </div>
        <div class="mt-5 flex flex-wrap items-start justify-between gap-4 text-[13px] leading-relaxed">
          <p class="max-w-xl text-muted" aria-live="polite">
            <template v-if="reduced && ['shader', 'decrypt'].includes(current.id)">
              已启用减少动态效果，当前展示静态预览。
            </template>
            <template v-else>{{ current.detail }}</template>
          </p>
          <a
            :href="current.id === 'fold' ? 'https://github.com/DanoAndHolidays/dano-ui' : 'https://github.com/DanoAndHolidays/Pressidian'"
            target="_blank"
            rel="noreferrer"
            class="inline-flex items-center gap-2 text-ink-soft transition-colors hover:text-ember"
          >
            <Github :size="14" />
            查看源码
            <ArrowUpRight :size="14" />
          </a>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.lab-stage {
  position: relative;
  display: grid;
  place-items: center;
  min-height: clamp(21rem, 43vw, 31rem);
  background: radial-gradient(ellipse at center, color-mix(in srgb, var(--ember) 6%, transparent), transparent 70%);
}

@media (max-width: 767px) {
  .fold-preview :deep(.grid) {
    display: flex;
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    padding-block: 1.5rem;
  }
  .fold-preview :deep(.bend-shell) {
    flex: 0 0 90%;
    scroll-snap-align: center;
  }
  .fold-preview :deep(p) { display: none; }
}
</style>
