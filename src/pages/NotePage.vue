<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  ArrowUpRight, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight,
  Clock3, FolderTree, Link2, ListTree, Share2,
} from 'lucide-vue-next'
import { useRoute } from 'vue-router'
import NoteStatusBadge from '@/components/notes/NoteStatusBadge.vue'
import KnowledgeTree from '@/components/notes/KnowledgeTree.vue'
import ContentLoading from '@/components/shell/ContentLoading.vue'
import { useNotesStore } from '@/stores/notes'
import { useDocumentStore } from '@/stores/documents'
import { prefetchNoteGroup } from '@/lib/notes/loader'
import { useClipboard, useActiveHeading } from '@/composables/useInteractions'
import { compactNumber, formatDate, relativeTime } from '@/lib/format'
import { cn } from '@/lib/utils'

const route = useRoute()
const notes = useNotesStore()
const documents = useDocumentStore()
const { copied, copy } = useClipboard()

const treeOpen = ref(false)
const tocOpen = ref(false)
const summaryOpen = ref(false)

// The route path *is* the note path — `pathMatch(.*)*` keeps slashes intact.
const notePath = computed(() => decodeURIComponent(route.path).replace(/\/$/, ''))
const note = computed(() => notes.byPath.get(notePath.value))

const document_ = computed(() => documents.cache.get(notePath.value))
const loading = computed(() => documents.isPending(notePath.value))
const failure = computed(() => documents.errorOf(notePath.value))
const headings = computed(() => document_.value?.headings ?? [])
const activeHeading = useActiveHeading(headings)

// Often the file starts with the same title shown in the page header. Only
// collapse exact plain-text duplicates, preserving any rich heading markup.
const repeatsTitle = computed(() =>
  note.value && document_.value?.html.startsWith(`<h1>${note.value.title}</h1>`),
)

const related = computed(() => notes.relatedOf(notePath.value))
const neighbours = computed(() => notes.neighboursOf(notePath.value))
const backlinks = computed(() =>
  notes.notes.filter((entry) => entry.related.some((relation) => relation.path === notePath.value)).slice(0, 6),
)

// Load (once) whenever the route settles on a note.
const load = async (path: string) => {
  if (!path || documents.isCached(path)) return
  await documents.load(path)
}

watch(
  notePath,
  (path) => {
    treeOpen.value = false
    tocOpen.value = false
    summaryOpen.value = false
    window.scrollTo({ top: 0 })
    void load(path)
  },
  { immediate: true },
)

// Copies the full address, hash included — under hash routing the route lives
// in `location.hash`, so `pathname` alone would share the site root.
const share = () => copy(window.location.href)
</script>

