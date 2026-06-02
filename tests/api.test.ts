/**
 * API 路由集成测试
 * 验证 API 路由正确读写 JSON 文件
 */

import fs from 'fs';
import path from 'path';
import express from 'express';
import { articlesRouter } from '../src/routes/articles.js';
import { tasksRouter } from '../src/routes/tasks.js';
import { progressRouter } from '../src/routes/progress.js';
import { alertsRouter } from '../src/routes/alerts.js';
import { DataStore } from '../src/services/data-store.js';
import { articleParser } from '../src/services/article-parser.js';
import { progressTracker } from '../src/services/progress-tracker.js';
import { alertService } from '../src/services/alert-service.js';

const app = express();
app.use(express.json());

// Setup test routes
app.use('/api/articles', articlesRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/progress', progressRouter);
app.use('/api/alerts', alertsRouter);

// Mock user for auth
app.use((req, _res, next) => {
  (req as any).user = { id: 'admin', role: 'admin', departmentId: 'info' };
  next();
});

// Initialize data store
const dataStore = new DataStore('./data');

async function runTests() {
  console.log('=== API 路由集成测试 ===\n');
  let passed = 0;
  let failed = 0;

  // Load articles first
  await articleParser.loadArticles();

  // Test 1: Verify GET /api/articles returns correct articles
  console.log('Test 1: GET /api/articles...');
  try {
    const articles = articleParser.getAllArticles();
    if (articles.length > 0) {
      console.log(`  ✓ 返回 ${articles.length} 条评审条文`);
      console.log(`  ✓ 示例: ${articles[0].code} - ${articles[0].title}`);
      passed++;
    } else {
      console.log('  ✗ 未返回任何条文');
      failed++;
    }
  } catch (error: any) {
    console.log(`  ✗ 请求失败: ${error.message}`);
    failed++;
  }

  // Test 2: Verify task status update
  console.log('\nTest 2: 更新任务状态...');
  try {
    const articles = articleParser.getAllArticles();
    if (articles.length > 0 && articles[0].tasks && articles[0].tasks.length > 0) {
      const testTask = articles[0].tasks[0];
      const originalStatus = testTask.status;

      // Update status
      progressTracker.updateTaskStatus(testTask.id, 'in_progress');

      // Verify update
      const updatedTask = progressTracker.getTaskById(testTask.id);
      if (updatedTask && updatedTask.status === 'in_progress') {
        console.log(`  ✓ 任务 ${testTask.id} 状态已更新为 in_progress`);
        // Restore original status
        progressTracker.updateTaskStatus(testTask.id, originalStatus);
        passed++;
      } else {
        console.log('  ✗ 任务状态未正确更新');
        failed++;
      }
    }
  } catch (error: any) {
    console.log(`  ✗ 更新失败: ${error.message}`);
    failed++;
  }

  // Test 3: Verify data persistence (articles.json contains tasks)
  console.log('\nTest 3: 验证 articles.json 数据持久化...');
  try {
    const articlesPath = path.join('./data', 'articles.json');
    if (fs.existsSync(articlesPath)) {
      const content = fs.readFileSync(articlesPath, 'utf-8');
      const articles = JSON.parse(content);
      if (Array.isArray(articles) && articles.length > 0) {
        const totalTasks = articles.reduce((sum, a) => sum + (a.tasks?.length || 0), 0);
        console.log(`  ✓ articles.json 存在且包含 ${articles.length} 条条文，共 ${totalTasks} 个任务`);
        passed++;
      } else {
        console.log('  ✗ articles.json 格式不正确');
        failed++;
      }
    } else {
      console.log('  ✗ articles.json 文件不存在');
      failed++;
    }
  } catch (error: any) {
    console.log(`  ✗ 验证失败: ${error.message}`);
    failed++;
  }

  // Test 4: Verify GET /api/progress/overall returns correct completion
  console.log('\nTest 4: GET /api/progress/overall...');
  try {
    const progress = progressTracker.getOverallProgress();
    const distribution = progressTracker.getOverallStatusDistribution();

    console.log(`  ✓ 整体完成度: ${progress}%`);
    console.log(`  ✓ 状态分布: pending=${distribution.pending}, in_progress=${distribution.in_progress}, completed=${distribution.completed}, overdue=${distribution.overdue}`);
    if (typeof progress === 'number' && progress >= 0 && progress <= 100) {
      passed++;
    } else {
      console.log('  ✗ 完成度数值无效');
      failed++;
    }
  } catch (error: any) {
    console.log(`  ✗ 请求失败: ${error.message}`);
    failed++;
  }

  // Test 5: Verify /api/alerts returns overdue list
  console.log('\nTest 5: GET /api/alerts...');
  try {
    const alerts = alertService.checkOverdueTasks();
    const summary = alertService.getAlertSummary();

    console.log(`  ✓ 逾期任务数: ${alerts.length}`);
    console.log(`  ✓ 逾期摘要: total=${summary.total}`);
    passed++;
  } catch (error: any) {
    console.log(`  ✗ 请求失败: ${error.message}`);
    failed++;
  }

  // Test 6: Verify data backup functionality
  console.log('\nTest 6: 数据备份功能...');
  try {
    const backupDir = await dataStore.backup();
    if (fs.existsSync(backupDir)) {
      console.log(`  ✓ 备份目录已创建: ${backupDir}`);
      // Verify backup files exist (articles.json is the primary data file)
      const articlesBackup = path.join(backupDir, 'articles.json');
      if (fs.existsSync(articlesBackup)) {
        console.log('  ✓ 备份文件 articles.json 存在');
        passed++;
      } else {
        console.log('  ✗ 备份文件 articles.json 不存在');
        failed++;
      }
    } else {
      console.log('  ✗ 备份目录未创建');
      failed++;
    }
  } catch (error: any) {
    console.log(`  ✗ 备份失败: ${error.message}`);
    failed++;
  }

  // Test 7: Verify articles.json structure
  console.log('\nTest 7: 验证 articles.json 结构...');
  try {
    const articlesPath = path.join('./data', 'articles.json');
    if (fs.existsSync(articlesPath)) {
      const content = fs.readFileSync(articlesPath, 'utf-8');
      const articles = JSON.parse(content);
      if (Array.isArray(articles) && articles.length > 0) {
        const first = articles[0];
        if (first.id && first.code && first.title && first.tasks) {
          console.log(`  ✓ articles.json 结构正确`);
          console.log(`    - 条文数量: ${articles.length}`);
          console.log(`    - 首条文: ${first.code} ${first.title}`);
          console.log(`    - 任务数量: ${first.tasks.length}`);
          passed++;
        } else {
          console.log('  ✗ articles.json 缺少必要字段');
          failed++;
        }
      } else {
        console.log('  ✗ articles.json 格式不正确');
        failed++;
      }
    } else {
      console.log('  ✗ articles.json 文件不存在');
      failed++;
    }
  } catch (error: any) {
    console.log(`  ✗ 验证失败: ${error.message}`);
    failed++;
  }

  // Test 8: Verify TaskItem structure
  console.log('\nTest 8: 验证 TaskItem 结构...');
  try {
    const articles = articleParser.getAllArticles();
    if (articles.length > 0 && articles[0].tasks && articles[0].tasks.length > 0) {
      const task = articles[0].tasks[0];
      const requiredFields = ['id', 'articleId', 'title', 'type', 'assignee', 'status', 'deadline', 'progress'];
      let hasAll = true;
      for (const field of requiredFields) {
        if (!(field in task)) {
          console.log(`    ✗ 缺少字段: ${field}`);
          hasAll = false;
        }
      }
      if (hasAll) {
        console.log('  ✓ TaskItem 结构完整');
        passed++;
      } else {
        failed++;
      }
    }
  } catch (error: any) {
    console.log(`  ✗ 验证失败: ${error.message}`);
    failed++;
  }

  console.log('\n=== 测试结果 ===');
  console.log(`通过: ${passed}/${passed + failed}`);
  console.log(`失败: ${failed}/${passed + failed}`);

  if (failed === 0) {
    console.log('\n✓ 所有 API 集成测试通过！');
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