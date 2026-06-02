/**
 * 甘特图数据模型转换器
 * 将任务列表转换为甘特图渲染所需的行数据格式
 */

import { TaskItem, ReviewArticle, GanttRow, TaskStatus } from '../models/types.js';

export interface GanttConfig {
  viewMode: 'day' | 'week' | 'month';
  headerFormat: {
    day: string;
    week: string;
    month: string;
  };
  columnWidth: {
    day: number;
    week: number;
    month: number;
  };
  rowHeight: number;
  barHeight: number;
}

export interface TimelineInfo {
  earliestStart: Date;
  latestDeadline: Date;
  totalDays: number;
}

export class GanttTransformer {
  private config: GanttConfig;

  constructor() {
    this.config = {
      viewMode: 'week',
      headerFormat: {
        day: '%Y-%m-%d',
        week: '%Y年第%W周',
        month: '%Y年%m月'
      },
      columnWidth: {
        day: 40,
        week: 120,
        month: 180
      },
      rowHeight: 40,
      barHeight: 24
    };
  }

  /**
   * 将任务列表转换为甘特图行数据
   */
  transformToGanttRows(tasks: TaskItem[], articles: ReviewArticle[]): GanttRow[] {
    const articleMap = new Map<string, ReviewArticle>();
    for (const article of articles) {
      articleMap.set(article.id, article);
    }

    return tasks.map(task => {
      const article = articleMap.get(task.articleId);
      const startDate = this.calculateStartDate(task);
      const endDate = new Date(task.deadline);

      return {
        id: task.id,
        text: task.title,
        start_date: startDate,
        end_date: endDate,
        progress: task.progress,
        department: task.assignee,
        category: article?.category || '未分类',
        status: task.status,
        parent: task.articleId
      };
    });
  }

  /**
   * 计算任务开始日期
   * 规则：根据任务类型和截止日期往前推算默认工期
   */
  private calculateStartDate(task: TaskItem): Date {
    const endDate = new Date(task.deadline);
    const durationDays = this.getDefaultDuration(task.type);
    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - durationDays);
    return startDate;
  }

  /**
   * 获取任务类型的默认工期
   */
  private getDefaultDuration(type: string): number {
    const durations: Record<string, number> = {
      'doc': 7,
      'demo': 10,
      'system': 14
    };
    return durations[type] || 7;
  }

  /**
   * 计算时间轴信息
   */
  buildGanttTimeline(tasks: TaskItem[]): TimelineInfo {
    if (tasks.length === 0) {
      const now = new Date();
      return {
        earliestStart: now,
        latestDeadline: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
        totalDays: 30
      };
    }

    let earliestStart = new Date();
    let latestDeadline = new Date(0);

    for (const task of tasks) {
      const startDate = this.calculateStartDate(task);
      const deadline = new Date(task.deadline);

      if (startDate < earliestStart) {
        earliestStart = startDate;
      }
      if (deadline > latestDeadline) {
        latestDeadline = deadline;
      }
    }

    // 确保 earliestStart 在 latestDeadline 之前
    if (earliestStart > latestDeadline) {
      earliestStart = new Date(latestDeadline.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    const totalDays = Math.ceil(
      (latestDeadline.getTime() - earliestStart.getTime()) / (24 * 60 * 60 * 1000)
    );

    return {
      earliestStart,
      latestDeadline,
      totalDays: Math.max(totalDays, 1)
    };
  }

  /**
   * 按科室分组甘特图行
   */
  groupByDepartment(rows: GanttRow[]): Map<string, GanttRow[]> {
    const grouped = new Map<string, GanttRow[]>();

    for (const row of rows) {
      const dept = row.department || '未分配';
      if (!grouped.has(dept)) {
        grouped.set(dept, []);
      }
      grouped.get(dept)!.push(row);
    }

    // Sort departments by name for consistent ordering
    const sortedMap = new Map<string, GanttRow[]>();
    Array.from(grouped.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .forEach(([key, value]) => sortedMap.set(key, value));

    return sortedMap;
  }

  /**
   * 按条文类别分组甘特图行
   */
  groupByCategory(rows: GanttRow[]): Map<string, GanttRow[]> {
    const grouped = new Map<string, GanttRow[]>();

    for (const row of rows) {
      const cat = row.category || '未分类';
      if (!grouped.has(cat)) {
        grouped.set(cat, []);
      }
      grouped.get(cat)!.push(row);
    }

    // Sort categories by name for consistent ordering
    const sortedMap = new Map<string, GanttRow[]>();
    Array.from(grouped.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .forEach(([key, value]) => sortedMap.set(key, value));

    return sortedMap;
  }

  /**
   * 获取甘特图配置
   */
  getGanttConfig(): GanttConfig {
    return { ...this.config };
  }

  /**
   * 设置视图模式
   */
  setViewMode(mode: 'day' | 'week' | 'month'): void {
    if (['day', 'week', 'month'].includes(mode)) {
      this.config.viewMode = mode;
    }
  }

  /**
   * 获取按状态分组的任务统计
   */
  getStatusSummary(rows: GanttRow[]): Record<TaskStatus, number> {
    const summary: Record<TaskStatus, number> = {
      pending: 0,
      in_progress: 0,
      completed: 0,
      overdue: 0
    };

    for (const row of rows) {
      if (summary[row.status] !== undefined) {
        summary[row.status]++;
      }
    }

    return summary;
  }

  /**
   * 计算整体进度
   */
  calculateOverallProgress(rows: GanttRow[]): number {
    if (rows.length === 0) return 0;

    const totalProgress = rows.reduce((sum, row) => sum + row.progress, 0);
    return Math.round(totalProgress / rows.length);
  }

  /**
   * 将甘特图行数据转换为适合前端渲染的格式
   */
  prepareForFrontend(rows: GanttRow[], timeline: TimelineInfo): {
    rows: GanttRow[];
    timeline: TimelineInfo;
    config: GanttConfig;
    departmentList: string[];
    categoryList: string[];
  } {
    const departments = Array.from(new Set(rows.map(r => r.department || '未分配'))).sort();
    const categories = Array.from(new Set(rows.map(r => r.category || '未分类'))).sort();

    return {
      rows,
      timeline,
      config: this.getGanttConfig(),
      departmentList: departments,
      categoryList: categories
    };
  }
}

// 导出单例实例
export const ganttTransformer = new GanttTransformer();