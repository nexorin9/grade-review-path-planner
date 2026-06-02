/**
 * CLI 命令行工具
 * 提供 gantt-cli 命令用于查看进度、导出报表、检测逾期
 */

import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import { progressTracker } from './services/progress-tracker.js';
import { alertService } from './services/alert-service.js';
import { reportGenerator } from './services/report-generator.js';
import { articleParser } from './services/article-parser.js';
import { departmentConfig } from './services/department-config.js';
import * as fs from 'fs';
import * as path from 'path';

interface GlobalArgs {
  help?: boolean;
}

interface ProgressArgs {
  dept?: string;
}

interface ExportArgs {
  format?: string;
}

interface ImportArgs {
  file: string;
}

/**
 * 确保数据已加载
 */
async function ensureDataLoaded(): Promise<void> {
  await articleParser.loadArticles();
}

interface ProgressArgs2 {
  dept?: string;
}

interface ExportArgs2 {
  format?: string;
}

interface ImportArgs2 {
  file: string;
}

/**
 * 获取数据目录路径
 */
function getDataDir(): string {
  return path.join(process.cwd(), 'data');
}

/**
 * 查看整体进度
 */
function showStatus(): void {
  console.log('\n===== 等级评审整体进度 =====\n');

  const summary = progressTracker.getSummary();
  const distribution = progressTracker.getOverallStatusDistribution();

  console.log(`整体完成度：${summary.overallProgress}%`);
  console.log(`总任务数：${summary.totalTasks}`);
  console.log('');
  console.log('任务状态分布：');
  console.log(`  ✅ 已完成：${distribution.completed}`);
  console.log(`  🔄 进行中：${distribution.in_progress}`);
  console.log(`  ⏳ 待处理：${distribution.pending}`);
  console.log(`  ⚠️  已逾期：${distribution.overdue}`);
  console.log('');

  // 条文进度
  const articles = articleParser.getAllArticles();
  console.log('===== 条文进度 =====');
  for (const article of articles) {
    const articleProgress = progressTracker.getArticleProgress(article.id);
    const articleDist = progressTracker.getArticleStatusDistribution(article.id);
    const bar = progressBar(articleProgress, 15);
    console.log(`${article.code} ${article.title}`);
    console.log(`  ${bar} ${articleProgress}% (${articleDist.completed}/${article.tasks?.length || 0})`);
  }
  console.log('');

  // 逾期任务
  const overdueTasks = progressTracker.getOverdueTasks();
  const alertSummary = alertService.getAlertSummary();
  if (overdueTasks.length > 0) {
    console.log(`⚠️  逾期任务：${overdueTasks.length} 项`);
    console.log(`   平均逾期：${alertSummary.avgOverdueDays} 天`);
    console.log(`   最长逾期：${alertSummary.oldestOverdueDays} 天`);
  } else {
    console.log('✅ 暂无逾期任务');
  }
  console.log('');
}

/**
 * 查看科室进度
 */
function showDepartmentProgress(deptName?: string): void {
  console.log('\n===== 科室进度查询 =====\n');

  if (deptName) {
    // 查找指定科室
    const departments = departmentConfig.getAllDepartments();
    const dept = departments.find(d => d.name.includes(deptName) || d.id === deptName);

    if (!dept) {
      console.log(`未找到科室：${deptName}`);
      console.log('可用科室：');
      for (const d of departments) {
        console.log(`  - ${d.name} (${d.id})`);
      }
      return;
    }

    const progress = progressTracker.getDepartmentProgress(dept.id);
    const dist = progressTracker.getDepartmentStatusDistribution(dept.id);
    const deptTasks = progressTracker.getTasksByDepartment(dept.id);

    console.log(`科室：${dept.name}`);
    console.log(`完成度：${progress}%`);
    console.log('');
    console.log('任务状态：');
    console.log(`  ✅ 已完成：${dist.completed}`);
    console.log(`  🔄 进行中：${dist.in_progress}`);
    console.log(`  ⏳ 待处理：${dist.pending}`);
    console.log(`  ⚠️  已逾期：${dist.overdue}`);
    console.log('');

    // 逾期任务
    const overdueTasks = deptTasks.filter(t => t.status === 'overdue');
    if (overdueTasks.length > 0) {
      console.log('⚠️  逾期任务：');
      for (const task of overdueTasks) {
        const diffDays = Math.ceil((Date.now() - new Date(task.deadline).getTime()) / (1000 * 60 * 60 * 24));
        console.log(`  - ${task.title}（已逾期 ${diffDays} 天）`);
      }
    }
  } else {
    // 显示所有科室
    const departments = departmentConfig.getAllDepartments();
    console.log('科室进度一览：');
    console.log('');

    for (const dept of departments) {
      const progress = progressTracker.getDepartmentProgress(dept.id);
      const dist = progressTracker.getDepartmentStatusDistribution(dept.id);
      const bar = progressBar(progress, 10);
      console.log(`${dept.name}：${bar} ${progress}% (已完成 ${dist.completed} 项)`);
    }
  }
  console.log('');
}

