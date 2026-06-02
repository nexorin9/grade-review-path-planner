/**
 * 任务路由
 * GET /api/tasks - 获取所有任务
 * GET /api/tasks/:id - 获取单条任务
 * GET /api/tasks/:id/progress - 获取任务进度
 * PUT /api/tasks/:id - 更新任务
 */

import { Router } from 'express';
import { ProgressTracker, progressTracker } from '../services/progress-tracker.js';
import { TaskStatus } from '../models/types.js';
import { authService, authMiddleware, requireEditPermission } from '../services/auth-service.js';

export const tasksRouter = Router();

// 应用认证中间件
tasksRouter.use(authMiddleware);

const tracker = progressTracker;

// 获取所有任务
tasksRouter.get('/', (req, res) => {
  try {
    const { status, department, articleId } = req.query;
    // 根据用户权限过滤任务
    let tasks = authService.getVisibleTasks(req.user);

    if (status) {
      tasks = tasks.filter(t => t.status === status);
    }
    if (department) {
      tasks = tasks.filter(t => t.assignee === department);
    }
    if (articleId) {
      tasks = tasks.filter(t => t.articleId === articleId);
    }

    res.json({
      success: true,
      data: tasks,
      total: tasks.length,
      user: {
        id: req.user.id,
        role: req.user.role,
        departmentId: req.user.departmentId
      }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch tasks',
      message: error.message
    });
  }
});

// 获取单条任务
tasksRouter.get('/:id', (req, res) => {
  try {
    const task = tracker.getTaskById(req.params.id);
    if (!task) {
      res.status(404).json({
        success: false,
        error: 'Task not found'
      });
      return;
    }
    res.json({
      success: true,
      data: task
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch task',
      message: error.message
    });
  }
});

// 获取任务进度
tasksRouter.get('/:id/progress', (req, res) => {
  try {
    const progress = tracker.getTaskProgress(req.params.id);
    if (!progress) {
      res.status(404).json({
        success: false,
        error: 'Task not found'
      });
      return;
    }
    res.json({
      success: true,
      data: progress
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch task progress',
      message: error.message
    });
  }
});

// 更新任务
tasksRouter.put('/:id', requireEditPermission, (req, res) => {
  try {
    const { status, progress } = req.body;
    const taskId = req.params.id;

    if (status) {
      tracker.updateTaskStatus(taskId, status as TaskStatus);
    }
    if (typeof progress === 'number') {
      tracker.updateTaskProgress(taskId, progress);
    }

    const updatedTask = tracker.getTaskById(taskId);
    if (!updatedTask) {
      res.status(404).json({
        success: false,
        error: 'Task not found'
      });
      return;
    }

    res.json({
      success: true,
      data: updatedTask
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to update task',
      message: error.message
    });
  }
});

// 批量更新任务状态
tasksRouter.post('/batch-update', (req, res) => {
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