<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Github, Menu, Moon, Search, Sun, X } from 'lucide-vue-next'
import DanoWordmark from './DanoWordmark.vue'
import InteractiveHoverLinks from '@/components/ui/interactive-hover-links/InteractiveHoverLinks.vue'
import { NAV_HOVER_LINKS, NAV_ITEMS } from '@/data/site'
import { useUiStore } from '@/stores/ui'
import { useNotesStore } from '@/stores/notes'
import { useScrollLock } from '@/composables/useInteractions'

const ui = useUiStore()
const notes = useNotesStore()
const route = useRoute()

const scrolled = ref(false)
const isMac = ref(false)
const navigationDialog = ref<HTMLDialogElement | null>(null)
useScrollLock(computed(() => ui.navOpen))

const onNavigationKeydown = (event: KeyboardEvent) => {
  if (event.key !== 'Tab') return
  const controls = navigationDialog.value?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]')
  const first = controls?.[0]
  const last = controls?.[controls.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last?.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first?.focus()
  }
}

watch(
  () => ui.navOpen,
  (open) => {
    if (open) navigationDialog.value?.showModal()
    else navigationDialog.value?.close()
  },
  { flush: 'post' },
)

const onScroll = () => {
  scrolled.value = window.scrollY > 12
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  isMac.value = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
})

onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))

watch(
  () => route.fullPath,
  () => {
    ui.navOpen = false
  },
)

const shortcutLabel = computed(() => (isMac.value ? '⌘K' : 'Ctrl K'))
</script>

<template>
  <header
    class="site-header fixed inset-x-0 top-0 z-50"
    :class="{ 'is-scrolled': scrolled }"
  >
    <div class="shell-wide header-inner">
      <RouterLink to="/" class="brand" aria-label="Pressidian 首页">
        <DanoWordmark class="w-[64px] text-ember" />
        <span aria-hidden="true" />
        Pressidian
      </RouterLink>

      <nav class="primary-nav" aria-label="主导航">
        <RouterLink
          v-for="item in NAV_ITEMS"
          :key="item.key"
          :to="item.to"
          :class="{ 'is-current': route.name === 'note' && item.key === 'notes' }"
        >
          {{ item.shortLabel }}
        </RouterLink>
      </nav>

      <div class="header-actions">
        <button type="button" class="search-trigger" aria-label="搜索笔记和项目" @click="ui.openPalette()">
          <Search :size="16" />
          <span>搜索…</span>
          <kbd>{{ shortcutLabel }}</kbd>
        </button>
        <a
          class="icon-link github-link"
          href="https://github.com/DanoAndHolidays"
          target="_blank"
          rel="noreferrer"
          aria-label="Dano 的 GitHub"
        >
          <Github :size="17" />
        </a>
        <button
          type="button"
          class="icon-link"
          :aria-label="ui.isDark ? '切换到亮色模式' : '切换到深色模式'"
          @click="ui.toggleTheme()"
        >
          <Transition name="swap" mode="out-in">
            <Sun v-if="ui.isDark" :size="18" key="sun" />
            <Moon v-else :size="17" key="moon" />
          </Transition>
        </button>
        <button
          type="button"
          class="icon-link menu-trigger"
          :aria-expanded="ui.navOpen"
          aria-controls="site-navigation"
          aria-haspopup="dialog"
          aria-label="打开导航"
          @click="ui.navOpen = !ui.navOpen"
        >
          <Menu :size="19" />
        </button>
      </div>
    </div>
  </header>

  <Teleport to="body">
    <dialog
      id="site-navigation"
      ref="navigationDialog"
      class="navigation-dialog"
      aria-labelledby="navigation-title"
      @keydown="onNavigationKeydown"
      @cancel.prevent="ui.navOpen = false"
      @close="ui.navOpen = false"
    >
      <div class="shell-wide flex min-h-[var(--header-height)] items-center justify-between gap-4 border-b border-line">
        <span class="flex items-center gap-2.5">
          <DanoWordmark class="w-[66px]" />
          <span class="font-semibold text-[1.05rem] tracking-[-0.04em]">Pressidian</span>
        </span>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="grid size-9 place-items-center rounded-full border border-line text-ink-soft hover:text-ember focus-ring"
            :aria-label="ui.isDark ? '切换到亮色模式' : '切换到深色模式'"
            @click="ui.toggleTheme()"
          >
            <Sun v-if="ui.isDark" :size="15" />
            <Moon v-else :size="15" />
          </button>
          <button
            type="button"
            class="flex h-9 items-center gap-2 rounded-full border border-line px-3 text-[0.8rem] text-ink-soft hover:border-ember/50 hover:text-ember focus-ring"
            aria-label="关闭导航"
            autofocus
            @click="ui.navOpen = false"
          >
            <span>关闭</span>
            <X :size="16" />
          </button>
        </div>
      </div>
      <div v-if="ui.navOpen" class="navigation-content">
        <div class="mb-4 flex items-end justify-between gap-4 md:mb-6">
          <div>
            <p class="eyebrow mb-2">Explore the garden</p>
            <h2 id="navigation-title" class="text-lg text-ink-soft">去花园里走走。</h2>
          </div>
          <span class="hidden font-mono text-[0.7rem] tracking-[0.12em] text-muted sm:block">
            01 — {{ String(NAV_HOVER_LINKS.length).padStart(2, '0') }}
          </span>
        </div>
        <InteractiveHoverLinks :links="NAV_HOVER_LINKS" @navigate="ui.navOpen = false" />
        <div class="mt-6 flex flex-wrap items-center justify-between gap-3 text-[0.7rem] text-muted">
          <p class="font-mono tracking-[0.06em]">
            {{ notes.stats.total }} 篇笔记 · {{ notes.stats.links }} 条关联
          </p>
          <span class="hidden sm:inline">按 Esc 返回 · 保持好奇，慢慢探索</span>
        </div>
      </div>
    </dialog>
  </Teleport>
