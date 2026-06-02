/**
 * 任务搜索和过滤服务
 * 支持全文搜索、组合过滤、日期范围过滤、进度范围过滤
 */

import { TaskItem, TaskFilter } from '../models/types.js';
import { ProgressTracker, progressTracker } from './progress-tracker.js';

export class SearchService {
  private tracker: ProgressTracker;

  constructor(tracker: ProgressTracker = progressTracker) {
    this.tracker = tracker;
  }

  /**
   * 全文搜索任务
   * 支持按任务名称、条文编号、负责人搜索
   */
  searchTasks(query: string): TaskItem[] {
    if (!query || query.trim() === '') {
      return this.tracker.getAllTasks();
    }

    const lowerQuery = query.toLowerCase().trim();
    const allTasks = this.tracker.getAllTasks();

    return allTasks.filter(task => {
      const titleMatch = task.title?.toLowerCase().includes(lowerQuery);
      const articleIdMatch = task.articleId?.toLowerCase().includes(lowerQuery);
      const assigneeMatch = task.assignee?.toLowerCase().includes(lowerQuery);
      const descriptionMatch = task.description?.toLowerCase().includes(lowerQuery);

      return titleMatch || articleIdMatch || assigneeMatch || descriptionMatch;
    });
  }

  /**
   * 组合过滤任务
   */
  filterTasks(filters: TaskFilter): TaskItem[] {
    let tasks = this.tracker.getAllTasks();

    // 全文搜索
    if (filters.query && filters.query.trim() !== '') {
      const lowerQuery = filters.query.toLowerCase().trim();
      tasks = tasks.filter(task => {
        const titleMatch = task.title?.toLowerCase().includes(lowerQuery);
        const articleIdMatch = task.articleId?.toLowerCase().includes(lowerQuery);
        const assigneeMatch = task.assignee?.toLowerCase().includes(lowerQuery);
        const descriptionMatch = task.description?.toLowerCase().includes(lowerQuery);
        return titleMatch || articleIdMatch || assigneeMatch || descriptionMatch;
      });
    }

    // 科室过滤
    if (filters.department) {
      tasks = tasks.filter(task =>
        task.assignee === filters.department
      );
    }

    // 状态过滤
    if (filters.status) {
      tasks = tasks.filter(task => task.status === filters.status);
    }

    // 类别过滤
    if (filters.category) {
      tasks = tasks.filter(task => {
        // category 在 GanttRow 中存在，但 TaskItem 中没有
        // 这里通过 articleId 关联获取类别信息
        const article = this.getArticleById(task.articleId);
        return article?.category === filters.category;
      });
    }

    // 日期范围过滤
    if (filters.startDate || filters.endDate) {
      tasks = tasks.filter(task => {
        const deadline = new Date(task.deadline);
        if (filters.startDate && deadline < filters.startDate) {
          return false;
        }
        if (filters.endDate && deadline > filters.endDate) {
          return false;
        }
        return true;
      });
    }

    // 进度范围过滤
    if (typeof filters.minProgress === 'number') {
      tasks = tasks.filter(task => task.progress >= filters.minProgress!);
    }
    if (typeof filters.maxProgress === 'number') {
      tasks = tasks.filter(task => task.progress <= filters.maxProgress!);
    }

    return tasks;
  }

  /**
   * 按日期范围过滤
   */
  filterByDateRange(start: Date, end: Date): TaskItem[] {
    return this.filterTasks({
      startDate: start,
      endDate: end
    });
  }

  /**
   * 按进度范围过滤
   */
  filterByProgressRange(min: number, max: number): TaskItem[] {
    return this.filterTasks({
      minProgress: min,
      maxProgress: max
    });
  }

  /**
   * 搜索结果高亮标记
   * 返回包含高亮标记的任务列表
   */
  searchWithHighlight(query: string): Array<{
    task: TaskItem;
    highlights: string[];
  }> {
    if (!query || query.trim() === '') {
      return this.tracker.getAllTasks().map(task => ({
        task,
        highlights: []
      }));
    }

    const lowerQuery = query.toLowerCase().trim();
    const allTasks = this.tracker.getAllTasks();
    const results: Array<{ task: TaskItem; highlights: string[] }> = [];

    for (const task of allTasks) {
      const highlights: string[] = [];

      if (task.title?.toLowerCase().includes(lowerQuery)) {
        highlights.push(`title:${task.title}`);
      }
      if (task.articleId?.toLowerCase().includes(lowerQuery)) {
        highlights.push(`articleId:${task.articleId}`);
      }
      if (task.assignee?.toLowerCase().includes(lowerQuery)) {
        highlights.push(`assignee:${task.assignee}`);
      }
      if (task.description?.toLowerCase().includes(lowerQuery)) {
        highlights.push(`description:${task.description}`);
      }

      if (highlights.length > 0) {
        results.push({ task, highlights });
      }
    }

    return results;
  }

  /**
   * 获取所有科室列表（用于下拉框）
   */
  getAllDepartments(): string[] {
    const tasks = this.tracker.getAllTasks();
    const departments = new Set<string>();

    for (const task of tasks) {
      if (task.assignee) {
        departments.add(task.assignee);
      }
    }

    return Array.from(departments).sort();
  }

  /**
   * 获取所有类别列表（用于下拉框）
   */
  getAllCategories(): string[] {
    const tasks = this.tracker.getAllTasks();
    const categories = new Set<string>();
    const articles = this.tracker.getAllArticles();

    for (const task of tasks) {
      const article = articles.find((a: any) => a.id === task.articleId);
      if (article?.category) {
        categories.add(article.category);
      }
    }

    return Array.from(categories).sort();
  }

  /**
   * 根据 ID 获取条文信息
   */
  private getArticleById(articleId: string): any {
    // 通过 tracker 获取 article 信息
    // 这里需要根据实际的数据结构来获取
    const articles = (this.tracker as any).parser?.getAllArticles?.() || [];
    return articles.find((a: any) => a.id === articleId);
  }
}

export const searchService = new SearchService();