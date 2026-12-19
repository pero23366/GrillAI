用户操作（点 RouterLink / router.push / 浏览器前进后退）
        ↓
History / URL 变化
        ↓
Vue Router 匹配 routes 表
        ↓
currentRoute / route 响应式对象更新
        ↓
App.vue 里的 <RouterView /> 感知变化
        ↓
根据 route.matched 决定渲染哪个组件
        ↓
Vue VNode diff：
  ├─ 组件类型变了 → 卸载旧组件，挂载新组件
  └─ 组件类型没变（只 params/query 变）→ 复用组件实例，只更新响应式数据
        ↓
模板重渲染 → 真实 DOM 更新