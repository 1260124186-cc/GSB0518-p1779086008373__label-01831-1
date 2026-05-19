<script setup lang="ts">
import { onLaunch, onShow, onHide } from '@dcloudio/uni-app'

onLaunch(() => {
  console.log('AI 智能配载器启动')
})

onShow(() => {
  console.log('App Show')
})

onHide(() => {
  console.log('App Hide')
})
</script>

<style>
/* 全局样式 */
page {
  font-family: 'Inter', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: 14px;
  line-height: 1.5;
  color: #1e293b;
  background: #f1f5f9;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

/* 全局按钮文本不折行 */
.btn,
.btn-hero,
.btn-text,
.btn-text-white,
.btn-text-lg,
.btn-text-danger,
.btn-hero-text {
  white-space: nowrap;
}

/* 字体层级 */
.h1 { font-size: 24px; font-weight: 700; line-height: 1.25; }
.h2 { font-size: 20px; font-weight: 700; line-height: 1.25; }
.h3 { font-size: 18px; font-weight: 600; line-height: 1.25; }
.h4 { font-size: 16px; font-weight: 600; line-height: 1.25; }

/* CSS 变量 */
:root {
  --color-primary: #2563eb;
  --color-primary-light: #eff6ff;
  --color-success: #059669;
  --color-warning: #d97706;
  --color-danger: #ef4444;
  --color-gray-50: #f8fafc;
  --color-gray-100: #f1f5f9;
  --color-gray-200: #e2e8f0;
  --color-gray-300: #cbd5e1;
  --color-gray-400: #94a3b8;
  --color-gray-500: #64748b;
  --color-gray-600: #475569;
  --color-gray-700: #334155;
  --color-gray-800: #1e293b;
}
</style>
