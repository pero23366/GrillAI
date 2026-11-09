<template>
   <footer class="footer-nav">
    <div class="footer-inner">
        <div class="footer-left">
            <p>©2026 诘问 · GrillAI</p>
        </div>
        <div class="footer-right">
            <RouterLink to="/about" class="about">关于</RouterLink>
            <RouterLink to="/contact" class="contact">联系</RouterLink>
        </div>
    </div>
   </footer>
</template>

<style scoped>
.footer-nav {
   background: #8fbee7;
   border-top: 1px solid #5118c4;
   padding: 24px 0;
   }
   .footer-inner {
      max-width: 1120px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      }
   </style>
