/**
 * 报表导出服务
 * 支持导出进度报表（JSON/CSV/Markdown格式），支持生成简洁摘要供科长阅读
 */

import { progressTracker } from './progress-tracker.js';
import { alertService } from './alert-service.js';
import { articleParser } from './article-parser.js';
import { Department } from '../models/types.js';
import { departmentConfig } from './department-config.js';
import { TaskItem, ReviewArticle } from '../models/types.js';

export interface OverallReport {
  generatedAt: string;
  overallProgress: number;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  distribution: {
    pending: number;
    in_progress: number;
    completed: number;
    overdue: number;
  };
  byArticle: ArticleProgress[];
  byDepartment: DepartmentProgress[];
  overdueSummary: {
    total: number;
    avgOverdueDays: number;
    oldestOverdueDays: number;
  };
}

export interface ArticleProgress {
  id: string;
  code: string;
  title: string;
  category: string;
  progress: number;
  totalTasks: number;
  completedTasks: number;
  tasks: TaskItem[];
}

export interface DepartmentProgress {
  id: string;
  name: string;
  progress: number;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  distribution: {
    pending: number;
    in_progress: number;
    completed: number;
    overdue: number;
  };
}

export interface DepartmentReport {
  department: Department;
  progress: number;
  totalTasks: number;
  completedTasks: number;
  distribution: Record<string, number>;
  articles: ArticleProgress[];
  overdueTasks: TaskItem[];
  generatedAt: string;
}

export interface ArticleReport {
  article: ReviewArticle;
  progress: number;
  tasks: TaskItem[];
  distribution: Record<string, number>;
  generatedAt: string;
}

export class ReportGenerator {
  private static instance: ReportGenerator;

  private constructor() {}

  /**
   * 获取单例实例
   */
  static getInstance(): ReportGenerator {
    if (!ReportGenerator.instance) {
      ReportGenerator.instance = new ReportGenerator();
    }
    return ReportGenerator.instance;
  }

