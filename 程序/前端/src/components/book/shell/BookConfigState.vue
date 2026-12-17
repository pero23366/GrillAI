<script setup lang="ts">
defineProps<{
    loading: boolean
    error: string | null
}>()

const emit = defineEmits<{
    retry: []
}>()
</script>

<template>
    <section class="qb-desk qb-config-state" role="status" aria-live="polite">
        <div class="qb-config-card">
            <p class="qb-config-kicker">质疑之书 · 配置</p>

            <template v-if="error">
                <h1 class="qb-config-title">没能读到配置</h1>
                <p class="qb-config-msg">{{ error }}</p>

                <button
                    type="button"
                    class="qb-config-retry"
                    :disabled="loading"
                    @click="emit('retry')"
                >
                    {{ loading ? '重试中…' : '重新读取' }}
                </button>

                <p class="qb-config-note">
                    开关需要连接桌面服务。读取成功之前不会显示演示数据。
                </p>
            </template>

            <template v-else>
                <h1 class="qb-config-title">正在读取配置</h1>
                <p class="qb-config-msg">正在拿回判据与 Hook 的勾选状态…</p>
            </template>
        </div>
    </section>
</template>

<style scoped>
/* 独立状态页复用 .qb-desk 的纸桌背景与 --qb-* 变量 */
.qb-config-state {
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: var(--qb-sans);
}

.qb-config-card {
    position: relative;
    z-index: 1;
    width: min(430px, 100%);
    padding: 32px 34px 30px;
    border: 1px solid var(--qb-rule-firm);
    background: var(--qb-paper);
    box-shadow:
        0 22px 42px -28px rgba(40, 28, 14, .65),
        inset 0 0 0 5px rgba(255, 255, 255, .28);
    text-align: center;
}

.qb-config-kicker {
    margin: 0;
    font-family: var(--qb-mono);
    font-size: 9px;
    letter-spacing: .18em;
    color: var(--qb-ink-4);
}

.qb-config-title {
    margin: 12px 0 0;
    font-family: var(--qb-serif);
    font-weight: 500;
    font-size: 24px;
    letter-spacing: .06em;
    color: var(--qb-ink);
}

.qb-config-msg {
    margin: 10px 0 0;
    font-size: 12.5px;
    line-height: 1.8;
    color: var(--qb-ink-2);
    text-wrap: pretty;
}

.qb-config-retry {
    margin-top: 18px;
    padding: 8px 22px;
    border: 1px solid var(--qb-ink);
    background: var(--qb-ink);
    color: var(--qb-paper);
    font-family: var(--qb-serif);
    font-size: 13px;
    letter-spacing: .08em;
    cursor: pointer;
    transition: background-color .15s ease, opacity .15s ease;
}

.qb-config-retry:hover:not(:disabled) {
    background: #34302a;
}

.qb-config-retry:disabled {
    opacity: .45;
    cursor: default;
}

.qb-config-note {
    margin: 14px 0 0;
    font-size: 11px;
    line-height: 1.7;
    color: var(--qb-ink-4);
    text-wrap: pretty;
}
</style>
