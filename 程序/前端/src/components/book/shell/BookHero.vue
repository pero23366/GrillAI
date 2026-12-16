<script setup lang="ts">
defineProps<{
    /** 标题上方等宽小字 */
    eyebrow: string
    /** 章节标题 */
    title: string
    /** 标题下方导语 */
    lead: string
}>()
</script>

<template>
    <header class="qb-hero">
        <p class="qb-hero-eyebrow">{{ eyebrow }}</p>

        <div class="qb-hero-row">
            <svg
                class="qb-curl"
                viewBox="0 0 46 14"
                fill="none"
                stroke="currentColor"
                stroke-width="1"
                aria-hidden="true"
            >
                <path d="M45 7H22" />
                <path
                    d="M22 7c-3-5-9-6-13-4-3 1.5-4 5-2 7 2 2 6 1 6-2 0-2-2-3-4-3"
                />
                <circle cx="3.5" cy="7" r="1.1" fill="currentColor" stroke="none" />
            </svg>

            <h1 class="qb-hero-title">{{ title }}</h1>

            <svg
                class="qb-curl is-right"
                viewBox="0 0 46 14"
                fill="none"
                stroke="currentColor"
                stroke-width="1"
                aria-hidden="true"
            >
                <path d="M45 7H22" />
                <path
                    d="M22 7c-3-5-9-6-13-4-3 1.5-4 5-2 7 2 2 6 1 6-2 0-2-2-3-4-3"
                />
                <circle cx="3.5" cy="7" r="1.1" fill="currentColor" stroke="none" />
            </svg>
        </div>

        <p class="qb-hero-lead">{{ lead }}</p>
    </header>
</template>
<style scoped>
/* =========================================================
   章节左页 Hero：眉题 + 卷草纹标题 + 导语
   只负责标题区，不负责章节头以下内容
   ========================================================= */

.qb-hero {
    text-align: center;
}

.qb-hero-eyebrow {
    margin: 0;
    font-family: var(--qb-mono);
    font-size: 9.5px;
    letter-spacing: .16em;
    line-height: 1.5;
    color: var(--qb-ink-4);
}

.qb-hero-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    margin-top: 4px;
    color: var(--qb-ink);
}

.qb-curl {
    width: 42px;
    height: 13px;
    flex: none;
    color: var(--qb-rule-firm);
}

.qb-curl.is-right {
    transform: scaleX(-1);
}

.qb-hero-title {
    margin: 0;
    font-family: var(--qb-serif);
    font-weight: 500;
    font-size: 24px;
    line-height: 1.35;
    letter-spacing: .1em;
    color: var(--qb-ink);
    white-space: nowrap;
}

.qb-hero-lead {
    max-width: 376px;
    margin: 7px auto 0;
    font-size: 12px;
    line-height: 1.78;
    color: var(--qb-ink-3);
    text-wrap: pretty;
}

@media (max-width: 600px) {
    .qb-hero-row {
        gap: 6px;
    }

    .qb-curl {
        width: 28px;
    }

    .qb-hero-title {
        font-size: 21px;
    }

    .qb-hero-lead {
        font-size: 11.5px;
    }
}
</style>