</template>

<style scoped>
.site-header {
  color: var(--ink);
  background: var(--canvas);
  border-bottom: 1px solid var(--line);
  transition: background .2s;
}
.site-header.is-scrolled {
  background: var(--header-glass);
  backdrop-filter: blur(18px);
}
.header-inner, .brand, .primary-nav, .header-actions, .search-trigger, .icon-link {
  display: flex;
  align-items: center;
}
.header-inner {
  height: calc(var(--header-height) - 1px);
  justify-content: space-between;
}
.brand {
  gap: 13px;
  font-size: 17px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: -.035em;
}
.brand span {
  width: 1px;
  height: 18px;
  background: var(--line-strong);
  transform: skew(-15deg);
}
.primary-nav, .header-actions { gap: 4px; }
.primary-nav a, .header-actions > * {
  border-radius: 7px;
  color: var(--ink-soft);
  transition: background .16s, color .16s, border-color .16s;
}
.primary-nav a {
  padding: 5px 15px;
  font-size: 13px;
  font-weight: 500;
}
.primary-nav a:hover, .icon-link:hover {
  background: var(--paper);
  color: var(--ink);
}
.primary-nav .router-link-active, .primary-nav .is-current {
  color: var(--ink);
  background: var(--paper-2);
}
.icon-link { width: 34px; height: 34px; justify-content: center; }
.menu-trigger { display: none; }
.header-actions .search-trigger {
  width: clamp(142px, 13vw, 186px);
  height: 32px;
  gap: 9px;
  border: 1px solid var(--line);
  background: color-mix(in srgb, var(--paper) 68%, transparent);
  box-shadow: var(--shadow-xs);
  color: var(--muted);
  padding: 0 7px 0 10px;
  font-size: 12px;
  margin-right: 9px;
}
.search-trigger:hover { border-color: var(--line-strong); color: var(--ink); }
.search-trigger kbd {
  margin-left: auto;
  padding: 1px 5px;
  font: 11px/1.35 var(--font-sans);
  color: var(--muted);
  border: 1px solid var(--line);
  border-radius: 4px;
  background: var(--canvas);
}
@media (max-width: 960px) {
  .primary-nav a { padding-inline: 10px; }
  .header-actions .search-trigger {
    background: transparent;
    border: 0;
    width: 34px;
    height: 34px;
    margin: 0;
    padding: 0;
    justify-content: center;
    color: var(--ink-soft);
    box-shadow: none;
  }
  .search-trigger span, .search-trigger kbd { display: none; }
}
@media (max-width: 760px) {
  .primary-nav, .github-link { display: none; }
  .menu-trigger { display: flex; }
  .header-actions { margin-right: -7px; }
  .brand { gap: 10px; font-size: 16px; }
  .brand svg { width: 55px; }
}
@media (max-width: 350px) {
  .brand { font-size: 0; }
  .brand span { display: none; }
}

.swap-enter-active,
.swap-leave-active {
  transition:
    opacity 0.25s ease,
    transform 0.35s var(--ease-spring);
}
.swap-enter-from {
  opacity: 0;
  transform: rotate(-70deg) scale(0.6);
}
.swap-leave-to {
  opacity: 0;
  transform: rotate(70deg) scale(0.6);
}

.navigation-dialog {
  position: fixed;
  inset: 0;
  width: 100%;
  max-width: none;
  height: 100dvh;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: var(--canvas);
  color: var(--ink);
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.navigation-dialog::backdrop { background: var(--canvas); }
.navigation-dialog[open] { animation: fade-in 0.25s ease both; }
.navigation-content {
  width: min(100% - 3rem, 64rem);
  margin-inline: auto;
  padding-block: clamp(1.5rem, 4vh, 3rem);
}
@media (max-width: 640px) {
  .navigation-content { padding-block: 1.5rem; }
}
</style>