/**
 * 查看逾期任务
 */
function showOverdueTasks(): void {
  console.log('\n===== 逾期任务清单 =====\n');

  const overdueTasks = progressTracker.getOverdueTasks();
  const alertSummary = alertService.getAlertSummary();

  if (overdueTasks.length === 0) {
    console.log('✅ 暂无逾期任务');
    console.log('');
    return;
  }

  console.log(`共 ${overdueTasks.length} 项逾期任务：\n`);

  for (const task of overdueTasks) {
    const diffDays = Math.ceil((Date.now() - new Date(task.deadline).getTime()) / (1000 * 60 * 60 * 24));
    console.log(`⚠️  [${task.assignee}] ${task.title}`);
    console.log(`    条文：${task.articleId} | 截止：${new Date(task.deadline).toLocaleDateString('zh-CN')} | 逾期：${diffDays} 天`);
    console.log('');
  }

  console.log('===== 逾期统计 =====');
  console.log(`总逾期任务：${alertSummary.total}`);
  console.log(`平均逾期：${alertSummary.avgOverdueDays} 天`);
  console.log(`最长逾期：${alertSummary.oldestOverdueDays} 天`);
  console.log('');

  // 按科室统计
  const deptStats = alertSummary.byDepartment;
  if (Object.keys(deptStats).length > 0) {
    console.log('按科室统计：');
    for (const [dept, count] of Object.entries(deptStats)) {
      console.log(`  ${dept}：${count} 项逾期`);
    }
  }
  console.log('');
}

/**
 * 导出报表
 */
function exportReport(format: 'json' | 'csv' | 'md'): void {
  console.log('\n===== 导出报表 =====\n');

  const report = reportGenerator.generateOverallReport();
  let content: string;
  let filename: string;
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

  switch (format) {
    case 'json':
      content = reportGenerator.exportToJSON(report);
      filename = `report-${timestamp}.json`;
      break;
    case 'csv':
      content = reportGenerator.exportToCSV(report);
      filename = `report-${timestamp}.csv`;
      break;
    case 'md':
    default:
      content = reportGenerator.exportToMarkdown(report);
      filename = `report-${timestamp}.md`;
      break;
  }

  const dataDir = getDataDir();
  const filepath = path.join(dataDir, filename);
  fs.writeFileSync(filepath, content, 'utf-8');

  console.log(`报表已导出：${filepath}`);
  console.log('');

  // 显示摘要
  console.log('--- 报表摘要 ---');
  console.log(`整体完成度：${report.overallProgress}%`);
  console.log(`总任务数：${report.totalTasks}`);
  console.log(`已完成：${report.completedTasks}`);
  console.log(`进行中：${report.inProgressTasks}`);
  console.log(`待处理：${report.pendingTasks}`);
  console.log(`已逾期：${report.overdueTasks}`);
  console.log('');
}

/**
 * 导入数据
 */
