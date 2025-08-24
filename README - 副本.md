# 诊所管理系统

一个离线的诊所管理系统，融合中西医诊疗流程，提供患者管理、病历创建、处方开具等功能。

## 技术栈
- **开发框架**: Electron/Tauri (后续选择)
- **前端**: React + Ant Design
- **数据库**: SQLite (本地)、Notion API (原型设计)
- **工具**: Playwright (数据采集), Figma AI Bridge (UI设计)

## 核心功能
1. 患者信息管理
2. 病历创建与管理
3. 处方开具与管理（中药和西药分开）
4. 药品信息管理
5. 导出与打印
6. 离线运行与数据安全

## 项目结构
- `notion_schema_setup.js`: Notion数据库初始化脚本
- `sqlite_schema.sql`: SQLite数据库建表脚本
- `scraping_demo.js`: 数据抓取脚本（使用Playwright）
- `.env`: 环境变量配置文件
- `package.json`: 项目依赖管理
- `README.md`: 项目说明文档
- `.gitignore`: Git忽略文件
- `figma_design_spec.md`: Figma设计规范文档
- `figma_ai_bridge_guide.md`: Figma AI Bridge使用指南

## 前期准备
### 1. Notion API 设置
1. 注册Notion账号并创建一个集成
2. 获取Notion API Token
3. 创建一个父页面，并获取页面ID
4. 将父页面分享给你的集成
5. 在`.env`文件中填写`NOTION_TOKEN`和`NOTION_PARENT_PAGE_ID`

### 2. 安装依赖
```bash
npm install
```

### 3. 初始化Notion数据库
```bash
npm run setup-notion
```

## 数据初始化
### 1. 初始化SQLite数据库
```bash
npm run init-sqlite
```

### 2. (可选) 抓取初始数据
1. 修改 `scraping_demo.js` 中的 `CONFIG.DISEASES_URL` 和 `CONFIG.HERBS_URL` 为真实的、你有权抓取的网站地址。
2. 根据目标网站的HTML结构，重写 `page.evaluate` 函数中的抓取逻辑。
3. 运行抓取脚本：
```bash
npm run scrape-data
```
**注意**: 数据抓取必须遵守目标网站的 `robots.txt` 协议和相关法律法规。

## 开发计划
1. **数据架构设计** (已完成)
   - Notion数据库原型设计
   - SQLite数据库schema设计
   - 数据抓取脚本开发

2. **UI/UX原型设计** (进行中)
   - 定义Figma设计规范
   - 使用Figma AI Bridge生成核心界面
   - 优化交互流程

3. **数据初始化方案** (已完成)
   - 开发Playwright数据抓取脚本
   - 实现SQLite数据库初始化

4. **核心功能实现** (待开始)
   - Electron应用开发
   - 各模块功能实现

## 后续步骤
1. 完成UI/UX原型设计
2. 审核并确认设计稿
3. 开始核心功能开发
4. 测试与优化