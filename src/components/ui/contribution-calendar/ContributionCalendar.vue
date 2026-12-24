<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import FilterSelect from '@/components/notes/FilterSelect.vue'
import { prepareHistory, type ContributionHistory } from './model'

const props = defineProps<{ username: string }>()
const history = shallowRef<ReturnType<typeof prepareHistory>>()
const selectedYear = ref('')
const calendar = computed(() => history.value?.calendarFor(selectedYear.value))
const failed = ref(false)
const controller = new AbortController()
const metrics = computed(() => [
  ['activeDays', 'Active Days', '活跃天数'],
  ['busiest', 'Busiest Day', '单日最高贡献数'],
  ['longest', 'Longest Streak', '最长连续贡献天数'],
  calendar.value?.completed
    ? ['current', 'Year-end Streak', '年末连续贡献天数'] as const
    : ['current', 'Current Streak', '当前连续贡献天数'] as const,
] as const)

async function load() {
  failed.value = false
  try {
    const url = 'https://github-contributions-api.jogruber.de/v4/' + encodeURIComponent(props.username)
    const response = await fetch(url, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]) })
    if (!response.ok) throw new Error(response.statusText)
    const data: ContributionHistory = await response.json()
    const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format()
    history.value = prepareHistory(data, today)
    selectedYear.value = history.value.years[0].value
  } catch {
    if (!controller.signal.aborted) failed.value = true
  }
}

function navigate(event: KeyboardEvent) {
  const grid = event.currentTarget as HTMLElement
  const cell = event.target as HTMLElement
  const index = Number(cell.dataset.index)
  const last = grid.querySelectorAll('[tabindex]').length - 1
  const destinations: Record<string, number> = {
    ArrowLeft: index - 7, ArrowRight: index + 7,
    ArrowUp: index - 1, ArrowDown: index + 1,
    Home: 0, End: last,
  }
  if (!(event.key in destinations)) return
  event.preventDefault()
  const next = Math.min(last, Math.max(0, destinations[event.key]))
  const target = grid.children[next] as HTMLElement
  cell.tabIndex = -1
  target.tabIndex = 0
  target.focus()
}

onMounted(load)
onBeforeUnmount(() => controller.abort())
</script>

<template>
  <header class="calendar-heading">
    <slot :total="calendar?.stats.total" />
    <FilterSelect
      v-if="history"
      v-model="selectedYear"
      :options="history.years"
      :label="'选择贡献年份，当前为 ' + selectedYear + ' 年'"
      align="right"
    />
  </header>
  <div v-if="calendar" class="calendar" :style="{ '--weeks': calendar.weeks }">
    <div class="months" aria-hidden="true">
      <span v-for="(column, month) in calendar.months" :key="month" :style="{ gridColumn: column }">
        {{ month + 1 }}月
      </span>
    </div>
    <div
      class="days"
      role="group"
      :aria-label="selectedYear + ' 年贡献记录'"
      :style="{ '--start': calendar.offset + 1 }"
      @keydown="navigate"
    >
      <span
        v-for="(day, i) in calendar.cells"
        :key="day.date"
        v-tooltip.always="day.label"
        role="img"
        :aria-hidden="day.label ? undefined : true"
        :aria-label="day.label"
        :data-index="i"
        :data-level="day.level"
        :tabindex="day.label ? (i === 0 ? 0 : -1) : undefined"
      />
    </div>
    <dl class="metrics" :aria-label="selectedYear + ' 年贡献统计'">
      <div v-for="[key, label, description] in metrics" :key="key">
        <dt :aria-label="description">{{ label }}</dt>
        <dd>{{ calendar.stats[key].toLocaleString() }}</dd>
      </div>
    </dl>
  </div>
  <div v-else class="status" role="status">
    <template v-if="failed">
      暂时无法获取 GitHub 贡献记录
      <button type="button" @click="load">重试</button>
    </template>
    <template v-else>正在加载贡献记录…</template>
  </div>
</template>

<style scoped>
.calendar-heading {
  display: flex;
  align-items: center;
  gap: 22px;
  margin-bottom: 22px;
}
.calendar {
  container-type: inline-size;
  --gap: clamp(1px, .25cqw, 3px);
  font-variant-numeric: tabular-nums;
}
.months, .days {
  display: grid;
  grid-template-columns: repeat(var(--weeks), minmax(0, 1fr));
  gap: var(--gap);
}
.months {
  margin-bottom: 10px;
  font-size: 12px;
  color: var(--muted);
  white-space: nowrap;
}
.days {
  grid-template-rows: repeat(7, 1fr);
  grid-auto-flow: column;
}
.days span {
  aspect-ratio: 1;
  border-radius: clamp(1px, .25cqw, 3px);
  background: color-mix(in srgb, var(--paper-3) 75%, var(--canvas));
}
.days span:first-child { grid-row-start: var(--start); }
.days [data-level="1"] { background: color-mix(in srgb, var(--ember) 40%, var(--paper-3)); }
.days [data-level="2"] { background: color-mix(in srgb, var(--ember) 67%, var(--paper-3)); }
.days [data-level="3"] { background: var(--ember); }
.days [data-level="4"] { background: var(--ember-deep); }
.days [aria-hidden] { opacity: .4; }
.days [tabindex]:is(:hover, :focus-visible) {
  outline: 1px solid var(--ink);
  outline-offset: 1px;
}
.metrics {
  display: flex;
  justify-content: space-between;
  margin-top: clamp(36px, 4.5cqw, 54px);
}
.metrics > div {
  display: grid;
  place-items: end center;
  isolation: isolate;
}
.metrics dt, .metrics dd {
  grid-area: 1 / 1;
  text-box: trim-both cap alphabetic;
}
.metrics dd {
  font-size: 9.6cqw;
  line-height: .75;
  font-weight: 600;
  letter-spacing: -.065em;
  padding-top: .04em;
  padding-right: .065em;
  color: var(--ember);
  mask-image: linear-gradient(to bottom, black 35%, transparent 100%);
}
.metrics dt {
  z-index: 1;
  font-family: var(--font-mono);
  font-size: clamp(12px, 1.4cqw, 16px);
  font-weight: 600;
  line-height: 1;
  text-transform: uppercase;
  letter-spacing: .1em;
}
.status {
  padding-block: 72px;
  color: var(--muted);
  font-size: 14px;
  text-align: center;
}
.status button { color: var(--ember); margin-left: 8px; }
@media (max-width: 767px) {
  .calendar-heading { gap: 12px; margin-bottom: 15px; }
}
@container (max-width: 620px) {
  .months { font-size: 10px; margin-bottom: 6px; }
  .months span:nth-child(even) { display: none; }
  .metrics {
    display: grid;
    grid-template-columns: repeat(2, auto);
    row-gap: 32px;
  }
  .metrics dd { font-size: 21cqw; }
  .metrics dt { font-size: clamp(11px, 3.6cqw, 14px); }
}
</style>
