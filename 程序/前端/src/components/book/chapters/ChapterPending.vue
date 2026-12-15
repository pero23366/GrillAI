<script setup lang="ts">
import BookSheet from '../shell/BookSheet.vue'

/**
 * 迁移期间的临时占位章节。
 * 四个正式章节（判据/依赖/HOOK/个性化）完成后删除本文件。
 */
defineProps<{
    /** 两位章号，如 02 */
    no: string
    /** 章名，如 判据 */
    label: string
}>()
</script>

<template>
    <BookSheet
        side="left"
        centered
        :head-right="`第 ${no} 章 · ${label}`"
        :foot-left="`${no} / 05`"
        foot-right="迁移中"
    >
        <div class="qb-pending">
            <p class="qb-eyebrow">PLACEHOLDER · 迁移中</p>
            <h1 class="qb-pending-title">{{ label }}</h1>
            <p class="qb-pending-lead">
                这一章会按新的书页结构重做：正文写进独立章节组件，
                样式只留在该组件自己的 scoped 里。
            </p>
            <span class="qb-pending-note">正式内容接入后移除本占位</span>
        </div>
    </BookSheet>

    <BookSheet
        side="right"
        centered
        head-right="右页"
        :foot-left="`${no} · 右页`"
        foot-right="质疑之书"
    >
        <div class="qb-pending">
            <p class="qb-eyebrow">DETAIL · 右页</p>
            <h2 class="qb-pending-title qb-pending-title-sm">书页详情</h2>
            <p class="qb-pending-lead">
                这一页将放 {{ label }} 章的详情、操作区与状态提示。
            </p>
        </div>
    </BookSheet>
</template>

<style scoped>
.qb-pending {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 10px;
}

.qb-eyebrow {
    margin: 0;
}

.qb-pending-title {
    margin: 0;
    font-family: var(--qb-serif);
    font-weight: 500;
    font-size: clamp(28px, 3.4vw, 40px);
    line-height: 1.22;
    letter-spacing: .1em;
    color: var(--qb-ink);
}

.qb-pending-title-sm {
    font-size: clamp(24px, 2.6vw, 30px);
}

.qb-pending-lead {
    max-width: 370px;
    margin: 0;
    font-size: 12.5px;
    line-height: 1.85;
    color: var(--qb-ink-3);
    text-wrap: pretty;
}

.qb-pending-note {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-top: 6px;
    padding: 4px 9px;
    border: 1px solid var(--qb-rule);
    font-family: var(--qb-mono);
    font-size: 9px;
    letter-spacing: .06em;
    color: var(--qb-ink-4);
}

.qb-pending-note::before {
    content: "";
    width: 5px;
    height: 5px;
    background: var(--qb-red);
    transform: rotate(45deg);
}
</style>
