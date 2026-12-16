<script setup lang="ts">
withDefaults(
    defineProps<{
        /** 左页还是右页；决定书脊方向与圆角 */
        side: 'left' | 'right'
        /** 是否使用深色环衬 */
        dark?: boolean
        /** 页眉右侧文字 */
        headRight: string
        /** 页脚左侧文字 */
        footLeft: string
        /** 页脚右侧文字 */
        footRight: string
        /** 正文在滚动区内垂直居中（封面这类短内容用） */
        centered?: boolean
    }>(),
    {
        dark: false,
        centered: false,
    },
)
</script>

<template>
    <section
        class="qb-page"
        :class="{
            'qb-page-left': side === 'left',
            'qb-page-right': side === 'right',
            'qb-page-dark': dark,
        }"
    >
        <header class="qb-page-head">
            <span class="qb-ph-l">
                <span>诘问</span>
                <i class="qb-ph-sep"></i>
                <span>质疑之书</span>
            </span>
            <span class="qb-ph-r">{{ headRight }}</span>
        </header>

        <div class="qb-page-scroll" :class="{ 'is-centered': centered }">
            <slot />
        </div>

        <slot name="rail" />
        
        <footer class="qb-page-foot">
            <span>{{ footLeft }}</span>
            <span>{{ footRight }}</span>
        </footer>
    </section>
</template>

<style scoped>
/* 只负责插槽布局；页眉页脚、纸张、颜色、滚动条在 ./book.css */
.qb-page-scroll.is-centered {
    display: flex;
    flex-direction: column;
}
</style>