<template>
  <div class="shell-wide grid grid-cols-1 gap-10 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[16.5rem_minmax(0,1fr)_13rem] xl:gap-12">
    <aside class="hidden min-w-0 border-r border-line pt-8 pr-4 lg:block">
      <div class="sticky top-24 max-h-[calc(100svh-7rem)] overflow-x-hidden overflow-y-auto">
        <RouterLink
          to="/notes"
          class="mb-4 flex items-center gap-1.5 border-b border-line px-2 pb-4 text-[13px] text-muted transition-colors hover:text-ember"
        >
          <ChevronLeft :size="14" /> 返回笔记库
        </RouterLink>
        <KnowledgeTree />
      </div>
    </aside>

    <article class="min-w-0 pt-5 md:pt-8">
      <nav class="mb-5 flex items-center gap-3 text-[13px] text-muted xl:hidden" aria-label="阅读导航">
        <RouterLink to="/notes" class="mr-auto flex items-center gap-1 transition-colors hover:text-ember lg:hidden">
          <ChevronLeft :size="14" /> 笔记库
        </RouterLink>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-xs border border-line bg-paper px-2.5 py-1.5 transition-colors aria-expanded:border-ember/50 aria-expanded:text-ember lg:hidden"
          :aria-expanded="treeOpen"
          @click="treeOpen = !treeOpen; tocOpen = false"
        >
          <FolderTree :size="14" /> 目录
        </button>
        <button
          v-if="headings.length"
          type="button"
          class="inline-flex items-center gap-1.5 rounded-xs border border-line bg-paper px-2.5 py-1.5 transition-colors aria-expanded:border-ember/50 aria-expanded:text-ember lg:ml-auto"
          :aria-expanded="tocOpen"
          @click="tocOpen = !tocOpen; treeOpen = false"
        >
          <ListTree :size="14" /> 大纲
        </button>
      </nav>

      <div v-if="treeOpen" class="mb-6 max-h-[50svh] overflow-y-auto rounded-sm border border-line bg-paper p-2 lg:hidden">
        <KnowledgeTree />
      </div>
      <div v-if="tocOpen && headings.length" class="mb-6 max-h-[50svh] overflow-y-auto rounded-sm border border-line bg-paper p-4 xl:hidden">
        <RouterLink
          v-for="heading in headings"
          :key="heading.id"
          :to="{ path: route.path, hash: `#${heading.id}` }"
          custom
          v-slot="{ href, navigate }"
        >
          <a
            :href="href"
            class="block py-1.5 text-[13px] wrap-anywhere text-ink-soft hover:text-ember"
            :style="{ paddingLeft: `${(heading.depth - 2) * 12}px` }"
            @click="navigate($event); tocOpen = false"
          >
            {{ heading.text }}
          </a>
        </RouterLink>
      </div>

      <header v-if="note" class="border-b border-line pb-6">
        <div class="flex items-center justify-between gap-4 text-xs text-muted">
          <div v-tooltip="note.segments.join(' / ')" class="truncate">
            <template v-for="(segment, index) in note.segments" :key="index">
              <ChevronRight v-if="index" :size="12" class="mx-1 inline-block text-faint" />
              {{ segment }}
            </template>
            <span v-if="!note.segments.length">笔记库</span>
          </div>
          <button
            type="button"
            class="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xs border border-line bg-paper px-2.5 py-1.5 transition-colors hover:border-line-strong hover:text-ink"
            @click="share"
          >
            <Check v-if="copied" :size="13" class="text-jade" />
            <Share2 v-else :size="13" />
            {{ copied ? '已复制链接' : '分享' }}
          </button>
        </div>

        <h1 class="mt-5 font-sans text-[clamp(1.75rem,3.5vw,2.5rem)] leading-tight font-semibold tracking-[-0.04em] wrap-anywhere">
          {{ note.title }}
        </h1>

        <div class="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2.5 text-xs text-muted tabular-nums">
          <NoteStatusBadge :status="note.status" />
          <time
            :datetime="note.date"
            class="inline-flex items-center gap-1.5"
            :title="note.dateSource === 'inferred' ? '从笔记内容推测的日期' : relativeTime(note.date)"
          >
            <CalendarDays :size="13" />
            {{ note.dateSource === 'inferred' ? '~' : '' }}{{ formatDate(note.date) }}
          </time>
          <span class="inline-flex items-center gap-1.5"><Clock3 :size="13" /> {{ note.readingTime }} 分钟</span>
          <span>{{ compactNumber(note.weight) }} 字</span>
          <span v-if="note.degree" class="inline-flex items-center gap-1.5"><Link2 :size="14" /> {{ note.degree }} 条关联</span>
          <button
            v-if="note.description"
            type="button"
            class="inline-flex cursor-pointer items-center gap-1 transition-colors hover:text-ember sm:ml-auto"
            :aria-expanded="summaryOpen"
            aria-controls="note-summary"
            @click="summaryOpen = !summaryOpen"
          >
            摘要
            <ChevronDown :size="13" class="transition-transform" :class="summaryOpen && 'rotate-180'" />
          </button>
        </div>
        <p
          v-if="note.description"
          v-show="summaryOpen"
          id="note-summary"
          class="mt-4 text-sm leading-relaxed wrap-anywhere text-ink-soft"
        >
          {{ note.description }}
        </p>
      </header>

      <!-- body -->
      <ContentLoading v-if="loading" />

      <div
        v-else-if="failure"
        class="my-12 rounded-sm border border-dashed border-line-strong/70 px-6 py-14 text-center"
      >
        <p class="font-medium text-xl">这篇笔记暂时无法渲染。</p>
        <p class="mt-2 font-mono text-[0.72rem] text-faint">{{ failure }}</p>
      </div>

      <div
        v-else-if="document_"
        class="prose-pressidian mt-8"
        :class="{ 'repeats-title': repeatsTitle }"
        v-html="document_.html"
      />

      <div v-else class="my-12 text-center text-muted">没有找到这篇笔记。</div>

      <!-- prev / next -->
      <nav
        v-if="neighbours.previous || neighbours.next"
        class="mt-16 grid gap-3 border-t border-line pt-8 sm:grid-cols-2"
        aria-label="相邻笔记"
      >
        <RouterLink
          v-if="neighbours.previous"
          :to="neighbours.previous.path"
          class="group rounded-sm border border-line bg-paper p-4 transition-colors hover:border-line-strong"
          @pointerenter="prefetchNoteGroup(neighbours.previous.path)"
        >
          <span class="text-xs text-muted">上一篇</span>
          <p class="mt-2 text-[15px] font-medium wrap-anywhere leading-snug transition-colors group-hover:text-ember">
            {{ neighbours.previous.title }}
          </p>
        </RouterLink>
        <RouterLink
          v-if="neighbours.next"
          :to="neighbours.next.path"
          class="group rounded-sm border border-line bg-paper p-4 text-right transition-colors hover:border-line-strong sm:col-start-2"
          @pointerenter="prefetchNoteGroup(neighbours.next.path)"
        >
          <span class="text-xs text-muted">下一篇</span>
          <p class="mt-2 text-[15px] font-medium wrap-anywhere leading-snug transition-colors group-hover:text-ember">
            {{ neighbours.next.title }}
          </p>
        </RouterLink>
      </nav>

      <!-- related + backlinks -->
      <section v-if="related.length || backlinks.length" class="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2">
        <div v-if="related.length">
          <p class="eyebrow flex items-center gap-2">
            <Link2 :size="12" /> 关联笔记
          </p>
          <ul class="mt-2 grid grid-cols-1 divide-y divide-line">
            <li v-for="entry in related" :key="entry.note.path">
              <RouterLink
                :to="entry.note.path"
                class="group flex items-start gap-2.5 py-3"
              >
                <ArrowUpRight :size="13" class="mt-1 shrink-0 text-ember" />
                <span class="min-w-0">
                  <span class="block truncate text-[0.86rem] transition-colors group-hover:text-ember">
                    {{ entry.note.title }}
                  </span>
                  <span class="block font-mono text-[0.7rem] text-faint">{{ entry.relation }}</span>
                </span>
              </RouterLink>
            </li>
          </ul>
        </div>

        <div v-if="backlinks.length">
          <p class="eyebrow">反向链接</p>
          <ul class="mt-2 grid grid-cols-1 divide-y divide-line">
            <li v-for="entry in backlinks" :key="entry.path">
              <RouterLink
                :to="entry.path"
                class="group flex items-start gap-2.5 py-3"
              >
                <span class="mt-1 size-1.5 shrink-0 rounded-full bg-jade" aria-hidden="true" />
                <span class="min-w-0">
                  <span class="block truncate text-[0.86rem] transition-colors group-hover:text-ember">
                    {{ entry.title }}
                  </span>
                  <span class="block font-mono text-[0.7rem] text-faint">
                    {{ entry.segments.slice(-2).join(' / ') || '笔记库' }}
                  </span>
                </span>
              </RouterLink>
            </li>
          </ul>
        </div>
      </section>
    </article>

    <!-- ============ RIGHT: outline ============ -->
    <aside class="hidden min-w-0 pt-8 xl:block">
      <div class="sticky top-24 max-h-[calc(100svh-7rem)] min-w-0 overflow-x-hidden overflow-y-auto">
        <p class="flex items-center gap-2 text-[13px] font-semibold"><ListTree :size="15" class="text-muted" /> 本页大纲</p>
        <!--
          `custom` + slot rather than a bare `<a href="#id">`.

          Under hash history the route itself lives in the fragment, so a
          plain fragment href *replaces* the route with the heading id —
          clicking an outline entry used to land on the 404 page. The slot's
          `href` is the router-resolved one (`#/notes/…/note#heading`), which
          keeps open-in-new-tab honest, and `navigate` performs the route
          change that `scrollBehavior` turns into a smooth scroll.

          `custom` also keeps RouterLink from stamping every entry with
          `router-link-active` / `aria-current="page"` — all of them share the
          current path, so all of them would claim to be the current page.
        -->
        <nav v-if="headings.length" class="mt-4 border-l border-line" aria-label="本页大纲">
          <RouterLink
            v-for="heading in headings"
            :key="heading.id"
            :to="{ path: route.path, hash: `#${heading.id}` }"
            custom
            v-slot="{ href, navigate }"
          >
            <a
              :href="href"
              v-tooltip="heading.text"
              :class="
                cn(
                  '-ml-px block truncate border-l-2 py-1.5 pr-2 text-[13px] leading-snug transition-colors',
                  activeHeading === heading.id
                    ? 'border-ember text-ember'
                    : 'border-transparent text-muted hover:border-line-strong hover:text-ink',
                )
              "
              :style="{ paddingLeft: `${10 + (heading.depth - 2) * 11}px` }"
              @click="navigate"
            >
              {{ heading.text }}
            </a>
          </RouterLink>
        </nav>
        <p v-else class="mt-4 text-[0.76rem] text-faint">这篇笔记没有分级标题。</p>

        <div v-if="note" class="mt-8 border-t border-line pt-5 text-xs">
          <p class="text-[13px] font-semibold">笔记信息</p>
          <dl class="mt-4 grid min-w-0 gap-3 text-muted">
            <div class="flex items-center justify-between gap-3">
              <dt>状态</dt>
              <dd><NoteStatusBadge :status="note.status" class="text-ink-soft" /></dd>
            </div>
            <div v-if="note.date" class="flex items-center justify-between gap-3">
              <dt>日期</dt>
              <dd class="tabular-nums text-ink-soft">
                <span
                  v-if="note.dateSource === 'inferred'"
                  v-tooltip.always="'这个日期是从正文或文件名推测出来的'"
                  class="mr-1 rounded border border-line px-1 py-0.5 text-[11px] text-muted"
                >
                  推测
                </span>
                {{ formatDate(note.date) }}
              </dd>
            </div>
            <div v-if="note.readingTime" class="flex items-center justify-between gap-3">
              <dt>阅读时长</dt>
              <dd class="text-ink-soft">{{ note.readingTime }} 分钟</dd>
            </div>
            <div v-if="note.weight" class="flex items-center justify-between gap-3">
              <dt>字数</dt>
              <dd class="text-ink-soft">{{ compactNumber(note.weight) }}</dd>
            </div>
            <div v-if="note.degree" class="flex items-center justify-between gap-3">
              <dt>关联</dt>
              <dd class="text-ink-soft">{{ note.degree }} 条</dd>
            </div>
            <div v-if="note.segments.length" class="flex min-w-0 items-center justify-between gap-3">
              <dt class="shrink-0">路径</dt>
              <dd class="truncate text-ink-soft" v-tooltip="note.segments.join(' / ')">
                {{ note.segments.join(' / ') }}
              </dd>
            </div>
          </dl>

          <ul v-if="note.tags.length" aria-label="标签" class="mt-4 flex min-w-0 flex-wrap gap-1.5">
            <li
              v-for="tag in note.tags"
              :key="tag"
              v-tooltip="tag"
              class="max-w-full truncate rounded-[5px] border border-line bg-paper/60 px-2 py-1 text-muted"
            >
              {{ tag }}
            </li>
          </ul>
        </div>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.prose-pressidian {
  --radius-md: 10px;
}

.prose-pressidian :deep(:is(h1, h2, h3, h4)) {
  font-family: var(--font-sans);
  font-weight: 600;
  line-height: 1.45;
  letter-spacing: -0.025em;
}

.prose-pressidian :deep(h2) {
  margin-top: 2em;
  border-bottom: none;
  padding-bottom: 0;
}

.prose-pressidian :deep(h2)::before {
  content: none;
}

.prose-pressidian.repeats-title > :deep(h1:first-child) {
  display: none;
}

.prose-pressidian > :deep(:first-child),
.prose-pressidian.repeats-title > :deep(h1:first-child + *) {
  margin-top: 0;
}
</style>
