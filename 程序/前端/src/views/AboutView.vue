<script setup lang="ts">
import PageLayout from '@/components/common/PageLayout.vue'
</script>

<template>
    <PageLayout bgColor="#dcd5c5" contentColor="transparent">
        <article class="about">
            <p class="about-eyebrow">ABOUT · 关于</p>
            <h1 class="about-title">诘问在做什么</h1>
            <p class="about-lead">
                诘问（GrillAI）是一个面向 Vibe Coding 普通用户的本地优先工具：不是「让 AI 再审一遍 AI」，也不拼团队级审查规则数量；把不可逆风险写成 10
                条机器可判的《质疑之书》判据，用 Stop Hook 在 Agent 收工时强制检查，并排成一本自然语言报告书。
            </p>

            <section class="about-card">
                <h2>现在能做的</h2>
                <ul>
                    <li>10 条安全判据：硬编码密钥、依赖漏洞、.env 被提交、v-html、令牌存进浏览器存储、明文 http、前端权限、控制台打印敏感信息、VITE 变量泄漏、eval。</li>
                    <li>两种跑法：手动体检（网页和桌面都能用），收工自动检查（Stop Hook，需要 CodeBuddy CLI）。</li>
                    <li>检查在本机完成，项目代码不上传；报告与配置只留在本机。</li>
                </ul>
            </section>

            <section class="about-card">
                <h2>现在还做不到的</h2>
                <ul>
                    <li>判据只有 10 条且都是安全类；性能、逻辑错误、架构问题还查不了。</li>
                    <li>主要按 JS/TS 与 Vue/React 项目的常见AICoding结构编写；其他语言或非标准目录会出现黄色的「判不了」，不代表项目有问题。</li>
                    <li>能指出文件和行；缺 git、npm、CodeBuddy CLI 等本机条件时对应判据会跳过。</li>
                </ul>
            </section>

            <section class="about-card about-card--vision">
                <h2>接下来想去的地方</h2>
                <p>
                    AI发展越来越迅猛的现在，可怕的已经不是AI太笨，写错问题，而是AI太聪明了，即使它犯错了，我们也根本没有质疑的权利。
                    在这样的情景下，我就想做这样一个中间的裁判质疑之书，我希望它不要晦涩难懂的同时，能够真正的带领我们重新拥有那么一点的质疑能力。
                    关于未来，我希望诘问的目标不只是做一个「代码检查器」，而是一个能审查 AI coding 全过程的桌面软件，
                    让我们大多数人不被蒙在黑盒之中，而现在的 10 条判据只是第一步。
                </p>
            </section>
        </article>
    </PageLayout>
</template>

<style scoped>
.about {
    max-width: 680px;
    margin: 0 auto;
    color: #1c1b19;
    font-size: 14px;
    line-height: 1.85;
}

.about-eyebrow {
    margin: 0;
    font-size: 11px;
    letter-spacing: .12em;
    color: #8a8272;
}

.about-title {
    margin: 6px 0 10px;
    font-size: 30px;
    font-weight: 500;
    letter-spacing: .04em;
}

.about-lead {
    margin: 0 0 18px;
    color: #4a463f;
}

.about-card {
    margin: 0 0 14px;
    padding: 14px 16px;
    border: 1px solid #c3baa8;
    border-radius: 4px;
    background: rgba(255, 255, 255, .45);
}

.about-card h2 {
    margin: 0 0 6px;
    font-size: 15px;
    font-weight: 600;
}

.about-card ul {
    margin: 0;
    padding-left: 18px;
}

.about-card li {
    margin: 3px 0;
}

.about-card p {
    margin: 0;
}
</style>
