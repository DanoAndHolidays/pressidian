<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  ArrowRight, ArrowUpRight, BookOpen, Box, ChevronLeft, ChevronRight,
  FileText, Github, Layers, Orbit, Sprout,
} from 'lucide-vue-next'
import ProjectArtwork from '@/components/ProjectArtwork.vue'
import NoteStatusBadge from '@/components/notes/NoteStatusBadge.vue'
import ContributionCalendar from '@/components/ui/contribution-calendar/ContributionCalendar.vue'
import DecryptText from '@/components/ui/decrypt-text/DecryptText.vue'
import PixelPlanet from '@/components/ui/pixel-planet/PixelPlanet.vue'
import { PROFILE, PROJECTS, STATUS_META } from '@/data/site'
import { useNotesStore } from '@/stores/notes'
import { formatDate } from '@/lib/format'
import type { NoteStatus } from '@/lib/notes/types'

const notes = useNotesStore()
const recent = computed(() => notes.recent.slice(0, 5))
const stages = Object.keys(STATUS_META) as NoteStatus[]
const projectIndex = ref(0)
const project = computed(() => PROJECTS[projectIndex.value])

function changeProject(step: number) {
  projectIndex.value = (projectIndex.value + step + PROJECTS.length) % PROJECTS.length
}
</script>

<template>
  <div class="home-page">
    <section class="hero" aria-labelledby="home-title">
      <div class="shell-wide hero-inner">
        <div class="hero-copy">
          <p class="garden-label"><Orbit :size="17" /> Dano’s Digital Garden</p>
          <h1 id="home-title">
            <DecryptText
              v-for="(line, i) in ['让作品与想法，', '一起生长。']"
              :key="line"
              as="span"
              :text="line"
              trigger="mount"
              :stagger="36"
              :start-delay="140 + i * 210"
              :loop="false"
              :retrigger-on-hover="false"
              :glow="false"
            />
          </h1>
          <p class="intro">
            我是 <strong>{{ PROFILE.name }}</strong>，一名在{{ PROFILE.city }}写代码的{{ PROFILE.role }}。<br />
            在这里分享技术笔记、开源项目和交互实验。
          </p>
          <div class="hero-actions">
            <RouterLink to="/notes" class="action primary">
              浏览笔记 <ArrowRight :size="16" />
            </RouterLink>
            <RouterLink to="/about" class="action secondary">
              关于我 <ArrowUpRight :size="16" />
            </RouterLink>
          </div>
        </div>
        <div class="hero-visual">
          <PixelPlanet />
        </div>
      </div>
    </section>

    <div class="shell-wide">
      <div class="highlights">
        <section class="recent" aria-labelledby="recent-title">
          <header class="section-heading">
            <h2 id="recent-title"><BookOpen :size="19" /> 最近笔记</h2>
            <RouterLink class="see-all" to="/notes">
              全部 {{ notes.stats.total }} 篇 <ArrowRight :size="14" />
            </RouterLink>
          </header>
          <div v-if="recent.length" class="note-list">
            <RouterLink v-for="note in recent" :key="note.path" :to="note.path" class="note-row">
              <FileText :size="16" class="note-icon" />
              <span class="truncate" v-tooltip="note.title">{{ note.title }}</span>
              <span class="note-tag" v-if="note.tags.length">{{ note.tags[0] }}</span>
              <time :datetime="note.date">{{ note.dateSource === 'inferred' ? '~' : '' }}{{ formatDate(note.date) }}</time>
              <ArrowUpRight :size="14" class="row-arrow" />
            </RouterLink>
          </div>
          <p v-else class="py-6 text-sm text-muted">还没有公开笔记。</p>
        </section>

        <section v-if="project" class="featured" aria-labelledby="project-title">
          <header class="section-heading">
            <h2 id="project-title"><Box :size="20" /> 精选项目</h2>
            <RouterLink class="see-all" to="/projects">全部项目 <ArrowRight :size="14" /></RouterLink>
          </header>
          <div
            class="showcase"
            @keydown.left.prevent="changeProject(-1)"
            @keydown.right.prevent="changeProject(1)"
          >
            <a :href="project.demo" target="_blank" rel="noreferrer" aria-live="polite">
              <ProjectArtwork :key="project.id" :project="project" class="featured-art" />
              <div class="project-caption">
                <h3>{{ project.title }} <ArrowUpRight :size="15" /></h3>
                <p>{{ project.tagline }}</p>
              </div>
            </a>
            <div v-if="PROJECTS.length > 1" class="project-actions">
              <button type="button" aria-label="上一个项目" @click="changeProject(-1)">
                <ChevronLeft :size="16" />
              </button>
              <button type="button" aria-label="下一个项目" @click="changeProject(1)">
                <ChevronRight :size="16" />
              </button>
            </div>
          </div>
        </section>
      </div>

      <section class="stage-strip" aria-labelledby="stages-title">
        <h2 id="stages-title"><Sprout :size="18" /> 笔记生长阶段</h2>
        <RouterLink
          v-for="key in stages"
          :key="key"
          :to="{ path: '/notes', query: { status: key } }"
          class="stage"
        >
          <NoteStatusBadge :status="key" />
          <span class="stage-count">{{ notes.stats.statusCount[key] }} 篇</span>
          <ArrowUpRight :size="14" class="row-arrow" />
        </RouterLink>
      </section>

      <section class="contributions" aria-labelledby="contributions-title">
        <ContributionCalendar v-slot="{ total }" username="DanoAndHolidays">
          <div class="section-heading contribution-heading">
            <h2 id="contributions-title">
              <a href="https://github.com/DanoAndHolidays" target="_blank" rel="noreferrer" aria-label="开源足迹，前往 GitHub">
                <Github :size="20" /> 开源足迹 <ArrowUpRight :size="14" />
              </a>
              <span v-if="total != null" class="contribution-total" aria-live="polite">
                {{ total.toLocaleString() }} 次贡献
              </span>
            </h2>
          </div>
        </ContributionCalendar>
      </section>

      <section class="profile" aria-labelledby="profile-title">
        <header class="section-heading">
          <h2 id="profile-title"><Layers :size="19" /> 近况</h2>
          <RouterLink class="see-all" to="/about">完整经历 <ArrowRight :size="14" /></RouterLink>
        </header>
        <dl class="profile-facts">
          <div><dt>工作</dt><dd>{{ PROFILE.currently }}</dd></div>
          <div><dt>开源</dt><dd>{{ PROFILE.openSource }}</dd></div>
          <div><dt>教育</dt><dd>{{ PROFILE.education }}</dd></div>
        </dl>
      </section>
    </div>
  </div>
