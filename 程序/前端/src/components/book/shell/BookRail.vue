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