# 留白卡技术方案

## 1. 目标
构建一个适合 GitHub Pages 部署的静态原型，同时为后续接入真实后端保留清晰的演进路径。

---

## 2. 当前技术策略

### 2.1 V0 技术目标
- 用纯静态页面展示完整产品概念、品牌和关键交互
- 支持移动端预览
- 支持 GitHub Pages 直接部署
- 用前端状态机模拟产品流程

### 2.2 技术选型
- **前端**：HTML5 + CSS3 + Vanilla JavaScript
- **部署**：GitHub Pages
- **版本管理**：Git + GitHub
- **文档**：Markdown
- **后续可扩展**：PWA / Service Worker、Supabase / Firebase / 自建 API

---

## 3. 系统拆分

### 3.1 当前仓库结构
```text
liubai-card/
├── docs/
│   ├── prd.md
│   ├── technical-solution.md
│   ├── brand-ui-system.md
│   └── implementation-plan.md
├── index.html
├── styles.css
├── script.js
├── .gitignore
└── README.md
```

### 3.2 前端模块
1. **内容展示层**
   - 品牌、产品说明、路线图、页面样式
2. **原型交互层**
   - 模拟领取卡、状态切换、翻面动作
3. **视觉系统层**
   - 色彩、字体、卡片、按钮、手机框组件

---

## 4. 前端架构

### 4.1 页面组成
- Hero 区：品牌和产品定位
- Feature 区：问题与核心价值
- Prototype 区：交互式手机原型
- Brand 区：Logo、色板、组件系统
- Docs 区：PRD/技术方案入口

### 4.2 状态管理
使用前端内存状态 + DOM 切换实现原型状态机：
- claim（领取）
- prepare（开始前记录）
- card-front（卡片正面）
- offline（留白中）
- reflect（结束后记录）
- summary（翻面总结）

### 4.3 组件抽象
- `PhoneShell`
- `ScreenHeader`
- `PrimaryButton`
- `SecondaryButton`
- `TagPill`
- `CardFront`
- `CardBack`
- `TimelineRail`
- `MetricCard`

在当前静态版中组件以内聚 CSS class + section 组织，后续可迁移到 React/Vue。

---

## 5. 交互方案

### 5.1 核心交互
1. 点击“领取今日留白卡”进入下一步
2. 选择留白方式 + 一句话后生成正面卡
3. 点击“我准备好离线了”进入离线态
4. 点击“模拟活动结束”进入结束后记录页
5. 点击“完成今日留白卡”触发卡片翻面

### 5.2 动效策略
- 背景使用轻柔渐变，避免强动效
- 卡片使用 `transform` + `opacity` 做翻面/浮动
- 离线态通过滤镜和透明层模拟“逐渐变白”
- 交互响应时长控制在 150–300ms

---

## 6. GitHub Pages 部署方案

### 6.1 部署方式
采用最简单方案：
- 代码直接放在仓库根目录
- GitHub Pages source 指向 `main` 分支 `/root`
- `index.html` 作为主页入口

### 6.2 优点
- 不需要构建流程
- 适合快速演示
- 便于后续直接分享 URL

### 6.3 注意事项
- 避免依赖 Node 构建产物
- 路径使用相对路径
- 静态资源尽量内聚，保证 Pages 可直接访问

---

## 7. 后续可演进架构

### 7.1 V1：接入数据存储
可选后端：Supabase

建议数据表：

#### activities
- id
- title
- issue_no
- start_time
- end_time
- participant_count
- summary_status

#### entries
- id
- activity_id
- participant_name(optional)
- leave_mode
- pre_note
- post_note
- allow_anonymous
- created_at

#### assets（后续）
- id
- entry_id
- type(pre/post/share)
- url
- visibility

### 7.2 V1 关键接口
- `POST /activities/:id/claim`
- `POST /activities/:id/pre-entry`
- `POST /activities/:id/post-entry`
- `GET /activities/:id/summary`
- `GET /activities/:id/personal-card`

### 7.3 V2：PWA / Service Worker
目的：增强离线态稳定性

缓存策略：
- `index.html`：network-first + fallback
- `styles.css` / `script.js`：cache-first
- 离线页资源：precache

注意：
- 不把“离线可用”作为第一版强承诺
- 兼容性不足时退化为静态离线说明页

---

## 8. 数据与内容生成

### 8.1 总结生成逻辑
输入：
- leave_mode 列表
- post_note 列表
- allow_anonymous = true 的记录

输出层级：
1. 群体行为摘要
2. 匿名片段列表
3. 一段 80 字以内总结

### 8.2 降级策略
- 记录少于 3 条：不生成抒情总结，只输出结构化清单
- 平均字数过低：只聚合行为类别
- 无匿名授权：只展示统计，不展示片段

---

## 9. 非功能需求

### 9.1 性能
- 首屏资源尽量控制在 1 MB 内
- 核心 CSS、JS 文件尽量轻量
- 页面首屏在移动端 3G 模拟环境下也能快速打开

### 9.2 可访问性
- 保持按钮和文字有足够对比度
- 语义化标签组织内容
- 交互区域满足移动端点击范围

### 9.3 可维护性
- 样式变量集中在 `:root`
- 内容区块按 section 划分
- 原型状态机集中管理，避免散落监听器

---

## 10. 测试方案

### 10.1 原型级测试
- 领取流程可完整走通
- 六个状态能正确切换
- 卡片翻面不会布局错位
- 移动端 390px 宽度下布局可用
- GitHub Pages 部署后资源路径正常

### 10.2 后续接入真实后端后的测试
- 表单校验
- 图片上传失败回退
- 活动时间窗口状态计算
- 总结生成异常降级

---

## 11. 安全与隐私

### V0
- 无真实用户数据落库
- 纯静态演示，无账号登录

### V1 需要关注
- 匿名授权明确告知
- 图片默认私有，仅用于个人卡片
- 不默认对外展示原始图片
- 所有分享内容以用户主动触发为前提

---

## 12. 实施建议

### 第一阶段（本仓库）
- 完成 PRD / 技术方案 / 品牌系统
- 完成 GitHub Pages 演示原型

### 第二阶段
- 迁移到组件化框架（React + Vite）
- 接入后端与真实数据

### 第三阶段
- PWA 增强
- 自动生成总结图
- 卡册与主理人工具
