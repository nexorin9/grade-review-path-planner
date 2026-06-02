/**
 * 批量操作路由
 * POST /api/batch/update-status - 批量更新状态
 * POST /api/batch/assign - 批量指派
 * POST /api/batch/delete - 批量删除
 * POST /api/batch/update-deadline - 批量更新截止日期
 */

import { Router } from 'express';
import { ProgressTracker, progressTracker } from '../services/progress-tracker.js';
import { ArticleParser, articleParser } from '../services/article-parser.js';
import { TaskStatus } from '../models/types.js';

export const batchRouter = Router();

const tracker = progressTracker;
const parser = articleParser;

// 批量更新状态
batchRouter.post('/update-status', (req, res) => {
  try {
    const { taskIds, status } = req.body;
    if (!Array.isArray(taskIds) || !status) {
      res.status(400).json({
        success: false,
        error: 'taskIds array and status are required'
      });
      return;
    }

    const results = taskIds.map(id => {
      const updated = tracker.updateTaskStatus(id, status as TaskStatus);
      return { id, success: !!updated };
    });

    res.json({
      success: true,
      data: results
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Batch update failed',
      message: error.message
    });
  }
});

// 批量指派负责人
batchRouter.post('/assign', (req, res) => {
  try {
    const { taskIds, assignee } = req.body;
    if (!Array.isArray(taskIds) || !assignee) {
      res.status(400).json({
        success: false,
        error: 'taskIds array and assignee are required'
      });
      return;
    }

    const articles = parser.getAllArticles();
    const results = taskIds.map(id => {
      for (const article of articles) {
        const task = article.tasks.find(t => t.id === id);
        if (task) {
          task.assignee = assignee;
          task.updatedAt = new Date();
          return { id, success: true };
        }
      }
      return { id, success: false };
    });

    parser.saveArticles(articles);

    res.json({
      success: true,
      data: results
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Batch assign failed',
      message: error.message
    });
  }
});

// 批量删除
batchRouter.post('/delete', (req, res) => {
  try {
    const { taskIds } = req.body;
    if (!Array.isArray(taskIds)) {
      res.status(400).json({
        success: false,
        error: 'taskIds array is required'
      });
      return;
    }

    const articles = parser.getAllArticles();
    let deleteCount = 0;

    for (const article of articles) {
      const initialLength = article.tasks.length;
      article.tasks = article.tasks.filter(t => !taskIds.includes(t.id));
      deleteCount += initialLength - article.tasks.length;
    }

    parser.saveArticles(articles);

    res.json({
      success: true,
      message: `Deleted ${deleteCount} tasks`,
      data: { deletedCount: deleteCount }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Batch delete failed',
      message: error.message
    });
  }
});

// 批量更新截止日期
batchRouter.post('/update-deadline', (req, res) => {
  try {
    const { taskIds, deadline } = req.body;
    if (!Array.isArray(taskIds) || !deadline) {
      res.status(400).json({
        success: false,
        error: 'taskIds array and deadline are required'
      });
      return;
    }

    const newDeadline = new Date(deadline);
    const articles = parser.getAllArticles();
    const results = taskIds.map(id => {
      for (const article of articles) {
        const task = article.tasks.find(t => t.id === id);
        if (task) {
          task.deadline = newDeadline;
          task.updatedAt = new Date();
          return { id, success: true };
        }
      }
      return { id, success: false };
    });

    parser.saveArticles(articles);

    res.json({
      success: true,
      data: results
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Batch update deadline failed',
      message: error.message
    });
  }
});