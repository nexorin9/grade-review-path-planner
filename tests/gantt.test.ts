/**
 * 甘特图渲染集成测试
 * 验证条文加载→任务拆解→甘特图渲染全流程
 */

import { articleParser } from '../src/services/article-parser.js';
import { taskSplitter } from '../src/services/task-splitter.js';
import { ganttTransformer } from '../src/services/gantt-transformer.js';
import { ReviewArticle, TaskItem } from '../src/models/types.js';

async function runTests() {
  console.log('=== 甘特图渲染集成测试 ===\n');
  let passed = 0;
  let failed = 0;

  // Test 1: 验证 articles.json 加载正确
  console.log('Test 1: 加载评审条文数据...');
  try {
    const articles = await articleParser.loadArticles();
    if (articles.length > 0) {
      console.log(`  ✓ 成功加载 ${articles.length} 条评审条文`);
      const firstArticle = articles[0];
      console.log(`  ✓ 示例条文: ${firstArticle.code} - ${firstArticle.title}`);
      console.log(`  ✓ 包含 ${firstArticle.tasks?.length || 0} 个任务`);
      passed++;
    } else {
      console.log('  ✗ 未加载到任何条文');
      failed++;
    }
  } catch (error: any) {
    console.log(`  ✗ 加载失败: ${error.message}`);
    failed++;
  }

  // Test 2: 验证 task-splitter 拆解出正确子任务
  console.log('\nTest 2: 测试任务拆解引擎...');
  try {
    const articles = articleParser.getAllArticles();
    if (articles.length > 0) {
      const article = articles[0];
      const task = article.tasks?.[0];
      if (task) {
        const subTasks = taskSplitter.splitTask(article, task);
        console.log(`  ✓ 任务 "${task.title}" 拆解为 ${subTasks.length} 个子任务`);
        subTasks.forEach((st, i) => {
          console.log(`    ${i + 1}. ${st.title} (截止: ${st.deadline})`);
        });
        if (subTasks.length > 0) {
          passed++;
        } else {
          failed++;
        }
      }
    }
  } catch (error: any) {
    console.log(`  ✗ 拆解失败: ${error.message}`);
    failed++;
  }

  // Test 3: 验证 gantt-transformer 生成正确的甘特图行数据
  console.log('\nTest 3: 测试甘特图数据转换...');
  try {
    const articles = articleParser.getAllArticles();
    const allTasks = articles.flatMap(a => a.tasks || []);
    const rows = ganttTransformer.transformToGanttRows(allTasks, articles);
    console.log(`  ✓ 生成 ${rows.length} 条甘特图行数据`);

    if (rows.length > 0) {
      const firstRow = rows[0];
      console.log(`  ✓ 首行数据: "${firstRow.text}"`);
      console.log(`    - 开始日期: ${firstRow.start_date}`);
      console.log(`    - 截止日期: ${firstRow.end_date}`);
      console.log(`    - 负责科室: ${firstRow.department}`);
      console.log(`    - 进度: ${firstRow.progress}%`);
      passed++;
    } else {
      failed++;
    }
  } catch (error: any) {
    console.log(`  ✗ 转换失败: ${error.message}`);
    failed++;
  }

  // Test 4: 验证甘特图配置
  console.log('\nTest 4: 验证甘特图配置...');
  try {
    const config = ganttTransformer.getGanttConfig();
    console.log(`  ✓ 视图模式: ${config.viewMode}`);
    console.log(`  ✓ 列宽(周视图): ${config.columnWidth.week}px`);
    console.log(`  ✓ 行高: ${config.rowHeight}px`);
    console.log(`  ✓ 任务条高度: ${config.barHeight}px`);
    passed++;
  } catch (error: any) {
    console.log(`  ✗ 配置读取失败: ${error.message}`);
    failed++;
  }

  // Test 5: 验证时间轴计算
  console.log('\nTest 5: 验证时间轴计算...');
  try {
    const articles = articleParser.getAllArticles();
    const allTasks = articles.flatMap(a => a.tasks || []);
    const timeline = ganttTransformer.buildGanttTimeline(allTasks);
    console.log(`  ✓ 最早开始: ${timeline.earliestStart}`);
    console.log(`  ✓ 最晚截止: ${timeline.latestDeadline}`);
    console.log(`  ✓ 总天数: ${timeline.totalDays}天`);
    passed++;
  } catch (error: any) {
    console.log(`  ✗ 时间轴计算失败: ${error.message}`);
    failed++;
  }

  // Test 6: 验证分组功能
  console.log('\nTest 6: 验证按科室分组...');
  try {
    const articles = articleParser.getAllArticles();
    const allTasks = articles.flatMap(a => a.tasks || []);
    const rows = ganttTransformer.transformToGanttRows(allTasks, articles);
    const grouped = ganttTransformer.groupByDepartment(rows);
    console.log(`  ✓ 按科室分为 ${grouped.size} 组`);
    grouped.forEach((tasks, dept) => {
      console.log(`    - ${dept}: ${tasks.length} 个任务`);
    });
    passed++;
  } catch (error: any) {
    console.log(`  ✗ 分组失败: ${error.message}`);
    failed++;
  }

  // Test 7: 验证整体进度计算
  console.log('\nTest 7: 验证整体进度计算...');
  try {
    const articles = articleParser.getAllArticles();
    const allTasks = articles.flatMap(a => a.tasks || []);
    const rows = ganttTransformer.transformToGanttRows(allTasks, articles);
    const progress = ganttTransformer.calculateOverallProgress(rows);
    console.log(`  ✓ 整体完成度: ${progress}%`);
    passed++;
  } catch (error: any) {
    console.log(`  ✗ 进度计算失败: ${error.message}`);
    failed++;
  }

  // Test 8: 验证 API 路由数据格式
  console.log('\nTest 8: 验证 API 路由数据格式...');
  try {
    const articles = articleParser.getAllArticles();
    const allTasks = articles.flatMap(a => a.tasks || []);
    const rows = ganttTransformer.transformToGanttRows(allTasks, articles);
    const timeline = ganttTransformer.buildGanttTimeline(allTasks);
    const frontendData = ganttTransformer.prepareForFrontend(rows, timeline);

    console.log(`  ✓ 返回 ${frontendData.rows.length} 行数据`);
    console.log(`  ✓ 科室列表: ${frontendData.departmentList.join(', ')}`);
    console.log(`  ✓ 类别列表: ${frontendData.categoryList.join(', ')}`);
    passed++;
  } catch (error: any) {
    console.log(`  ✗ API数据准备失败: ${error.message}`);
    failed++;
  }

  // Test 9: 验证甘特图前端数据结构
  console.log('\nTest 9: 验证甘特图前端数据结构...');
  try {
    const articles = articleParser.getAllArticles();
    const allTasks = articles.flatMap(a => a.tasks || []);
    const rows = ganttTransformer.transformToGanttRows(allTasks, articles);

    // 检查必需字段
    const requiredFields = ['id', 'text', 'start_date', 'end_date', 'progress', 'department', 'status'];
    let allValid = true;
    if (rows.length > 0) {
      for (const field of requiredFields) {
        if (!(field in rows[0])) {
          console.log(`    ✗ 缺少字段: ${field}`);
          allValid = false;
        }
      }
      if (allValid) {
        console.log(`  ✓ 所有必需字段都存在: ${requiredFields.join(', ')}`);
        passed++;
      } else {
        failed++;
      }
    } else {
      console.log('  ✗ 无数据行');
      failed++;
    }
  } catch (error: any) {
    console.log(`  ✗ 结构验证失败: ${error.message}`);
    failed++;
  }

  // Test 10: 验证多类型任务处理
  console.log('\nTest 10: 验证不同类型任务处理...');
  try {
    const articles = articleParser.getAllArticles();
    const docTasks = articles.flatMap(a => a.tasks || []).filter(t => t.type === 'doc');
    const demoTasks = articles.flatMap(a => a.tasks || []).filter(t => t.type === 'demo');
    const systemTasks = articles.flatMap(a => a.tasks || []).filter(t => t.type === 'system');

    console.log(`  ✓ 文案类(doc): ${docTasks.length} 个`);
    console.log(`  ✓ 演示类(demo): ${demoTasks.length} 个`);
    console.log(`  ✓ 系统类(system): ${systemTasks.length} 个`);
    passed++;
  } catch (error: any) {
    console.log(`  ✗ 类型统计失败: ${error.message}`);
    failed++;
  }

  // Test 11: 验证逾期检测
  console.log('\nTest 11: 验证任务状态统计...');
  try {
    const articles = articleParser.getAllArticles();
    const allTasks = articles.flatMap(a => a.tasks || []);
    const rows = ganttTransformer.transformToGanttRows(allTasks, articles);
    const statusSummary = ganttTransformer.getStatusSummary(rows);

    console.log(`  ✓ 待处理(pending): ${statusSummary.pending} 个`);
    console.log(`  ✓ 进行中(in_progress): ${statusSummary.in_progress} 个`);
    console.log(`  ✓ 已完成(completed): ${statusSummary.completed} 个`);
    console.log(`  ✓ 逾期(overdue): ${statusSummary.overdue} 个`);
    passed++;
  } catch (error: any) {
    console.log(`  ✗ 状态统计失败: ${error.message}`);
    failed++;
  }

  console.log('\n=== 测试结果 ===');
  console.log(`通过: ${passed}/${passed + failed}`);
  console.log(`失败: ${failed}/${passed + failed}`);

  if (failed === 0) {
    console.log('\n✓ 所有集成测试通过！');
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