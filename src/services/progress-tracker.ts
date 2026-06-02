/**
 * 进度追踪服务
 * 追踪各任务完成状态，支持进度百分比，计算整体完成度
 */

import { TaskItem, TaskStatus, ReviewArticle } from '../models/types.js';
import { ArticleParser, articleParser } from './article-parser.js';

export class ProgressTracker {
  private static instance: ProgressTracker;
  private articleParser: ArticleParser;

  private constructor() {
    this.articleParser = articleParser;
  }

  /**
   * 获取单例实例
   */
  static getInstance(): ProgressTracker {
    if (!ProgressTracker.instance) {
      ProgressTracker.instance = new ProgressTracker();
    }
    return ProgressTracker.instance;
  }

  /**
   * 更新任务状态
   */
  updateTaskStatus(taskId: string, status: TaskStatus): TaskItem | null {
    const articles = this.articleParser.getAllArticles();
    for (const article of articles) {
      const task = article.tasks.find(t => t.id === taskId);
      if (task) {
        task.status = status;
        task.updatedAt = new Date();
        // 如果完成，进度设为100
        if (status === 'completed') {
          task.progress = 100;
        }
        // 保存更新
        this.articleParser.saveArticles(articles);
        return task;
      }
    }
    return null;
  }

  /**
   * 更新任务进度
   */
  updateTaskProgress(taskId: string, progress: number): TaskItem | null {
    const clampedProgress = Math.max(0, Math.min(100, progress));
    const articles = this.articleParser.getAllArticles();
    for (const article of articles) {
      const task = article.tasks.find(t => t.id === taskId);
      if (task) {
        task.progress = clampedProgress;
        task.updatedAt = new Date();
        // 根据进度自动更新状态
        if (clampedProgress === 100) {
          task.status = 'completed';
        } else if (clampedProgress > 0) {
          task.status = 'in_progress';
        }
        this.articleParser.saveArticles(articles);
        return task;
      }
    }
    return null;
  }

  /**
   * 获取单任务进度
   */
  getTaskProgress(taskId: string): { progress: number; status: TaskStatus } | null {
    const articles = this.articleParser.getAllArticles();
    for (const article of articles) {
      const task = article.tasks.find(t => t.id === taskId);
      if (task) {
        return {
          progress: task.progress,
          status: task.status
        };
      }
    }
    return null;
  }

  /**
   * 获取单任务详情
   */
  getTaskById(taskId: string): TaskItem | null {
    const articles = this.articleParser.getAllArticles();
    for (const article of articles) {
      const task = article.tasks.find(t => t.id === taskId);
      if (task) {
        return task;
      }
    }
    return null;
  }

  /**
   * 计算条文完成度
   */
  getArticleProgress(articleId: string): number {
    const article = this.articleParser.getArticleById(articleId);
    if (!article || !article.tasks || article.tasks.length === 0) {
      return 0;
    }

    const totalProgress = article.tasks.reduce((sum, task) => sum + task.progress, 0);
    return Math.round(totalProgress / article.tasks.length);
  }

  /**
   * 获取条文所有任务的状态分布
   */
  getArticleStatusDistribution(articleId: string): Record<TaskStatus, number> {
    const article = this.articleParser.getArticleById(articleId);
    const distribution: Record<TaskStatus, number> = {
      pending: 0,
      in_progress: 0,
      completed: 0,
      overdue: 0
    };

    if (!article || !article.tasks) {
      return distribution;
    }

    for (const task of article.tasks) {
      distribution[task.status]++;
    }

    return distribution;
  }

  /**
   * 计算全院完成度
   */
  getOverallProgress(): number {
    const articles = this.articleParser.getAllArticles();
    const allTasks = articles.flatMap(a => a.tasks || []);

    if (allTasks.length === 0) {
      return 0;
    }

    const totalProgress = allTasks.reduce((sum, task) => sum + task.progress, 0);
    return Math.round(totalProgress / allTasks.length);
  }

  /**
   * 获取全院任务状态分布
   */
  getOverallStatusDistribution(): Record<TaskStatus, number> {
    const articles = this.articleParser.getAllArticles();
    const distribution: Record<TaskStatus, number> = {
      pending: 0,
      in_progress: 0,
      completed: 0,
      overdue: 0
    };

    for (const article of articles) {
      for (const task of article.tasks || []) {
        distribution[task.status]++;
      }
    }

    return distribution;
  }

