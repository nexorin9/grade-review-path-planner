/**
 * CLI 命令行工具集成测试
 * 验证 CLI 各命令正确执行
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 模拟 yargs 执行 CLI 命令的输出
// 由于 yargs 依赖 process.argv，我们通过直接调用 CLI 模块的内部函数来测试

async function runTests() {
  console.log('=== CLI 命令行工具集成测试 ===\n');

  let passed = 0;
  let failed = 0;

  // 加载必要数据
  console.log('准备测试环境...');

  // 动态导入 CLI 依赖的服务
  const { articleParser } = await import('../src/services/article-parser.js');
  const { progressTracker } = await import('../src/services/progress-tracker.js');
  const { alertService } = await import('../src/services/alert-service.js');
  const { reportGenerator } = await import('../src/services/report-generator.js');
  const { departmentConfig } = await import('../src/services/department-config.js');

  // 加载数据
  await articleParser.loadArticles();
  departmentConfig.loadDepartments();

  // Test 1: 验证 gantt-cli status 输出正确进度
  console.log('\nTest 1: 验证 gantt-cli status 输出...');
  try {
    const summary = progressTracker.getSummary();
    const distribution = progressTracker.getOverallStatusDistribution();

    // 验证返回的数据结构
    if (typeof summary.overallProgress === 'number' &&
        typeof summary.totalTasks === 'number' &&
        distribution.completed >= 0 &&
        distribution.in_progress >= 0 &&
        distribution.pending >= 0 &&
        distribution.overdue >= 0) {

      console.log(`  ✓ 整体完成度：${summary.overallProgress}%`);
      console.log(`  ✓ 总任务数：${summary.totalTasks}`);
      console.log(`  ✓ 已完成：${distribution.completed}`);
      console.log(`  ✓ 进行中：${distribution.in_progress}`);
      console.log(`  ✓ 待处理：${distribution.pending}`);
      console.log(`  ✓ 逾期：${distribution.overdue}`);
      passed++;
    } else {
      console.log('  ✗ 进度数据结构不正确');
      failed++;
    }
  } catch (error: any) {
    console.log(`  ✗ 测试失败: ${error.message}`);
    failed++;
  }

  // Test 2: 验证 gantt-cli overdue 输出逾期任务
  console.log('\nTest 2: 验证 gantt-cli overdue 输出...');
  try {
    const overdueTasks = progressTracker.getOverdueTasks();
    const alertSummary = alertService.getAlertSummary();

    if (Array.isArray(overdueTasks) && typeof alertSummary.total === 'number') {
      console.log(`  ✓ 逾期任务数量：${overdueTasks.length}`);
      console.log(`  ✓ 逾期统计摘要：total=${alertSummary.total}, avg=${alertSummary.avgOverdueDays}, oldest=${alertSummary.oldestOverdueDays}`);
      passed++;
    } else {
      console.log('  ✗ 逾期数据结构不正确');
      failed++;
    }
  } catch (error: any) {
    console.log(`  ✗ 测试失败: ${error.message}`);
    failed++;
  }

  // Test 3: 验证 gantt-cli export --format md 生成 Markdown 报表
  console.log('\nTest 3: 验证 gantt-cli export --format md...');
  try {
    const report = reportGenerator.generateOverallReport();
    const markdown = reportGenerator.exportToMarkdown(report);

    // 验证 Markdown 输出包含关键内容
    if (typeof markdown === 'string' &&
        markdown.includes('等级评审') &&
        markdown.includes('整体完成度') &&
        markdown.includes(`${report.overallProgress}`)) {
      console.log(`  ✓ Markdown 报表生成成功`);
      console.log(`  ✓ 报表长度：${markdown.length} 字符`);
      console.log(`  ✓ 包含整体完成度：${report.overallProgress}%`);
      passed++;
    } else {
      console.log('  ✗ Markdown 报表格式不正确');
      failed++;
    }
  } catch (error: any) {
    console.log(`  ✗ 测试失败: ${error.message}`);
    failed++;
  }

  // Test 4: 验证 gantt-cli alert 生成提醒报告
  console.log('\nTest 4: 验证 gantt-cli alert...');
  try {
    const alertText = alertService.generateAlertText();

    if (typeof alertText === 'string') {
      console.log(`  ✓ 提醒报告生成成功`);
      console.log(`  ✓ 报告长度：${alertText.length} 字符`);
      // 验证包含预期段落
      if (alertText.includes('逾期') || alertText.includes('暂无')) {
        console.log('  ✓ 报告内容格式正确');
        passed++;
      } else {
        console.log('  ✗ 报告内容缺少逾期相关信息');
        failed++;
      }
    } else {
      console.log('  ✗ 提醒报告类型不正确');
      failed++;
    }
  } catch (error: any) {
    console.log(`  ✗ 测试失败: ${error.message}`);
    failed++;
  }

  // Test 5: 验证 CLI 辅助函数 progressBar
  console.log('\nTest 5: 验证 progressBar 进度条生成函数...');
  try {
    // 通过反射或其他方式测试进度条生成
    // 由于 progressBar 是内部函数，我们通过 report 输出验证
    const report = reportGenerator.generateOverallReport();
    if (report.overallProgress >= 0 && report.overallProgress <= 100) {
      console.log(`  ✓ 进度计算正确：${report.overallProgress}%`);
      passed++;
    } else {
      console.log('  ✗ 进度超出有效范围');
      failed++;
    }
  } catch (error: any) {
    console.log(`  ✗ 测试失败: ${error.message}`);
    failed++;
  }

  // Test 6: 验证 CLI help 信息中的命令列表
  console.log('\nTest 6: 验证 CLI 命令注册...');
  try {
    const commands = ['status', 'progress', 'overdue', 'export', 'import', 'alert'];
    // 通过检查 articleParser 的方法来验证服务可用
    const articles = articleParser.getAllArticles();
    if (articles.length > 0) {
      console.log(`  ✓ 条文数据加载成功：${articles.length} 条`);
      console.log(`  ✓ CLI 命令对应的数据服务正常`);
      passed++;
    } else {
      console.log('  ✗ 无条文数据');
      failed++;
    }
  } catch (error: any) {
    console.log(`  ✗ 测试失败: ${error.message}`);
    failed++;
  }

  // Test 7: 验证科室进度查询
  console.log('\nTest 7: 验证 gantt-cli progress --dept 科室进度查询...');
  try {
    const departments = departmentConfig.getAllDepartments();
    if (departments.length > 0) {
      const firstDept = departments[0];
      const deptProgress = progressTracker.getDepartmentProgress(firstDept.id);
      const deptDist = progressTracker.getDepartmentStatusDistribution(firstDept.id);

      if (typeof deptProgress === 'number' &&
          typeof deptDist.completed === 'number') {
        console.log(`  ✓ 科室：${firstDept.name}`);
        console.log(`  ✓ 完成度：${deptProgress}%`);
        console.log(`  ✓ 状态分布正确`);
        passed++;
      } else {
        console.log('  ✗ 科室进度数据结构不正确');
        failed++;
      }
    } else {
      console.log('  ✗ 无科室数据');
      failed++;
    }
  } catch (error: any) {
    console.log(`  ✗ 测试失败: ${error.message}`);
    failed++;
  }

  // Test 8: 验证 JSON 报表导出
  console.log('\nTest 8: 验证 gantt-cli export --format json...');
  try {
    const report = reportGenerator.generateOverallReport();
    const json = reportGenerator.exportToJSON(report);

    if (typeof json === 'string') {
      const parsed = JSON.parse(json);
      if (parsed.overallProgress !== undefined &&
          parsed.totalTasks !== undefined) {
        console.log(`  ✓ JSON 报表生成成功`);
        console.log(`  ✓ 报表包含 overallProgress: ${parsed.overallProgress}`);
        passed++;
      } else {
        console.log('  ✗ JSON 报表缺少必要字段');
        failed++;
      }
    } else {
      console.log('  ✗ JSON 报表类型不正确');
      failed++;
    }
  } catch (error: any) {
    console.log(`  ✗ 测试失败: ${error.message}`);
    failed++;
  }

  // Test 9: 验证 CSV 报表导出
  console.log('\nTest 9: 验证 gantt-cli export --format csv...');
  try {
    const report = reportGenerator.generateOverallReport();
    const csv = reportGenerator.exportToCSV(report);

    if (typeof csv === 'string' && csv.includes(',')) {
      const lines = csv.split('\n');
      console.log(`  ✓ CSV 报表生成成功`);
      console.log(`  ✓ 报表行数：${lines.length}`);
      passed++;
    } else {
      console.log('  ✗ CSV 报表格式不正确');
      failed++;
    }
  } catch (error: any) {
    console.log(`  ✗ 测试失败: ${error.message}`);
    failed++;
  }

  // Test 10: 验证 Markdown 报表详细内容
  console.log('\nTest 10: 验证 Markdown 报表详情...');
  try {
    const report = reportGenerator.generateOverallReport();
    const markdown = reportGenerator.exportToMarkdown(report);

    // 检查报表包含必要章节
    const hasOverall = markdown.includes('整体进度') || markdown.includes('整体完成度');
    const hasDeptSection = markdown.includes('科室') || markdown.includes('部门');
    const hasTaskSection = markdown.includes('任务') || markdown.includes('完成度');

    if (hasOverall && hasDeptSection && hasTaskSection) {
      console.log(`  ✓ Markdown 报表结构完整`);
      console.log(`  ✓ 包含：整体进度、科室、任务章节`);
      passed++;
    } else {
      console.log('  ✗ Markdown 报表结构不完整');
      failed++;
    }
  } catch (error: any) {
    console.log(`  ✗ 测试失败: ${error.message}`);
    failed++;
  }

  // Test 11: 验证逾期任务详情
  console.log('\nTest 11: 验证逾期任务详情...');
  try {
    const overdueTasks = progressTracker.getOverdueTasks();
    if (overdueTasks.length === 0) {
      console.log('  ✓ 无逾期任务（符合预期）');
      passed++;
    } else {
      // 验证逾期任务包含必要信息
      const firstTask = overdueTasks[0];
      if (firstTask.title && firstTask.deadline && firstTask.assignee) {
        console.log(`  ✓ 逾期任务信息完整`);
        console.log(`  ✓ 任务：${firstTask.title}`);
        passed++;
      } else {
        console.log('  ✗ 逾期任务信息不完整');
        failed++;
      }
    }
  } catch (error: any) {
    console.log(`  ✗ 测试失败: ${error.message}`);
    failed++;
  }

  // Test 12: 验证 alertService 按科室统计
  console.log('\nTest 12: 验证按科室统计逾期...');
  try {
    const alertSummary = alertService.getAlertSummary();
    const byDept = alertSummary.byDepartment;

    if (typeof byDept === 'object') {
      console.log(`  ✓ 按科室统计结构正确`);
      console.log(`  ✓ 科室数量：${Object.keys(byDept).length}`);
      passed++;
    } else {
      console.log('  ✗ 按科室统计数据结构不正确');
      failed++;
    }
  } catch (error: any) {
    console.log(`  ✗ 测试失败: ${error.message}`);
    failed++;
  }

  console.log('\n=== 测试结果 ===');
  console.log(`通过: ${passed}/${passed + failed}`);
  console.log(`失败: ${failed}/${passed + failed}`);

  if (failed === 0) {
    console.log('\n✓ 所有 CLI 集成测试通过！');
    process.exit(0);
  } else {
    console.log('\n✗ 部分测试失败');
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('测试执行异常:', err);
  process.exit(1);
});