<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  ArrowDownWideNarrow, ArrowUpRight, CircleDot, Clock3, FolderTree, LayoutGrid,
  Link2, List, Search, SearchX, Tag, X,
} from 'lucide-vue-next'
import NoteStatusBadge from '@/components/notes/NoteStatusBadge.vue'
import KnowledgeTree from '@/components/notes/KnowledgeTree.vue'
import FilterSelect from '@/components/notes/FilterSelect.vue'
import { useNotesStore, type SortKey } from '@/stores/notes'
import { STATUS_META } from '@/data/site'
import { formatDate } from '@/lib/format'
import { useSpotlight } from '@/composables/useInteractions'
import { cn } from '@/lib/utils'
import type { NoteMeta, NoteStatus } from '@/lib/notes/types'

const notes = useNotesStore()
const route = useRoute()
const { onPointerMove } = useSpotlight()

const query = ref('')
const view = ref<'grid' | 'list'>(localStorage.getItem('pressidian:notes-view') === 'grid' ? 'grid' : 'list')
const showTree = ref(false)

watch(view, (value) => {
  try {
    localStorage.setItem('pressidian:notes-view', value)
  } catch {
    /* storage unavailable */
  }
})

const SORTS: Array<{ key: SortKey; label: string }> = [
  { key: 'date', label: '最近更新' },
  { key: 'title', label: '标题' },
  { key: 'weight', label: '篇幅' },
  { key: 'degree', label: '关联度' },
]

const STATUSES: Array<{ key: NoteStatus | 'all'; label: string }> = [
  { key: 'all', label: '全部状态' },
  { key: 'evergreen', label: STATUS_META.evergreen.label },
  { key: 'growing', label: STATUS_META.growing.label },
  { key: 'seedling', label: STATUS_META.seedling.label },
]

const STATUS_KEYS = STATUSES.map((status) => status.key)

const tagOptions = computed(() => [
  { value: '全部', label: '全部主题' },
  ...notes.topTags.map((tag) => ({ value: tag.tag, label: tag.tag, hint: tag.count })),
])

const statusOptions = STATUSES.map((status) => ({ value: status.key, label: status.label }))
const sortOptions = SORTS.map((sort) => ({ value: sort.key, label: sort.label }))

const selectStatus = (value: string) => {
  notes.statusFilter = value as NoteStatus | 'all'
}

const selectSort = (value: string) => {
  notes.sortKey = value as SortKey
}

/**
 * `?status=evergreen` is how the homepage's maturity links hand off to this
 * page. Only a *known* value is applied: an absent or unrecognised query leaves
 * the store's persisted filter alone, so returning here without a query keeps
 * whatever the reader last chose.
 */
watch(
  () => route.query.status,
  (value) => {
    const key = typeof value === 'string' ? (value as NoteStatus) : null
    if (key && STATUS_KEYS.includes(key)) notes.statusFilter = key
  },
  { immediate: true },
)

const filtered = computed(() => {
  const keyword = query.value.trim()
  let list = keyword ? notes.search(keyword, 400) : notes.notes

  if (notes.activeTag !== '全部') {
    list = list.filter((note) => note.tags.includes(notes.activeTag))
  }
  if (notes.statusFilter !== 'all') {
    list = list.filter((note) => note.status === notes.statusFilter)
  }
  return keyword ? list : notes.sortNotes(list)
})

const hasFilters = computed(
  () => Boolean(query.value.trim()) || notes.activeTag !== '全部' || notes.statusFilter !== 'all',
)

const clearFilters = () => {
  query.value = ''
  notes.activeTag = '全部'
  notes.statusFilter = 'all'
}

const dateLabel = (note: NoteMeta) =>
  (note.dateSource === 'inferred' ? '~' : '') + formatDate(note.date)

const metrics = computed(() => {
  const { total, weight, links, minutes } = notes.stats
  const words = weight.toLocaleString('zh-CN', { notation: 'compact', maximumFractionDigits: 1 })
  return [
    { label: '公开笔记', value: total },
    { label: '总字数', value: words },
    { label: '双向关联', value: links },
    { label: '阅读时长', value: minutes, unit: '分钟' },
  ]
})
</script>

