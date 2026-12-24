<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowRight, ArrowUpRight, Github } from 'lucide-vue-next'
import ProjectArtwork from '@/components/ProjectArtwork.vue'
import { PROJECTS } from '@/data/site'
import { useSpotlight } from '@/composables/useInteractions'

const { onPointerMove } = useSpotlight()
const filters = ['全部', ...new Set(PROJECTS.map((project) => project.focus))]
const active = ref('全部')
const visible = computed(() =>
  active.value === '全部' ? PROJECTS : PROJECTS.filter((project) => project.focus === active.value),
)
</script>

<template>
  <div class="shell-wide pt-10 md:pt-16">
    <header class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">Selected work</p>
        <h1 class="mt-3 font-sans text-[clamp(2rem,4.3vw,3.25rem)] leading-tight font-semibold tracking-[-0.045em]">
          精选项目
        </h1>
      </div>
      <a
        href="https://github.com/DanoAndHolidays"
        target="_blank"
        rel="noreferrer"
        class="inline-flex items-center gap-2 py-1.5 text-[13px] text-ink-soft transition-colors hover:text-ember"
      >
        <Github :size="15" />
        GitHub
        <ArrowUpRight :size="14" />
      </a>
    </header>

    <div role="group" aria-label="按方向筛选项目" class="mt-7 flex items-center gap-x-5 border-b border-line md:mt-10 md:gap-x-8">
      <div class="flex min-w-0 flex-wrap gap-x-3 text-[12px] sm:gap-x-7 sm:text-[13px]">
        <button
          v-for="filter in filters"
          :key="filter"
          type="button"
          class="relative min-h-11 cursor-pointer text-muted transition-colors hover:text-ink aria-pressed:font-medium aria-pressed:text-ink"
          :aria-pressed="active === filter"
          @click="active = filter"
        >
          {{ filter }}
          <span v-if="filter === active" class="absolute inset-x-0 -bottom-px h-0.5 bg-ember" />
        </button>
      </div>
      <span aria-live="polite" class="ml-auto shrink-0 font-mono text-xs text-muted max-sm:sr-only">
        {{ visible.length }} 个已发布项目
      </span>
    </div>

    <section
      aria-label="项目列表"
      class="mt-6 grid gap-6"
      :class="{ 'lg:grid-cols-3': visible.length > 1 }"
    >
      <article
        v-for="project in visible"
        :key="project.id"
        class="spotlight group flex min-w-0 flex-col overflow-hidden rounded-[10px] border border-line transition-colors hover:border-line-strong md:flex-row"
        :class="{ 'lg:flex-col': visible.length > 1 }"
        @pointermove="onPointerMove"
      >
        <ProjectArtwork
          :project="project"
          class="border-b border-line md:w-[43%] md:shrink-0 md:border-r md:border-b-0"
          :class="{ 'lg:w-full lg:border-r-0 lg:border-b': visible.length > 1 }"
        />

        <div class="flex flex-1 flex-col p-5 xl:p-6">
          <p class="flex items-center gap-2.5 text-xs text-muted">
            <span class="font-mono text-ember">{{ project.index }}</span>
            <span class="h-2.5 w-px bg-line-strong" />
            {{ project.focus }}
          </p>
          <h2 class="mt-4 font-sans text-2xl leading-tight font-semibold tracking-[-0.035em]">
            {{ project.title }}
          </h2>
          <p class="mt-1.5 text-sm text-ink-soft">{{ project.tagline }}</p>
          <p class="mt-4 max-w-2xl text-[13px] leading-[1.85] text-muted">
            {{ project.description }}
          </p>

          <div class="mt-auto pt-5">
            <ul class="flex flex-wrap gap-1.5">
              <li
                v-for="tech in project.tech"
                :key="tech"
                class="rounded-[4px] border border-line bg-paper px-1.5 py-0.5 font-mono text-[11px] text-ink-soft"
              >
                {{ tech }}
              </li>
            </ul>
            <dl class="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs">
              <div v-for="fact in project.facts" :key="fact.label" class="flex gap-2">
                <dt class="text-muted">{{ fact.label }}</dt>
                <dd class="font-medium">{{ fact.value }}</dd>
              </div>
            </dl>

            <div class="mt-5 flex flex-wrap items-center gap-5 border-t border-line pt-4 text-[13px]">
              <a
                :href="project.demo"
                target="_blank"
                rel="noreferrer"
                :aria-label="project.title + ' 在线演示'"
                class="inline-flex items-center gap-1.5 py-1 text-ember transition-colors hover:text-ember-deep"
              >
                在线演示
                <ArrowUpRight :size="14" />
              </a>
              <a
                :href="project.code"
                target="_blank"
                rel="noreferrer"
                :aria-label="project.title + ' 查看代码'"
                class="inline-flex items-center gap-1.5 py-1 text-ink-soft transition-colors hover:text-ember"
              >
                <Github :size="14" />
                查看代码
              </a>
            </div>
          </div>
        </div>
      </article>
    </section>

    <aside class="mt-12 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-line pt-7 text-[13px] md:mt-16">
      <p class="text-muted">我也在参与维护 Vite DevTools，把开发过程中遇到的问题写成技术笔记。</p>
      <div class="flex items-center gap-6">
        <RouterLink to="/lab" class="inline-flex items-center gap-2 py-1 transition-colors hover:text-ember">
          狐狸实验室 <ArrowRight :size="14" />
        </RouterLink>
        <RouterLink to="/notes" class="inline-flex items-center gap-2 py-1 transition-colors hover:text-ember">
          技术笔记 <ArrowRight :size="14" />
        </RouterLink>
      </div>
    </aside>
  </div>
</template>
