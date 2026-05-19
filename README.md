# AI 智能配载器

## How to Run

### Docker 一键启动（推荐）

```bash
# 在项目根目录执行
docker-compose up --build -d

# 访问前端
open http://localhost:8081
```

### 本地开发

```bash
# 进入前端子项目
cd frontend-admin

# 安装依赖
npm install

# 启动 H5 开发服务器（端口 8081）
npm run dev

# 或使用标准 uni-app 命令
npm run dev:h5
```

### 构建

```bash
# 构建 H5 版本
npm run build:h5

# 构建微信小程序
npm run build:mp-weixin
```

### 验证 ARM 镜像兼容性（苹果电脑）

```bash
docker pull --platform linux/arm64 node:20-alpine
docker pull --platform linux/arm64 nginx:stable-alpine
```

## Services

| 服务 | 目录 | 端口 | 说明 |
|------|------|------|------|
| frontend-admin | `./frontend-admin` | 8081 | AI 配载器前端（uni-app + Three.js） |

## 测试账号

本项目为纯前端应用，无需登录，直接访问即可使用。

| 角色 | 账号 | 密码 |
|------|------|------|
| 默认用户 | 无需登录 | — |

## 题目内容

需要搭建一个 AI 配载器，车型有 92 平方米、96 平方米和 105 平方米，还有二节子车有 120方，125方，130方，135方，140方，145方，150方，160方，165方，还有平板车有 13.6 米长度、17 米长度。我们根据货物清单表，货物清单包含多件货物的长宽高等等，自动选择最合适的车型，已经这些货物的装载方案，每一件货物放到什么位置，最好生成立体图，动态展示货物位置。

使用 uncloud 框架进行开发，使用 unocss 样式框架。

---

## 项目介绍

AI 智能配载器是一个基于 **uni-app (uniCloud) + Three.js** 的跨端应用，用于解决物流运输中的货物装载优化问题。

### 核心功能

- **智能选车**：根据货物总体积和重量，自动推荐最经济合适的车型
- **最优装载**：基于 3D 装箱算法（贪心 + 层叠策略），计算每件货物的最佳摆放位置
- **3D 可视化**：使用 Three.js 立体展示装载方案，支持旋转、缩放
- **多方案对比**：生成多种可行方案，按综合评分排序
- **跨端支持**：基于 uni-app 框架，支持 H5、微信小程序等多端部署

### 支持车型

| 类别 | 车型 |
|------|------|
| 标准车型 | 92方、96方、105方 |
| 二节子车 | 120方、125方、130方、135方、140方、145方、150方、160方、165方 |
| 平板车 | 13.6米、17米 |

### 技术栈

- **框架**: uni-app (uniCloud) + Vue 3 + TypeScript
- **构建**: Vite 5
- **样式**: UnoCSS
- **3D 渲染**: Three.js（H5 端）
- **状态管理**: Pinia
- **路由**: uni-app pages.json 声明式路由
- **云服务**: uniCloud (阿里云)

### 项目结构

```
├── frontend-admin/              # 前端子项目（uni-app）
│   ├── src/
│   │   ├── pages/               # 页面（uni-app 路由）
│   │   │   ├── home/            # 首页
│   │   │   ├── cargo/           # 货物清单
│   │   │   └── result/          # 装载方案
│   │   ├── components/          # 组件
│   │   │   └── three/           # Three.js 3D 组件
│   │   ├── data/                # 车型数据
│   │   ├── stores/              # Pinia 状态管理
│   │   ├── types/               # TypeScript 类型
│   │   ├── utils/               # 装箱算法
│   │   ├── static/              # 静态资源
│   │   ├── App.vue              # 应用入口
│   │   ├── main.ts              # JS 入口
│   │   ├── pages.json           # 页面路由配置
│   │   └── manifest.json        # 应用配置
│   ├── uniCloud-aliyun/         # uniCloud 云开发
│   │   ├── cloudfunctions/      # 云函数
│   │   └── database/            # 云数据库 Schema
│   ├── uno.config.ts            # UnoCSS 配置
│   ├── vite.config.ts           # Vite 配置
│   ├── Dockerfile               # Docker 构建
│   ├── nginx.conf               # Nginx 配置
│   └── package.json
├── docker-compose.yml           # 一键编排
├── .gitignore
└── README.md
```