</template>

<style scoped>
.hero { container-type: inline-size; }
.hero-inner {
  /* Preserve the original .91fr / 1fr framing: the ASCII grid is sized in CSS pixels. */
  --planet-frame: min(100cqi - 3rem, 78rem);
  --planet-gap: clamp(32px, 5vw, 88px);
  display: grid;
  grid-template-columns: minmax(0, 1fr) calc((var(--planet-frame) - var(--planet-gap)) / 1.91);
  align-items: center;
  position: relative;
  min-height: clamp(452px, 39vw, 548px);
}
.hero-copy {
  position: relative;
  z-index: 1;
  padding: clamp(60px, 5.5vw, 86px) 0;
  width: fit-content;
}
.garden-label {
  display: flex;
  align-items: center;
  gap: 10px;
  font: 500 12px/1.5 var(--font-mono);
  color: var(--ember);
  text-transform: uppercase;
  letter-spacing: .1em;
}
#home-title {
  margin-block: 23px 20px;
  font-size: clamp(44px, 5.15vw, 74px);
  line-height: 1.16;
  letter-spacing: -.058em;
  font-weight: 700;
  white-space: nowrap;
}
#home-title :deep(.pd-decrypt) {
  font: inherit;
  letter-spacing: inherit;
  text-wrap: nowrap;
}
#home-title :deep([data-char='，']) { color: var(--ink-soft); }
#home-title :deep([data-char='生']),
#home-title :deep([data-char='长']),
#home-title :deep([data-char='。']) { color: var(--ember); }
.intro {
  color: var(--muted);
  font-size: clamp(14px, 1.18vw, 16px);
  line-height: 1.85;
}
.intro strong { color: var(--ink-soft); font-weight: 600; }
.hero-actions, .action { display: flex; align-items: center; gap: 12px; }
.hero-actions { margin-top: 32px; }
.action {
  padding: 0 18px;
  justify-content: center;
  height: 42px;
  border: 1px solid var(--line-strong);
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  letter-spacing: -.01em;
  transition: background .2s, border-color .2s, box-shadow .2s;
}
.primary {
  color: var(--on-accent);
  background: linear-gradient(color-mix(in srgb, var(--ember-soft) 76%, white), var(--ember-soft));
  border-color: color-mix(in srgb, var(--ember-soft) 84%, var(--ember-deep));
  box-shadow: inset 0 1px 0 #ffffff38, 0 2px 5px #0001, 0 2px 17px -6px color-mix(in srgb, var(--ember-soft) 38%, transparent);
  font-weight: 600;
}
.primary:hover { box-shadow: inset 0 0 0 30px #ffffff20, 0 2px 19px -6px var(--ember-soft); }
.secondary {
  color: var(--ink);
  background: var(--paper);
  border-color: color-mix(in srgb, var(--ink) 14%, transparent);
  box-shadow: inset 0 1px 0 #ffffff08, var(--shadow-xs);
}
.secondary:hover { background: var(--paper-2); border-color: var(--line-strong); }
.action svg, .see-all svg { transition: transform .25s var(--ease-out-quint); }
.primary:hover svg, .see-all:hover svg { transform: translateX(2px); }
.secondary:hover svg { transform: translate(2px,-2px); }
.hero-visual {
  width: 100%;
  max-width: 780px;
}
.highlights {
  display: grid;
  grid-template-columns: minmax(0, 1.38fr) minmax(0, 1fr);
  position: relative;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  --gutter: clamp(28px, 3.6vw, 54px);
}
.highlights > section { min-width: 0; padding-block: 38px 42px; }
.recent { padding-right: var(--gutter); }
.featured { padding-left: var(--gutter); border-left: 1px solid var(--line); }
.section-heading, .section-heading h2, .stage-strip h2, .see-all, .note-row, .stage {
  display: flex;
  align-items: center;
}
.section-heading {
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 22px;
}
.section-heading h2, .stage-strip h2 {
  gap: 11px;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -.035em;
}
.section-heading h2 svg, .stage-strip h2 svg { color: var(--ember); }
.see-all {
  gap: 7px;
  color: var(--muted);
  font-size: 13px;
  transition: color .2s;
}
.see-all:hover, .note-row:hover, .stage:hover { color: var(--ember); }
.recent { display: flex; flex-direction: column; }
.note-list { flex: 1; display: grid; grid-auto-rows: 1fr; }
.note-row {
  min-width: 0;
  min-height: 56px;
  gap: 12px;
  font-size: 15px;
  font-weight: 500;
  transition: color .18s;
}
.note-row + .note-row { border-top: 1px solid var(--line); }
.note-row svg, .row-arrow { flex: none; }
.note-icon { color: var(--muted); }
.note-tag {
  flex: none;
  font-size: 11px;
  color: var(--muted);
  border: 1px solid var(--line);
  background: var(--paper);
  border-radius: 5px;
  padding-inline: 6px;
  max-width: 6.5em;
  text-overflow: ellipsis;
  overflow: hidden;
  white-space: nowrap;
}
.note-row time, .stage-count {
  flex: none;
  margin-left: auto;
  color: var(--muted);
  font: 12px/1.5 var(--font-mono);
}
.row-arrow { color: var(--faint); transition: transform .2s, color .2s; }
:is(.note-row, .stage):hover .row-arrow { color: var(--ember); transform: translate(2px,-2px); }
.showcase {
  position: relative;
  border: 1px solid var(--line);
  border-radius: 11px;
  background: color-mix(in srgb, var(--paper) 56%, transparent);
  transition: border-color .2s;
}
.showcase:hover { border-color: var(--line-strong); }
.showcase a { display: block; border-radius: inherit; }
.featured-art {
  aspect-ratio: 2.28;
  border-radius: 10px 10px 0 0;
  border-bottom: 1px solid var(--line);
  animation: fade-in .32s ease;
}
.project-caption { padding: 16px 90px 18px 20px; }
.project-caption h3 { display: flex; align-items: center; gap: 7px; font-size: 17px; }
.project-caption h3 svg { color: var(--faint); }
.showcase a:hover h3 { color: var(--ember); }
.project-caption p { font-size: 13px; color: var(--muted); margin-top: 3px; }
.project-actions {
  position: absolute;
  bottom: 25px;
  right: 15px;
  display: flex;
  gap: 5px;
}
.project-actions button {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 6px;
  border: 1px solid var(--line);
  color: var(--ink-soft);
  background: var(--paper);
}
.project-actions button:hover { background: var(--paper-2); border-color: var(--line-strong); }
.stage-strip {
  display: grid;
  grid-template-columns: .86fr repeat(3, 1fr);
  padding-block: 20px;
  border-bottom: 1px solid var(--line);
}
.stage-strip h2 { font-size: 15px; }
.stage { gap: 12px; padding: 5px 24px; border-left: 1px solid var(--line); }
.stage :deep(.inline-flex) { font-size: 13px; }
.stage:last-child { padding-right: 0; }
.contributions, .profile { margin-top: 60px; }
.section-heading.contribution-heading { flex: 1; margin-bottom: 0; }
.contribution-heading h2 a { display: flex; gap: 10px; align-items: center; }
.contribution-heading h2 a svg:last-child { color: var(--muted); margin-left: -6px; }
.contribution-heading h2 a:hover { color: var(--ember); }
.contribution-total {
  font-size: 13px;
  font-weight: 400;
  letter-spacing: 0;
  color: var(--muted);
}
.profile-facts {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 28px;
  padding-top: 24px;
  border-top: 1px solid var(--line);
}
.profile-facts dt { font-size: 13px; color: var(--muted); margin-bottom: 6px; }
.profile-facts dd { font-size: 16px; font-weight: 500; }
@media (max-width: 960px) {
  .hero-inner { min-height: 0; }
  .hero-copy { padding-block: 52px; }
  .highlights { grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr); }
  .note-tag { display: none; }
  .stage { padding-inline: 16px; }
  .featured-art { aspect-ratio: 1.7; }
  .project-caption p { font-size: 12px; }
}
@media (max-width: 767px) {
  .hero-inner { grid-template-columns: 100%; justify-items: center; }
  .hero-copy { text-align: center; padding: 48px 0 0; }
  .garden-label, .hero-actions { justify-content: center; }
  .garden-label { font-size: 11px; }
  #home-title { font-size: clamp(36px, 10.6vw, 58px); margin: 20px 0 16px; }
  #home-title :deep(.pd-decrypt) { padding-left: .55em; }
  .intro { font-size: clamp(12px, 3.5vw, 15px); }
  .hero-actions { margin-top: 23px; }
  .action { height: 40px; font-size: 13px; padding-inline: 16px; }
  .hero-visual { width: var(--planet-frame); margin: 12px 0 32px; }
  .highlights, .profile-facts, .stage-strip { grid-template-columns: 100%; }
  .highlights > section { padding: 26px 0; }
  .featured { border: none; border-top: 1px solid var(--line); }
  .section-heading { margin-bottom: 15px; }
  .section-heading h2 { font-size: 18px; }
  .see-all { font-size: 12px; }
  .note-row { min-height: 52px; font-size: 14px; gap: 9px; }
  .note-row time { font-size: 11px; }
  .featured-art { aspect-ratio: 2.1; }
  .project-caption { padding: 15px 84px 15px 15px; }
  .project-actions { right: 10px; }
  .stage-strip h2 { margin-bottom: 12px; }
  .stage { border-left: 0; padding: 10px 0; }
  .contributions, .profile { margin-top: 34px; }
  .profile-facts { gap: 12px; }
  .profile-facts > div { display: flex; align-items: center; gap: 16px; }
  .profile-facts dt { margin-bottom: 0; }
  .profile-facts dd { font-size: 14px; }
}
@media (max-width: 430px) {
  .contribution-heading h2, .contribution-heading h2 a { gap: 7px; }
  .contribution-total { font-size: 12px; }
}
@media (max-width: 359px) {
  .contribution-heading h2 a svg:last-child { display: none; }
}
</style>
