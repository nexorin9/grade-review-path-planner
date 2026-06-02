/**
 * 进度路由
 * GET /api/progress/overall - 获取全院完成度
 * GET /api/progress/department/:deptId - 获取科室完成度
 * GET /api/progress/article/:articleId - 获取条文完成度
 * GET /api/progress/summary - 获取统计摘要
 */

import { Router } from 'express';
import { ProgressTracker, progressTracker } from '../services/progress-tracker.js';

export const progressRouter = Router();

const tracker = progressTracker;

// 获取全院完成度
progressRouter.get('/overall', (req, res) => {
  try {
    const progress = tracker.getOverallProgress();
    const distribution = tracker.getOverallStatusDistribution();
    res.json({
      success: true,
      data: {
        progress,
        distribution
      }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch overall progress',
      message: error.message
    });
  }
});

// 获取科室完成度
progressRouter.get('/department/:deptId', (req, res) => {
  try {
    const progress = tracker.getDepartmentProgress(req.params.deptId);
    const distribution = tracker.getDepartmentStatusDistribution(req.params.deptId);
    res.json({
      success: true,
      data: {
        departmentId: req.params.deptId,
        progress,
        distribution
      }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch department progress',
      message: error.message
    });
  }
});

// 获取条文完成度
progressRouter.get('/article/:articleId', (req, res) => {
  try {
    const progress = tracker.getArticleProgress(req.params.articleId);
    const distribution = tracker.getArticleStatusDistribution(req.params.articleId);
    res.json({
      success: true,
      data: {
        articleId: req.params.articleId,
        progress,
        distribution
      }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch article progress',
      message: error.message
    });
  }
});

// 获取统计摘要
progressRouter.get('/summary', (req, res) => {
  try {
    const summary = tracker.getSummary();
    const overdueStats = tracker.getOverdueStats();
    res.json({
      success: true,
      data: {
        ...summary,
        overdueStats
      }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch summary',
      message: error.message
    });
  }
});

// 获取逾期任务列表
progressRouter.get('/overdue', (req, res) => {
  try {
    const overdueTasks = tracker.getOverdueTasks();
    const overdueStats = tracker.getOverdueStats();
    res.json({
      success: true,
      data: {
        tasks: overdueTasks,
        stats: overdueStats
      }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch overdue tasks',
      message: error.message
    });
  }
});