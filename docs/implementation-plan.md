# 留白卡实现计划

> **For Hermes:** Use subagent-driven-development skill to implement this plan task-by-task.

**Goal:** 交付一个包含完整 PRD、技术方案、品牌设计和 GitHub Pages 原型的留白卡项目仓库。

**Architecture:** 采用静态站点优先策略，用 Markdown 文档承载产品方案，用 HTML/CSS/JS 实现可展示的交互式移动端原型，并直接部署到 GitHub Pages。

**Tech Stack:** Markdown, HTML, CSS, Vanilla JavaScript, Git, GitHub Pages

---

### Task 1: 初始化项目目录
**Objective:** 创建项目根目录和文档目录，初始化 Git 仓库。

**Files:**
- Create: `README.md`
- Create: `docs/`
- Create: `.gitignore`

**Verification:**
- `git status` 能看到新文件
- `docs/` 目录存在

### Task 2: 编写完整 PRD
**Objective:** 输出清晰的产品定义、范围和验收标准。

**Files:**
- Create: `docs/prd.md`

**Verification:**
- PRD 包含目标用户、功能范围、状态机、指标、路线图

### Task 3: 编写技术方案
**Objective:** 输出 V0 静态原型和后续演进架构。

**Files:**
- Create: `docs/technical-solution.md`

**Verification:**
- 技术方案包含部署方式、前端架构、数据模型、后续演进

### Task 4: 设计品牌与 UI 系统
**Objective:** 为产品定义统一的品牌语言和视觉系统。

**Files:**
- Create: `docs/brand-ui-system.md`

**Verification:**
- 文档包含色板、字体、组件、品牌语气、界面风格说明

### Task 5: 开发 GitHub Pages 原型
**Objective:** 构建一个可以直接访问的静态页面，展示产品品牌和核心交互。

**Files:**
- Create: `index.html`
- Create: `styles.css`
- Create: `script.js`

**Verification:**
- 本地 HTTP 服务下页面可访问
- 核心状态切换工作正常

### Task 6: 本地预览与视觉检查
**Objective:** 在浏览器中验证界面表现、移动端布局和交互完整性。

**Verification:**
- 页面在移动端宽度下可读
- 关键按钮工作正常
- 卡片翻面可完成

### Task 7: 创建 GitHub 仓库并启用 Pages
**Objective:** 将项目推送到 GitHub，得到公开预览地址。

**Verification:**
- 远程仓库创建成功
- 主分支已推送
- GitHub Pages 返回 200 可访问

### Task 8: 最终交付
**Objective:** 向用户提供仓库地址、预览地址、文档说明和下一步建议。

**Verification:**
- 给出 repo URL
- 给出 Pages URL
- 简述已完成内容