  /**
   * 生成全院进度报表
   */
  generateOverallReport(): OverallReport {
    const articles = articleParser.getAllArticles();
    const summary = progressTracker.getSummary();
    const overdueStats = progressTracker.getOverdueStats();
    const distribution = progressTracker.getOverallStatusDistribution();

    // 按条文统计
    const byArticle: ArticleProgress[] = articles.map(article => {
      const articleProgress = progressTracker.getArticleProgress(article.id);
      const articleDist = progressTracker.getArticleStatusDistribution(article.id);
      return {
        id: article.id,
        code: article.code,
        title: article.title,
        category: article.category,
        progress: articleProgress,
        totalTasks: article.tasks?.length || 0,
        completedTasks: articleDist.completed,
        tasks: article.tasks || []
      };
    });

    // 计算 oldestOverdueDays
    const overdueTasks = progressTracker.getOverdueTasks();
    let oldestOverdueDays = 0;
    const now = new Date();
    for (const task of overdueTasks) {
      const diffDays = Math.ceil((now.getTime() - new Date(task.deadline).getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays > oldestOverdueDays) {
        oldestOverdueDays = diffDays;
      }
    }

    // 按科室统计
    const departments = departmentConfig.getAllDepartments();
    const byDepartment: DepartmentProgress[] = departments.map(dept => {
      const deptProgress = progressTracker.getDepartmentProgress(dept.id);
      const deptDist = progressTracker.getDepartmentStatusDistribution(dept.id);
      return {
        id: dept.id,
        name: dept.name,
        progress: deptProgress,
        totalTasks: deptDist.pending + deptDist.in_progress + deptDist.completed + deptDist.overdue,
        completedTasks: deptDist.completed,
        inProgressTasks: deptDist.in_progress,
        pendingTasks: deptDist.pending,
        overdueTasks: deptDist.overdue,
        distribution: deptDist
      };
    });

    return {
      generatedAt: new Date().toISOString(),
      overallProgress: summary.overallProgress,
      totalTasks: summary.totalTasks,
      completedTasks: summary.completedCount,
      inProgressTasks: summary.inProgressCount,
      pendingTasks: summary.pendingCount,
      overdueTasks: summary.overdueCount,
      distribution: summary.distribution,
      byArticle,
      byDepartment,
      overdueSummary: {
        total: overdueStats.total,
        avgOverdueDays: overdueStats.avgOverdueDays,
        oldestOverdueDays
      }
    };
  }

  /**
   * 生成科室报表
   */
  generateDepartmentReport(deptId: string): DepartmentReport | null {
    const dept = departmentConfig.getDepartmentById(deptId);
    if (!dept) {
      return null;
    }

    const deptProgress = progressTracker.getDepartmentProgress(deptId);
    const deptTasks = progressTracker.getTasksByDepartment(deptId);
    const deptDist = progressTracker.getDepartmentStatusDistribution(deptId);

    // 按条文分组
    const articleMap = new Map<string, TaskItem[]>();
    for (const task of deptTasks) {
      const tasks = articleMap.get(task.articleId) || [];
      tasks.push(task);
      articleMap.set(task.articleId, tasks);
    }

    const articles: ArticleProgress[] = [];
    for (const [articleId, tasks] of articleMap) {
      const article = articleParser.getArticleById(articleId);
      if (article) {
        const completedTasks = tasks.filter(t => t.status === 'completed').length;
        articles.push({
          id: article.id,
          code: article.code,
          title: article.title,
          category: article.category,
          progress: tasks.reduce((sum, t) => sum + t.progress, 0) / tasks.length,
          totalTasks: tasks.length,
          completedTasks,
          tasks
        });
      }
    }

    // 获取逾期任务
    const overdueTasks = progressTracker.getOverdueTasks().filter(t => t.assignee === deptId);

    return {
      department: dept,
      progress: deptProgress,
      totalTasks: deptTasks.length,
      completedTasks: deptDist.completed,
      distribution: deptDist,
      articles,
      overdueTasks,
      generatedAt: new Date().toISOString()
    };
  }

  /**
   * 生成条文报表
   */
  generateArticleReport(articleId: string): ArticleReport | null {
    const article = articleParser.getArticleById(articleId);
    if (!article) {
      return null;
    }

    const articleProgress = progressTracker.getArticleProgress(articleId);
    const articleDist = progressTracker.getArticleStatusDistribution(articleId);

    return {
      article,
      progress: articleProgress,
      tasks: article.tasks || [],
      distribution: articleDist,
      generatedAt: new Date().toISOString()
    };
  }

  /**
   * 导出为 JSON
   */
  exportToJSON(report: OverallReport | DepartmentReport | ArticleReport): string {
    return JSON.stringify(report, null, 2);
  }

  /**
   * 导出为 CSV
   */
  exportToCSV(report: OverallReport | DepartmentReport | ArticleReport): string {
    if ('byArticle' in report) {
      // Overall report
      return this.exportOverallCSV(report as OverallReport);
    } else if ('department' in report) {
      // Department report
      return this.exportDepartmentCSV(report as DepartmentReport);
    } else {
      // Article report
      return this.exportArticleCSV(report as ArticleReport);
    }
  }

  private exportOverallCSV(report: OverallReport): string {
    const lines: string[] = [];
    lines.push('===== 全院进度报表 =====');
    lines.push('');
    lines.push(`生成时间,${report.generatedAt}`);
    lines.push(`整体完成度,${report.overallProgress}%`);
    lines.push(`总任务数,${report.totalTasks}`);
    lines.push(`已完成,${report.completedTasks}`);
    lines.push(`进行中,${report.inProgressTasks}`);
    lines.push(`待处理,${report.pendingTasks}`);
    lines.push(`已逾期,${report.overdueTasks}`);
    lines.push('');
    lines.push('--- 条文进度 ---');
    lines.push('条文编号,标题,类别,完成度,总任务数,已完成任务数');
    for (const a of report.byArticle) {
      lines.push(`${a.code},"${a.title}",${a.category},${a.progress}%,${a.totalTasks},${a.completedTasks}`);
    }
    lines.push('');
    lines.push('--- 科室进度 ---');
    lines.push('科室,完成度,总任务数,已完成,进行中,待处理,已逾期');
    for (const d of report.byDepartment) {
      lines.push(`${d.name},${d.progress}%,${d.totalTasks},${d.completedTasks},${d.inProgressTasks},${d.pendingTasks},${d.overdueTasks}`);
    }
    return lines.join('\n');
  }

  private exportDepartmentCSV(report: DepartmentReport): string {
    const lines: string[] = [];
    lines.push('===== 科室进度报表 =====');
    lines.push('');
    lines.push(`科室,${report.department.name}`);
    lines.push(`生成时间,${report.generatedAt}`);
    lines.push(`完成度,${report.progress}%`);
    lines.push(`总任务数,${report.totalTasks}`);
    lines.push(`已完成,${report.completedTasks}`);
    lines.push('');
    lines.push('--- 条文任务 ---');
    lines.push('条文编号,任务标题,类型,状态,进度,截止日期');
    for (const a of report.articles) {
      for (const t of a.tasks) {
        lines.push(`${a.code},"${t.title}",${t.type},${t.status},${t.progress}%,${new Date(t.deadline).toLocaleDateString('zh-CN')}`);
      }
    }
    if (report.overdueTasks.length > 0) {
      lines.push('');
      lines.push('--- 逾期任务 ---');
      for (const t of report.overdueTasks) {
        const diffDays = Math.ceil((new Date().getTime() - new Date(t.deadline).getTime()) / (1000 * 60 * 60 * 24));
        lines.push(`${t.title},已逾期${diffDays}天,截止日期${new Date(t.deadline).toLocaleDateString('zh-CN')}`);
      }
    }
    return lines.join('\n');
  }

  private exportArticleCSV(report: ArticleReport): string {
    const lines: string[] = [];
    lines.push('===== 条文进度报表 =====');
    lines.push('');
    lines.push(`条文编号,${report.article.code}`);
    lines.push(`标题,${report.article.title}`);
    lines.push(`类别,${report.article.category}`);
    lines.push(`生成时间,${report.generatedAt}`);
    lines.push(`完成度,${report.progress}%`);
    lines.push('');
    lines.push('--- 任务明细 ---');
    lines.push('任务标题,类型,负责人,状态,进度,截止日期');
    for (const t of report.tasks) {
      lines.push(`"${t.title}",${t.type},${t.assignee},${t.status},${t.progress}%,${new Date(t.deadline).toLocaleDateString('zh-CN')}`);
    }
    return lines.join('\n');
  }

  /**
   * 导出为 Markdown（适合给科长阅读）
   */
  exportToMarkdown(report: OverallReport | DepartmentReport | ArticleReport): string {
    if ('byArticle' in report) {
      return this.exportOverallMarkdown(report as OverallReport);
    } else if ('department' in report) {
      return this.exportDepartmentMarkdown(report as DepartmentReport);
    } else {
      return this.exportArticleMarkdown(report as ArticleReport);
    }
  }

  private exportOverallMarkdown(report: OverallReport): string {
    const lines: string[] = [];
    lines.push('# 全院等级评审进度报表');
    lines.push('');
    lines.push(`> 生成时间：${new Date(report.generatedAt).toLocaleString('zh-CN')}`);
    lines.push('');

    // 总体概览
    lines.push('## 总体概览');
    lines.push('');
    lines.push(`| 指标 | 数值 |`);
    lines.push(`|------|------|`);
    lines.push(`| 整体完成度 | **${report.overallProgress}%** |`);
    lines.push(`| 总任务数 | ${report.totalTasks} |`);
    lines.push(`| 已完成 | ${report.completedTasks} |`);
    lines.push(`| 进行中 | ${report.inProgressTasks} |`);
    lines.push(`| 待处理 | ${report.pendingTasks} |`);
    lines.push(`| 已逾期 | ${report.overdueTasks} |`);
    lines.push('');

    // 逾期概览
    if (report.overdueSummary.total > 0) {
      lines.push('## 逾期概览');
      lines.push('');
      lines.push(`- 逾期任务总数：${report.overdueSummary.total}`);
      lines.push(`- 平均逾期天数：${report.overdueSummary.avgOverdueDays} 天`);
      lines.push(`- 最长逾期：${report.overdueSummary.oldestOverdueDays} 天`);
      lines.push('');
    }

    // 条文进度
    lines.push('## 条文进度');
    lines.push('');
    lines.push(`| 条文编号 | 标题 | 类别 | 完成度 | 任务数 |`);
    lines.push(`|----------|------|------|--------|--------|`);
    for (const a of report.byArticle) {
      lines.push(`| ${a.code} | ${a.title} | ${a.category} | ${a.progress}% | ${a.completedTasks}/${a.totalTasks} |`);
    }
    lines.push('');

    // 科室进度
    lines.push('## 科室进度');
    lines.push('');
    lines.push(`| 科室 | 完成度 | 总任务 | 已完成 | 进行中 | 待处理 | 逾期 |`);
    lines.push(`|------|--------|--------|--------|--------|--------|------|`);
    for (const d of report.byDepartment) {
      lines.push(`| ${d.name} | ${d.progress}% | ${d.totalTasks} | ${d.completedTasks} | ${d.inProgressTasks} | ${d.pendingTasks} | ${d.overdueTasks} |`);
    }
    lines.push('');
    lines.push('---');
    lines.push('*本报表由等级评审路径图可视化系统自动生成*');

    return lines.join('\n');
  }

  private exportDepartmentMarkdown(report: DepartmentReport): string {
    const lines: string[] = [];
    lines.push(`# 科室进度报表：${report.department.name}`);
    lines.push('');
    lines.push(`> 生成时间：${new Date(report.generatedAt).toLocaleString('zh-CN')}`);
    lines.push('');

    // 科室概览
    lines.push('## 科室概览');
    lines.push('');
    lines.push(`| 指标 | 数值 |`);
    lines.push(`|------|------|`);
    lines.push(`| 科室名称 | ${report.department.name} |`);
    lines.push(`| 完成度 | **${report.progress}%** |`);
    lines.push(`| 总任务数 | ${report.totalTasks} |`);
    lines.push(`| 已完成 | ${report.completedTasks} |`);
    lines.push('');

    // 逾期提醒
    if (report.overdueTasks.length > 0) {
      lines.push('## ⚠️ 逾期任务提醒');
      lines.push('');
      for (const t of report.overdueTasks) {
        const diffDays = Math.ceil((new Date().getTime() - new Date(t.deadline).getTime()) / (1000 * 60 * 60 * 24));
        lines.push(`- **${t.title}**：已逾期 ${diffDays} 天（截止 ${new Date(t.deadline).toLocaleDateString('zh-CN')}）`);
      }
      lines.push('');
    }

    // 条文任务详情
    lines.push('## 条文任务详情');
    lines.push('');
    for (const a of report.articles) {
      lines.push(`### ${a.code} ${a.title}`);
      lines.push('');
      lines.push(`进度：${a.progress}%（${a.completedTasks}/${a.totalTasks} 已完成）`);
      lines.push('');
      lines.push(`| 任务 | 类型 | 截止日期 | 状态 | 进度 |`);
      lines.push(`|------|------|----------|------|------|`);
      for (const t of a.tasks) {
        const statusIcon = t.status === 'completed' ? '✅' : t.status === 'in_progress' ? '🔄' : t.status === 'overdue' ? '⚠️' : '⏳';
        lines.push(`| ${t.title} | ${t.type} | ${new Date(t.deadline).toLocaleDateString('zh-CN')} | ${statusIcon} ${t.status} | ${t.progress}% |`);
      }
      lines.push('');
    }

    lines.push('---');
    lines.push('*本报表由等级评审路径图可视化系统自动生成*');

    return lines.join('\n');
  }

  private exportArticleMarkdown(report: ArticleReport): string {
    const lines: string[] = [];
    lines.push(`# 条文进度报表：${report.article.code}`);
    lines.push('');
    lines.push(`> 生成时间：${new Date(report.generatedAt).toLocaleString('zh-CN')}`);
    lines.push('');

    // 条文概览
    lines.push('## 条文信息');
    lines.push('');
    lines.push(`| 项目 | 内容 |`);
    lines.push(`|------|------|`);
    lines.push(`| 条文编号 | ${report.article.code} |`);
    lines.push(`| 标题 | ${report.article.title} |`);
    lines.push(`| 类别 | ${report.article.category} |`);
    lines.push(`| 负责科室 | ${report.article.departments.join('、')} |`);
    lines.push(`| 截止日期 | ${new Date(report.article.deadline).toLocaleDateString('zh-CN')} |`);
    lines.push(`| **完成度** | **${report.progress}%** |`);
    lines.push('');

    // 任务详情
    lines.push('## 任务详情');
    lines.push('');
    lines.push(`| 任务 | 类型 | 负责人 | 截止日期 | 状态 | 进度 |`);
    lines.push(`|------|------|--------|----------|------|------|`);
    for (const t of report.tasks) {
      const statusIcon = t.status === 'completed' ? '✅' : t.status === 'in_progress' ? '🔄' : t.status === 'overdue' ? '⚠️' : '⏳';
      lines.push(`| ${t.title} | ${t.type} | ${t.assignee} | ${new Date(t.deadline).toLocaleDateString('zh-CN')} | ${statusIcon} | ${t.progress}% |`);
    }
    lines.push('');

    lines.push('---');
    lines.push('*本报表由等级评审路径图可视化系统自动生成*');

    return lines.join('\n');
  }

  /**
   * 生成院长/科长可读的简洁摘要
   */
  generateSummaryForLeader(): string {
    const report = this.generateOverallReport();
    const alertSummary = alertService.getAlertSummary();

    const lines: string[] = [];
    lines.push('═══════════════════════════════════════');
    lines.push('       等级评审工作进度简报');
    lines.push('═══════════════════════════════════════');
    lines.push('');
    lines.push(`📅 统计时间：${new Date(report.generatedAt).toLocaleString('zh-CN')}`);
    lines.push('');
    lines.push('【总体进度】');
    lines.push(`  整体完成度：${report.overallProgress}%`);
    lines.push(`  总任务数：${report.totalTasks} 项`);
    lines.push(`  已完成：${report.completedTasks} 项`);
    lines.push(`  进行中：${report.inProgressTasks} 项`);
    lines.push(`  待处理：${report.pendingTasks} 项`);
    lines.push('');

    if (report.overdueTasks > 0) {
      lines.push('⚠️ 【逾期提醒】');
      lines.push(`  逾期任务：${report.overdueTasks} 项`);
      lines.push(`  平均逾期：${report.overdueSummary.avgOverdueDays} 天`);
      lines.push('');
    }

    lines.push('【科室进度TOP5】');
    const topDepts = [...report.byDepartment]
      .sort((a, b) => b.progress - a.progress)
      .slice(0, 5);
    for (const d of topDepts) {
      const bar = this.progressBar(d.progress);
      lines.push(`  ${d.name}：${bar} ${d.progress}%`);
    }
    lines.push('');

    lines.push('【待办提醒】');
    const pendingByArticle = report.byArticle
      .filter(a => a.progress < 100)
      .sort((a, b) => a.progress - b.progress)
      .slice(0, 3);
    for (const a of pendingByArticle) {
      lines.push(`  📋 ${a.code} ${a.title}（${a.progress}%）`);
    }
    lines.push('');
    lines.push('═══════════════════════════════════════');
    lines.push('* 本简报由系统自动生成 *');
    lines.push('* 如有疑问请联系信息科 *');

    return lines.join('\n');
  }

  /**
   * 生成进度条（文本模式）
   */
  private progressBar(percent: number, width: number = 10): string {
    const filled = Math.round(percent / 100 * width);
    const empty = width - filled;
    return '[' + '█'.repeat(filled) + '░'.repeat(empty) + ']';
  }

  /**
   * 获取最新逾期提醒
   */
  getLatestAlerts(count: number = 5): string {
    const alerts = alertService.generateAlertReport();
    return alerts.slice(0, count).map(a => {
      return `[${a.department}] ${a.taskTitle} 已逾期 ${a.overdueDays} 天`;
    }).join('\n');
  }
}

// 导出单例实例
export const reportGenerator = ReportGenerator.getInstance();