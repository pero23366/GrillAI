<script setup lang="ts">
export interface BookRailItem {
    id: string
    mark: string
    title: string
}

withDefaults(
    defineProps<{
        /** glyphs：装饰符号；marks：可点击的判据书口索引 */
        mode?: 'glyphs' | 'marks'
        /** mode="marks" 时使用 */
        items?: readonly BookRailItem[]
        /** 当前选中的判据 id */
        activeId?: string
    }>(),
    {
        mode: 'glyphs',
        items: () => [],
        activeId: '',
    },
)

const emit = defineEmits<{
    pick: [id: string]
}>()
</script>

<template>
    <!-- 装饰书口：七个符号，V1 原样 -->
    <div v-if="mode === 'glyphs'" class="qb-rail is-glyphs" aria-hidden="true">
        <span v-for="n in 7" :key="n" class="qb-glyph">
            <svg
                viewBox="0 0 10 10"
                fill="none"
                stroke="currentColor"
                stroke-width=".9"
            >
                <template v-if="n === 1">
                    <path d="M5 1l4 4-4 4-4-4 4-4Z" />
                </template>
                <template v-else-if="n === 2">
                    <path d="M1 5h8M5 1v8" />
                </template>
                <template v-else-if="n === 3">
                    <circle cx="5" cy="5" r="3.6" />
                </template>
                <template v-else-if="n === 4">
                    <path d="M5 1.5 9 8.5H1L5 1.5Z" />
                </template>
                <template v-else-if="n === 5">
                    <path d="M1 3.2h8M1 6.8h8M5 1v8" />
                </template>
                <template v-else-if="n === 6">
                    <path
                        d="M1.5 5a3.5 3.5 0 0 1 7 0M1.5 5a3.5 3.5 0 0 0 7 0"
                    />
                </template>
                <template v-else>
                    <path d="M2 2l6 6M8 2l-6 6" />
                </template>
            </svg>
        </span>
    </div>

    <!-- 判据书口：点击直接切右页 -->
    <nav
        v-else
        class="qb-rail is-marks"
        aria-label="判据索引"
    >
        <button
            v-for="item in items"
            :key="item.id"
            type="button"
            class="qb-rail-btn"
            :class="{ 'is-sel': item.id === activeId }"
            :title="item.title"
            :aria-label="item.title"
            :aria-current="item.id === activeId ? 'true' : undefined"
            @click="emit('pick', item.id)"
        >
            {{ item.mark }}
        </button>
    </nav>
</template>

<style scoped>
/* =========================================================
   右页书口竖栏（rail）
   放在 BookSheet 的 #rail 具名插槽中，绝对定位相对 .qb-page
   颜色只读 shell/book.css 的 --qb-* 变量
   ========================================================= */

.qb-rail {
    position: absolute;
    right: 9px;
    top: calc(var(--qb-head-h) + 14px);
    bottom: calc(var(--qb-foot-h) + 8px);
    width: 16px;
    z-index: 4;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    color: rgba(111, 100, 82, .5);
}

/* 装饰书口不挡滚动条和鼠标 */
.qb-rail.is-glyphs {
    pointer-events: none;
}

.qb-glyph {
    width: 10px;
    height: 10px;
    flex: none;
    opacity: .75;
}

.qb-glyph svg {
    display: block;
    width: 10px;
    height: 10px;
}

.qb-rail-btn {
    width: 16px;
    height: 18px;
    flex: none;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font-family: var(--qb-serif);
    font-size: 9.5px;
    line-height: 1;
    display: grid;
    place-items: center;
    cursor: pointer;
    transition: color .15s ease, transform .15s ease;
}

.qb-rail-btn:hover {
    color: var(--qb-ink);
    transform: scale(1.16);
}

.qb-rail-btn:focus-visible {
    outline: 1px solid var(--qb-red);
    outline-offset: 2px;
}

.qb-rail-btn.is-sel {
    color: var(--qb-red);
    font-weight: 600;
}

@media (max-width: 980px) {
    .qb-rail {
        display: none;
    }
}
</style>