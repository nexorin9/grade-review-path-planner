/**
 * 逾期提醒服务
 * 检测逾期任务，生成提醒清单，支持导出提醒报表
 */

import { TaskItem, AlertInfo } from '../models/types.js';
import { progressTracker } from './progress-tracker.js';
import { articleParser } from './article-parser.js';
import * as fs from 'fs';
import * as path from 'path';

export class AlertService {
  private static instance: AlertService;

  private constructor() {}

  /**
   * 获取单例实例
   */
  static getInstance(): AlertService {
    if (!AlertService.instance) {
      AlertService.instance = new AlertService();
    }
    return AlertService.instance;
  }

  /**
   * 检测逾期任务
   */
  checkOverdueTasks(): TaskItem[] {
    return progressTracker.getOverdueTasks();
  }

  /**
   * 转换为 AlertInfo 格式
   */
  private toAlertInfo(task: TaskItem): AlertInfo {
    const now = new Date();
    const deadline = new Date(task.deadline);
    const diffTime = now.getTime() - deadline.getTime();
    const overdueDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return {
      taskId: task.id,
      taskTitle: task.title,
      department: task.assignee,
      overdueDays,
      deadline: task.deadline
    };
  }

  /**
   * 生成提醒报告
   */
  generateAlertReport(tasks?: TaskItem[]): AlertInfo[] {
    const overdueTasks = tasks || this.checkOverdueTasks();
    return overdueTasks.map(task => this.toAlertInfo(task));
  }

  /**
   * 格式化提醒消息（科室、任务、逾期天数）
   */
  formatAlertMessage(task: TaskItem): string {
    const alert = this.toAlertInfo(task);
    const template = this.getAlertTemplate();

    return template
      .replace('{department}', alert.department)
      .replace('{taskTitle}', alert.taskTitle)
      .replace('{articleId}', alert.taskId.split('-')[0] || '')
      .replace('{overdueDays}', String(alert.overdueDays))
      .replace('{deadline}', new Date(alert.deadline).toLocaleDateString('zh-CN'));
  }

  /**
   * 获取逾期提醒模板
   */
  private getAlertTemplate(): string {
    const templatePath = path.join(process.cwd(), 'data', 'alert-templates.json');
    try {
      if (fs.existsSync(templatePath)) {
        const content = fs.readFileSync(templatePath, 'utf-8');
        const templates = JSON.parse(content);
        return templates.default || '[{department}] {taskTitle} 已逾期 {overdueDays} 天，截止日期 {deadline}。';
      }
    } catch (e) {
      // ignore
    }
    return '[{department}] {taskTitle} 已逾期 {overdueDays} 天，截止日期 {deadline}。';
  }

  /**
   * 生成多行提醒文本
   */
  generateAlertText(tasks?: TaskItem[]): string {
    const overdueTasks = tasks || this.checkOverdueTasks();
    if (overdueTasks.length === 0) {
      return '暂无逾期任务。';
    }

    const lines = ['===== 逾期任务提醒 =====', ''];
    overdueTasks.forEach((task, index) => {
      lines.push(`${index + 1}. ${this.formatAlertMessage(task)}`);
    });
    lines.push('');
    lines.push(`共 ${overdueTasks.length} 项逾期任务需要处理。`);

    return lines.join('\n');
  }

  /**
   * 获取逾期统计摘要
   */
  getAlertSummary(): {
    total: number;
    byDepartment: Record<string, number>;
    byArticle: Record<string, number>;
    avgOverdueDays: number;
    oldestOverdueDays: number;
    oldestTask?: AlertInfo;
  } {
    const overdueTasks = this.checkOverdueTasks();
    const alertReports = this.generateAlertReport(overdueTasks);

    if (overdueTasks.length === 0) {
      return {
        total: 0,
        byDepartment: {},
        byArticle: {},
        avgOverdueDays: 0,
        oldestOverdueDays: 0
      };
    }

    const byDepartment: Record<string, number> = {};
    const byArticle: Record<string, number> = {};
    let totalDays = 0;
    let oldestDays = 0;
    let oldestTask: AlertInfo | undefined;

    for (const alert of alertReports) {
      byDepartment[alert.department] = (byDepartment[alert.department] || 0) + 1;
      byArticle[alert.taskId.split('-')[0]] = (byArticle[alert.taskId.split('-')[0]] || 0) + 1;
      totalDays += alert.overdueDays;

      if (alert.overdueDays > oldestDays) {
        oldestDays = alert.overdueDays;
        oldestTask = alert;
      }
    }

    return {
      total: overdueTasks.length,
      byDepartment,
      byArticle,
      avgOverdueDays: Math.round(totalDays / overdueTasks.length),
      oldestOverdueDays: oldestDays,
      oldestTask
    };
  }

  /**
   * 导出提醒报表（返回内容，用于API响应）
   */
  exportAlerts(format: 'json' | 'csv' | 'txt'): string {
    const alerts = this.generateAlertReport();
    let content: string;

    switch (format) {
      case 'json':
        content = JSON.stringify(alerts, null, 2);
        break;

      case 'csv':
        content = '任务ID,任务标题,负责科室,逾期天数,截止日期\n';
        content += alerts.map(a =>
          `${a.taskId},"${a.taskTitle}",${a.department},${a.overdueDays},${new Date(a.deadline).toLocaleDateString('zh-CN')}`
        ).join('\n');
        break;

      case 'txt':
      default:
        content = this.generateAlertText();
        break;
    }

    return content;
  }

  /**
   * 导出提醒报表（保存到文件）
   */
  exportAlertsToFile(format: 'json' | 'csv' | 'txt'): string {
    const content = this.exportAlerts(format);
    const dataDir = path.join(process.cwd(), 'data');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    let filename: string;

    switch (format) {
      case 'json':
        filename = `alerts-${timestamp}.json`;
        break;
      case 'csv':
        filename = `alerts-${timestamp}.csv`;
        break;
      default:
        filename = `alerts-${timestamp}.txt`;
    }

    const filepath = path.join(dataDir, filename);
    fs.writeFileSync(filepath, content, 'utf-8');
    return filepath;
  }

  /**
   * 获取需要立即处理的高优先级逾期任务
   */
  getUrgentAlerts(thresholdDays: number = 7): AlertInfo[] {
    const alerts = this.generateAlertReport();
    return alerts.filter(a => a.overdueDays >= thresholdDays);
  }
}

// 导出单例实例
export const alertService = AlertService.getInstance();