  /**
   * 计算科室完成度
   */
  getDepartmentProgress(deptId: string): number {
    const articles = this.articleParser.getAllArticles();
    const deptTasks = articles.flatMap(a => a.tasks || [])
      .filter(t => t.assignee === deptId);

    if (deptTasks.length === 0) {
      return 0;
    }

    const totalProgress = deptTasks.reduce((sum, task) => sum + task.progress, 0);
    return Math.round(totalProgress / deptTasks.length);
  }

  /**
   * 获取科室任务状态分布
   */
  getDepartmentStatusDistribution(deptId: string): Record<TaskStatus, number> {
    const articles = this.articleParser.getAllArticles();
    const distribution: Record<TaskStatus, number> = {
      pending: 0,
      in_progress: 0,
      completed: 0,
      overdue: 0
    };

    const deptTasks = articles.flatMap(a => a.tasks || [])
      .filter(t => t.assignee === deptId);

    for (const task of deptTasks) {
      distribution[task.status]++;
    }

    return distribution;
  }

  /**
   * 获取逾期任务列表
   */
  getOverdueTasks(): TaskItem[] {
    const articles = this.articleParser.getAllArticles();
    const now = new Date();
    const overdueTasks: TaskItem[] = [];

    for (const article of articles) {
      for (const task of article.tasks || []) {
        if (task.status !== 'completed' && new Date(task.deadline) < now) {
          overdueTasks.push(task);
        }
      }
    }

    return overdueTasks;
  }

  /**
   * 获取逾期任务统计
   */
  getOverdueStats(): {
    total: number;
    byDepartment: Record<string, number>;
    byArticle: Record<string, number>;
    avgOverdueDays: number;
  } {
    const overdueTasks = this.getOverdueTasks();
    const now = new Date();
    const byDepartment: Record<string, number> = {};
    const byArticle: Record<string, number> = {};
    let totalDays = 0;

    for (const task of overdueTasks) {
      // 按科室统计
      byDepartment[task.assignee] = (byDepartment[task.assignee] || 0) + 1;
      // 按条文统计
      byArticle[task.articleId] = (byArticle[task.articleId] || 0) + 1;
      // 计算逾期天数
      const diffTime = now.getTime() - new Date(task.deadline).getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      totalDays += diffDays;
    }

    return {
      total: overdueTasks.length,
      byDepartment,
      byArticle,
      avgOverdueDays: overdueTasks.length > 0 ? Math.round(totalDays / overdueTasks.length) : 0
    };
  }

  /**
   * 获取所有任务（扁平列表）
   */
  getAllTasks(): TaskItem[] {
    const articles = this.articleParser.getAllArticles();
    return articles.flatMap(a => a.tasks || []);
  }

  /**
   * 获取所有条文
   */
  getAllArticles(): ReviewArticle[] {
    return this.articleParser.getAllArticles();
  }

  /**
   * 按状态筛选任务
   */
  getTasksByStatus(status: TaskStatus): TaskItem[] {
    return this.getAllTasks().filter(t => t.status === status);
  }

  /**
   * 按科室筛选任务
   */
  getTasksByDepartment(deptId: string): TaskItem[] {
    return this.getAllTasks().filter(t => t.assignee === deptId);
  }

  /**
   * 获取统计数据摘要
   */
  getSummary(): {
    totalTasks: number;
    overallProgress: number;
    overdueCount: number;
    completedCount: number;
    inProgressCount: number;
    pendingCount: number;
    distribution: Record<TaskStatus, number>;
  } {
    const allTasks = this.getAllTasks();
    const distribution = this.getOverallStatusDistribution();

    return {
      totalTasks: allTasks.length,
      overallProgress: this.getOverallProgress(),
      overdueCount: distribution.overdue,
      completedCount: distribution.completed,
      inProgressCount: distribution.in_progress,
      pendingCount: distribution.pending,
      distribution
    };
  }
}

// 导出单例实例
export const progressTracker = ProgressTracker.getInstance();