<script setup lang="ts">
import { computed, useId } from 'vue'
import type { Project } from '@/data/site'

const props = defineProps<{ project: Project }>()
const tint = useId()

// Project the same height field in two directions to trace the terrain mesh.
function elevation(x: number, y: number) {
  const main = 77 * Math.exp(-((x - .15) ** 2 * 8 + (y + .18) ** 2 * 5))
  const ridge = 43 * Math.exp(-((x + .53) ** 2 * 9 + (y - .32) ** 2 * 6))
  return main + ridge + 2.8 * Math.sin(8 * x + 3 * y) * Math.sin(7 * y)
}

const mesh = computed(() => {
  if (props.project.id !== 'test') return []
  const rows = Array.from({ length: 25 }, (_, row) => {
    const y = row / 12 - 1
    return Array.from({ length: 45 }, (_, col) => {
      const x = col / 22 - 1
      return `${(200 + (x - y) * 75).toFixed(1)},${(116 + (x + y) * 32 - elevation(x, y)).toFixed(1)}`
    })
  })
  // Paint back to front. Each strip occludes any lines behind the ridge.
  return rows.map((points, index) => {
    const back = rows[index - 1]
    return {
      ridge: points.join(' '),
      strip: back && points.concat(back.slice().reverse()).join(' '),
      edges: back && points.map((p, i) => i % 2 ? '' : `M${back[i]}L${p}`).join(''),
    }
  })
})
</script>

<template>
  <div
    aria-hidden="true"
    class="project-art relative aspect-[2/1] w-full overflow-hidden"
    :style="{ '--accent': project.accent }"
  >
    <svg
      viewBox="0 0 400 200"
      class="absolute inset-0 size-full"
      fill="none"
      stroke="currentColor"
      stroke-linejoin="round"
      stroke-linecap="round"
    >
      <defs>
        <linearGradient :id="tint" x1="0" y1="0" x2="1" y2="1">
          <stop stop-color="var(--paper)" />
          <stop offset="1" stop-color="var(--tint)" />
        </linearGradient>
      </defs>
      <path opacity=".55" d="M22 24h8m-4-4v8M370 24h8m-4-4v8M22 176h8m-4-4v8M370 176h8m-4-4v8" />

      <!-- A stack of video frames, with the next one already buffered. -->
      <g v-if="project.id === 'yike'" transform="translate(200 100) skewY(-14)">
        <path stroke-dasharray="2 4" d="M-190-44H190M-190 44H190" opacity=".4" />
        <g
          v-for="(offset, i) in [52, 26, 0, -26, -52]"
          :key="offset"
          :transform="`translate(${offset} ${offset * .55})`"
          :opacity=".19 + i * .2"
        >
          <rect x="-72" y="-48" width="144" height="96" rx="10" :fill="`url(#${tint})`" />
          <rect x="-68" y="-44" width="136" height="88" rx="7" stroke-opacity=".45" />
          <path v-if="i < 4" d="M56-23v46" stroke-dasharray="2 5" stroke-width="2" />
        </g>
        <g transform="translate(-52 -28)">
          <circle r="26" stroke-dasharray="1 3" />
          <circle r="21" fill="currentColor" />
          <path d="M-5-9 9 0-5 9Z" fill="var(--paper)" stroke="var(--paper)" stroke-width="2" />
          <path d="M-54 34H54" stroke-opacity=".4" stroke-width="2" />
          <path d="M-54 34H-12" stroke-width="2" />
          <circle cx="-12" cy="34" r="2" fill="var(--paper)" stroke-width="2" />
        </g>
      </g>

      <!-- An orthographic survey surface and a highlighted sample. -->
      <g v-else-if="project.id === 'test'">
        <path d="M50 116v10l150 64 150-64v-10M200 180v10" stroke-opacity=".5" />
        <g v-for="(row, i) in mesh" :key="i">
          <polygon v-if="i" :points="row.strip" fill="var(--paper)" stroke="none" />
          <path v-if="i" :d="row.edges" stroke-width=".7" opacity=".5" />
          <polyline :points="row.ridge" :stroke-width="i % 6 ? .75 : 1.3" :opacity="i % 6 ? .65 : 1" />
        </g>
        <path d="M225 36V19H305" stroke-dasharray="2 3" />
        <circle cx="225" cy="36" r="9" fill="currentColor" fill-opacity=".2" />
        <circle cx="225" cy="36" r="3.5" fill="currentColor" />
        <path d="M304 19h6l3-5 3 12 4-17 4 13 2-3h11" stroke-width="1.4" />
      </g>

      <!-- A portrait player and its controls, exploded into layers. -->
      <g v-else transform="translate(200 100) rotate(11) skewY(-10)">
        <rect x="-48" y="-77" width="96" height="164" rx="16" fill="var(--tint)" />
        <rect x="-48" y="-82" width="96" height="164" rx="16" fill="var(--paper)" />
        <rect x="-43" y="-77" width="86" height="154" rx="12" :fill="`url(#${tint})`" />
        <path d="M-8-71H8M-15 71H15" stroke-width="3" />
        <circle r="19" fill="var(--paper)" />
        <path d="M-4-8 8 0-4 8Z" fill="currentColor" />
        <path d="M-139 37H139M-139 56H139M30-35H123M30-13H123" stroke-dasharray="2 4" opacity=".6" />
        <rect x="-108" y="30" width="130" height="34" rx="6" fill="var(--paper)" />
        <path d="M-95 47v1m5-6v10m5-14v18m5-12v6m5-11v16m5-13v10m5-15v20m5-16v12m5-10v8m5-4v1" stroke-width="2.2" />
        <path d="M-39 47H11" stroke-opacity=".5" />
        <circle cx="-10" cy="47" r="3" fill="currentColor" />
        <rect x="31" y="-42" width="63" height="36" rx="8" fill="var(--paper)" />
        <path d="M46-24c-6-7 4-11 7-5 3-6 13-2 7 5l-7 7Z" fill="currentColor" />
        <path d="m70-26 7-6 7 6m-7-6v16" stroke-width="1.6" />
      </g>
    </svg>
  </div>
</template>

<style scoped>
.project-art {
  --tint: color-mix(in srgb, var(--accent) 23%, var(--paper));
  color: color-mix(in srgb, var(--accent) 78%, var(--ink));
  background-color: var(--paper);
  background-image:
    radial-gradient(circle, color-mix(in srgb, var(--accent) 13%, transparent), transparent 69%),
    radial-gradient(var(--grid-dot) .7px, transparent .9px);
  background-position: center;
  background-size: 100% 100%, 14px 14px;
}
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  svg { transition: transform .45s var(--ease-out-quint); }
  .project-art:hover svg { transform: scale(1.035); }
}
</style>
