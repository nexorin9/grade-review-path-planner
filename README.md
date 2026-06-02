# 等级评审路径图可视化系统

将评审条文结构化拆解，甘特图可视化各科室任务和时间节点，信息科提前知悉哪些条文需协调临床配合，而非全部推到医务科。

## 核心功能

- **条文解析**：结构化解析卫健委等级评审标准条文
- **任务拆解**：根据条文类别（管理类/临床类/信息系统类）自动拆解子任务
- **甘特图可视化**：直观展示各科室任务进度和时间节点
- **角色配置**：支持配置各科室负责人、联络方式
- **进度追踪**：实时追踪任务完成状态，计算整体完成度
- **逾期提醒**：检测逾期任务，生成提醒清单

## 技术栈

- TypeScript + Node.js + Express
- 前端：HTML + CSS + JavaScript（使用 Gantt.js）
- 数据存储：JSON 文件

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建
npm run build

# 运行 CLI
npx gantt-cli status
```

## 项目结构

```
grade-review-path-planner/
├── data/              # 数据文件
├── templates/         # 前端模板
├── src/
│   ├── models/       # 数据模型
│   ├── services/     # 业务逻辑
│   ├── routes/      # API 路由
│   └── utils/       # 工具函数
└── ...
```

## 使用说明

1. 启动服务后访问 http://localhost:3000 查看甘特图
2. 使用 CLI 工具查看进度：`npx gantt-cli status`
3. 导出报表：`npx gantt-cli export --format md`

---

## 支持作者

如果您觉得这个项目对您有帮助，欢迎打赏支持！
Wechat:gdgdmp
![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| 币种 | 地址 |
|------|------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