<template>
  <div class="shell-wide pt-10 pb-2 md:pt-16">
    <header class="flex flex-wrap items-end justify-between gap-5">
      <div>
        <p class="eyebrow">Knowledge base</p>
        <h1 class="mt-3 font-sans text-[clamp(2rem,4.3vw,3.25rem)] leading-tight font-semibold tracking-[-0.045em]">
          知识笔记
        </h1>
      </div>
      <dl class="flex w-full items-center justify-between divide-line text-xs text-muted sm:w-auto sm:divide-x sm:pb-1">
        <div
          v-for="stat in metrics"
          :key="stat.label"
          class="flex flex-col-reverse gap-0.5 first:pl-0 last:pr-0 sm:px-8"
        >
          <dt>{{ stat.label }}</dt>
          <dd class="text-base font-medium tracking-tight text-ink tabular-nums md:text-2xl">
            {{ stat.value }}
            <span v-if="stat.unit" class="text-xs font-normal tracking-normal text-muted">{{ stat.unit }}</span>
          </dd>
        </div>
      </dl>
    </header>

    <div class="sticky top-16 z-30 mt-6 flex flex-wrap items-center gap-2 border-y border-line bg-canvas/95 py-3 backdrop-blur-xl md:mt-9">
      <button
        type="button"
        aria-label="目录"
        title="目录"
        :aria-expanded="showTree"
        aria-controls="note-tree"
        :class="cn(
          'grid size-9 shrink-0 place-items-center rounded-[7px] border bg-paper transition-colors lg:hidden',
          showTree ? 'border-ember/50 text-ember' : 'border-line text-ink-soft',
        )"
        @click="showTree = !showTree"
      >
        <FolderTree :size="16" />
      </button>
      <label
        class="flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-[7px] border border-line bg-paper px-3 transition-colors focus-within:border-ember/60 focus-within:ring-2 focus-within:ring-ember/10 md:max-w-sm"
      >
        <Search :size="15" class="shrink-0 text-muted" />
        <input
          v-model="query"
          type="search"
          placeholder="搜索笔记…"
          title="搜索标题、摘要、标签或路径"
          class="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-faint"
          aria-label="搜索笔记"
        />
        <button
          v-if="query"
          type="button"
          class="cursor-pointer text-faint transition-colors hover:text-ember"
          aria-label="清空搜索"
          @click="query = ''"
        >
          <X :size="14" />
        </button>
      </label>

      <div class="order-last grid w-full grid-cols-3 gap-1.5 md:order-none md:ml-auto md:flex md:w-auto md:gap-2">
        <FilterSelect
          v-model="notes.activeTag"
          :options="tagOptions"
          label="筛选主题"
          :active="notes.activeTag !== '全部'"
        >
          <template #icon><Tag :size="14" class="hidden shrink-0 sm:block" /></template>
        </FilterSelect>
        <FilterSelect
          :model-value="notes.statusFilter"
          :options="statusOptions"
          label="筛选状态"
          :active="notes.statusFilter !== 'all'"
          @update:model-value="selectStatus"
        >
          <template #icon><CircleDot :size="14" class="hidden shrink-0 sm:block" /></template>
        </FilterSelect>
        <FilterSelect
          :model-value="notes.sortKey"
          :options="sortOptions"
          label="排序方式"
          align="right"
          @update:model-value="selectSort"
        >
          <template #icon><ArrowDownWideNarrow :size="15" class="hidden shrink-0 sm:block" /></template>
        </FilterSelect>
      </div>

      <div class="flex shrink-0 items-center gap-0.5 rounded-[7px] border border-line bg-paper-2 p-0.5 md:ml-2">
        <button
          v-for="option in [
            { key: 'list', label: '列表视图', icon: List },
            { key: 'grid', label: '网格视图', icon: LayoutGrid },
          ] as const"
          :key="option.key"
          type="button"
          :class="cn(
            'grid h-[30px] w-8 cursor-pointer place-items-center rounded-[5px] transition-colors',
            view === option.key ? 'bg-paper text-ink shadow-xs' : 'text-muted hover:text-ink',
          )"
          :aria-label="option.label"
          :aria-pressed="view === option.key"
          @click="view = option.key"
        >
          <component :is="option.icon" :size="16" />
        </button>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-5 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8 xl:grid-cols-[16.5rem_minmax(0,1fr)]">
      <aside
        id="note-tree"
        :class="cn('min-w-0 pt-4 lg:block lg:border-r lg:border-line lg:pr-4', !showTree && 'hidden')"
      >
        <div class="sticky top-36 max-h-[50svh] overflow-x-hidden overflow-y-auto lg:max-h-[calc(100svh-10rem)]">
          <KnowledgeTree />
        </div>
      </aside>

      <div class="min-w-0 pt-4">
        <div class="mb-2 flex h-9 items-center gap-3 text-xs text-muted">
          <h2 class="flex items-center gap-2 font-sans text-[13px] font-semibold tracking-normal text-ink" aria-live="polite">
            {{ hasFilters ? '筛选结果' : '全部笔记' }}
            <span class="rounded-[5px] bg-paper-3/65 px-1.5 font-mono text-[11px] font-normal text-ink-soft">
              {{ filtered.length }}
            </span>
          </h2>
          <button
            v-if="hasFilters"
            type="button"
            class="flex cursor-pointer items-center gap-1 text-ember transition-colors hover:text-ember-deep"
            @click="clearFilters"
          >
            <X :size="12" />
            清除筛选
          </button>
          <p
            class="ml-auto hidden text-xs tabular-nums sm:block"
            title="笔记日期取自正文或文件名，~ 表示推测日期。同步月份是上次拉取 Obsidian 仓库的时间。"
          >
            {{ notes.dateRange.span }} <span class="mx-1">·</span> 同步于 {{ notes.dateRange.syncedLabel }}
          </p>
        </div>

        <div v-if="filtered.length && view === 'grid'" class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <RouterLink
            v-for="note in filtered"
            :key="note.path"
            :to="note.path"
            class="spotlight group flex min-h-48 min-w-0 flex-col rounded-sm border border-line bg-paper p-4 transition-colors hover:border-line-strong"
            @pointermove="onPointerMove"
          >
            <div class="flex items-center justify-between gap-3 text-muted">
              <NoteStatusBadge :status="note.status" />
              <time class="text-xs tabular-nums" :datetime="note.date">{{ dateLabel(note) }}</time>
            </div>
            <h2
              v-tooltip="note.title"
              class="mt-4 line-clamp-2 font-sans text-base leading-snug font-semibold tracking-tight wrap-anywhere transition-colors group-hover:text-ember"
            >
              {{ note.title }}
            </h2>
            <p class="mt-1.5 line-clamp-2 text-[13px] leading-relaxed wrap-anywhere text-muted">
              {{ note.description }}
            </p>
            <div class="mt-auto flex items-center justify-between gap-3 pt-5 text-xs text-muted">
              <span class="truncate">{{ note.segments.slice(-2).join(' / ') || '笔记库' }}</span>
              <span class="flex shrink-0 items-center gap-2">
                {{ note.readingTime }} 分钟
                <ArrowUpRight :size="13" class="transition-colors group-hover:text-ember" />
              </span>
            </div>
          </RouterLink>
        </div>

        <div v-else-if="filtered.length" class="divide-y divide-line border-y border-line">
          <RouterLink
            v-for="note in filtered"
            :key="note.path"
            :to="note.path"
            class="group grid grid-cols-1 items-center gap-2 py-3.5 transition-colors hover:bg-paper/80 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-5 sm:px-2.5"
          >
            <div class="min-w-0">
              <div class="flex items-center gap-2.5">
                <h2
                  v-tooltip="note.title"
                  class="truncate font-sans text-[15px] leading-6 font-semibold tracking-tight transition-colors group-hover:text-ember"
                >
                  {{ note.title }}
                </h2>
                <span
                  v-if="note.tags.length"
                  class="max-w-[40%] shrink-0 truncate rounded-[5px] border border-line bg-paper/60 px-1.5 text-[11px] leading-[18px] text-muted"
                >
                  {{ note.tags.slice(0, 3).join(' / ') }}
                </span>
              </div>
              <p class="mt-1 truncate text-[13px] leading-5 text-muted">{{ note.description }}</p>
            </div>
            <div class="flex items-center gap-3 text-xs text-muted tabular-nums sm:gap-4 xl:gap-5">
              <NoteStatusBadge :status="note.status" class="sm:w-[4.375rem]" />
              <span class="hidden w-10 items-center gap-1.5 md:flex" :title="`${note.degree} 条关联`">
                <Link2 :size="14" /> {{ note.degree }}
              </span>
              <span class="inline-flex items-center gap-1.5 sm:w-[4.75rem]">
                <Clock3 :size="13" /> {{ note.readingTime }} 分钟
              </span>
              <time class="ml-auto text-right sm:w-[4.75rem]" :datetime="note.date">{{ dateLabel(note) }}</time>
              <ArrowUpRight
                :size="14"
                class="hidden text-faint transition-colors group-hover:text-ember lg:block"
              />
            </div>
          </RouterLink>
        </div>

        <div v-else class="border-t border-line px-4 py-16 text-center">
          <SearchX :size="24" class="mx-auto mb-3 text-muted" />
          <p class="text-base font-medium">
            {{ notes.stats.total === 0 ? '还没有公开笔记' : '没有找到匹配的笔记' }}
          </p>
          <p v-if="hasFilters" class="mt-1 text-sm text-muted">试试其他关键词，或清除筛选条件。</p>
          <button
            v-if="hasFilters"
            type="button"
            class="mt-5 cursor-pointer rounded-[7px] border border-line bg-paper px-4 py-2 text-[13px] transition-colors hover:border-line-strong hover:text-ember"
            @click="clearFilters"
          >
            清除筛选
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
input[type='search']::-webkit-search-cancel-button {
  display: none;
}
</style>
