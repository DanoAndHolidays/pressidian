<script setup lang="ts">
import { computed } from 'vue'
import type { NoteStatus } from '@/lib/notes/types'
import { STATUS_META } from '@/data/site'
import { cn } from '@/lib/utils'

const props = withDefaults(
  defineProps<{
    /** Falls back to the seedling stage when the index has no value yet. */
    status?: NoteStatus | null
    /** `dot` is an inline status, `chip` a tinted label, `text` muted. */
    variant?: 'dot' | 'chip' | 'text'
    class?: string
  }>(),
  { status: null, variant: 'dot', class: undefined },
)

const meta = computed(() => STATUS_META[props.status ?? 'seedling'] ?? STATUS_META.seedling)
</script>

<template>
  <span
    :class="
      cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap font-sans text-xs tracking-normal',
        variant === 'text' && 'text-muted',
        variant === 'chip' && 'status-chip rounded-xs border px-2 py-0.5 font-medium',
        $props.class,
      )
    "
    :style="{ '--status-color': `var(--${meta.tone})` }"
    :title="meta.hint"
  >
    <svg
      width="14" height="14" viewBox="0 0 16 16" fill="none"
      stroke="var(--status-color)" stroke-width="1.6" aria-hidden="true"
    >
      <template v-if="status === 'evergreen'">
        <circle cx="8" cy="8" r="7" stroke="none" fill="var(--status-color)" />
        <path d="m4.75 8 2.15 2.15 4.35-4.35" stroke="var(--canvas)" stroke-linecap="round" stroke-linejoin="round" />
      </template>
      <template v-else-if="status === 'growing'">
        <circle cx="8" cy="8" r="6.5" />
        <path d="M8 3.5a4.5 4.5 0 0 1 0 9Z" stroke="none" fill="var(--status-color)" />
      </template>
      <circle v-else cx="8" cy="8" r="6.5" stroke-dasharray="2.55 1.53" />
    </svg>
    {{ meta.label }}
  </span>
</template>

<style scoped>
.status-chip {
  border-color: color-mix(in oklab, var(--status-color) 25%, var(--line));
  color: color-mix(in oklab, var(--status-color) 64%, var(--ink));
  background: color-mix(in oklab, var(--status-color) 8%, transparent);
}
</style>