function importData(filePath: string): void {
  console.log('\n===== 导入数据 =====\n');

  if (!fs.existsSync(filePath)) {
    console.error(`文件不存在：${filePath}`);
    return;
  }

  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const data = JSON.parse(content);

    // 判断数据类型
    if (Array.isArray(data)) {
      if (data.length > 0 && 'code' in data[0]) {
        // 条文数据
        console.log('导入条文数据...');
        articleParser.saveArticles(data);
        console.log(`已导入 ${data.length} 条条文`);
      } else if (data.length > 0 && 'name' in data[0]) {
        // 科室数据
        console.log('导入科室数据...');
        departmentConfig.importFromJson(data);
        console.log(`已导入 ${data.length} 个科室`);
      } else {
        // 任务数据
        console.log('导入任务数据...');
        const articles = articleParser.getAllArticles();
        for (const article of articles) {
          // 匹配导入的任务
          const importedTasks = data.filter((t: any) => t.articleId === article.id);
          if (importedTasks.length > 0) {
            article.tasks = importedTasks;
          }
        }
        articleParser.saveArticles(articles);
        console.log(`已导入 ${data.length} 个任务`);
      }
    }

    console.log('数据导入完成');
  } catch (e: any) {
    console.error(`导入失败：${e.message}`);
  }
  console.log('');
}

/**
 * 生成提醒报告
 */
function showAlerts(): void {
  console.log('\n===== 逾期提醒报告 =====\n');

  const text = alertService.generateAlertText();
  console.log(text);
}

/**
 * 显示帮助信息
 */
function showHelp(): void {
  console.log(`
等级评审路径图可视化系统 - CLI 工具
=====================================

使用方法：npx gantt-cli <命令> [选项]

命令：
  status              查看整体进度（默认命令）
  progress --dept     查看科室进度（可选：--dept <科室名>）
  overdue             查看逾期任务清单
  export --format     导出报表（格式：json|csv|md）
  import --file       导入数据（JSON格式）
  alert               生成逾期提醒报告

示例：
  npx gantt-cli status
  npx gantt-cli progress --dept 信息科
  npx gantt-cli overdue
  npx gantt-cli export --format md
  npx gantt-cli import --file ./data/backup.json
  npx gantt-cli alert

更多帮助请访问：https://github.com/your-repo/grade-review-path-planner
`);
}

/**
 * 生成进度条
 */
function progressBar(percent: number, width: number = 10): string {
  const filled = Math.round(percent / 100 * width);
  const empty = width - filled;
  return '[' + '█'.repeat(filled) + '░'.repeat(empty) + ']';
}

// 主入口
yargs(hideBin(process.argv))
  .command('status', '查看整体进度', {}, async () => {
    await ensureDataLoaded();
    showStatus();
  })
  .command('progress', '查看科室进度', {
    dept: {
      type: 'string',
      description: '科室名称或ID',
      alias: 'd'
    }
  }, async (argv: ProgressArgs2) => {
    await ensureDataLoaded();
    showDepartmentProgress(argv.dept as string | undefined);
  })
  .command('overdue', '查看逾期任务', {}, async () => {
    await ensureDataLoaded();
    showOverdueTasks();
  })
  .command('export', '导出报表', {
    format: {
      type: 'string',
      description: '导出格式（json|csv|md）',
      alias: 'f',
      default: 'md'
    }
  }, async (argv: ExportArgs2) => {
    await ensureDataLoaded();
    const format = argv.format as 'json' | 'csv' | 'md';
    exportReport(format);
  })
  .command('import', '导入数据', {
    file: {
      type: 'string',
      description: '数据文件路径',
      alias: 'i',
      demandOption: true
    }
  }, async (argv: ImportArgs2) => {
    await ensureDataLoaded();
    importData(argv.file as string);
  })
  .command('alert', '生成逾期提醒报告', {}, async () => {
    await ensureDataLoaded();
    showAlerts();
  })
  .demandCommand(1, '请输入命令，或使用 --help 查看帮助')
  .strict()
  .help(false)
  .showHelpOnFail(false)
  .parse();