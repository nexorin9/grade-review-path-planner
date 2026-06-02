/**
 * 任务拆解引擎
 * 根据条文类别（管理类/临床类/信息系统类）自动拆解子任务
 */

import { ReviewArticle, TaskItem, TaskType } from '../models/types.js';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface SubTaskTemplate {
  type: string;
  label: string;
  duration: number;
  description: string;
}

interface RuleTemplate {
  label: string;
  description: string;
  defaultDuration: number;
  subTasks: SubTaskTemplate[];
}

interface RulesConfig {
  rules: {
    doc: RuleTemplate;
    demo: RuleTemplate;
    system: RuleTemplate;
  };
  categoryDefaults: {
    [category: string]: {
      priority: string;
      escalation: string;
    };
  };
}

export class TaskSplitter {
  private rules: RulesConfig | null = null;
  private rulesPath: string;

  constructor(rulesPath?: string) {
    this.rulesPath = rulesPath || path.resolve(__dirname, 'rules.json');
    this.loadRules();
  }

  /**
   * 加载拆解规则
   */
  private loadRules(): void {
    try {
      if (fs.existsSync(this.rulesPath)) {
        const rawData = fs.readFileSync(this.rulesPath, 'utf-8');
        this.rules = JSON.parse(rawData) as RulesConfig;
      } else {
        this.rules = this.getDefaultRules();
      }
    } catch (error) {
      console.error('Error loading rules:', error);
      this.rules = this.getDefaultRules();
    }
  }

  /**
   * 获取默认规则
   */
  private getDefaultRules(): RulesConfig {
    return {
      rules: {
        doc: {
          label: '文案准备',
          description: '文档类任务：整理、起草、汇编文档材料',
          defaultDuration: 7,
          subTasks: [
            { type: 'research', label: '资料收集', duration: 2, description: '收集整理相关资料和政策文件' },
            { type: 'draft', label: '初稿撰写', duration: 3, description: '起草文档初稿' },
            { type: 'review', label: '审核修订', duration: 2, description: '送交负责人审核并根据意见修订' }
          ]
        },
        demo: {
          label: '现场演示协调',
          description: '演示类任务：协调现场演示、人员培训、应急演练',
          defaultDuration: 10,
          subTasks: [
            { type: 'schedule', label: '时间协调', duration: 2, description: '协调参与人员时间安排' },
            { type: 'prepare', label: '演示准备', duration: 3, description: '准备演示所需材料和环境' },
            { type: 'execute', label: '现场执行', duration: 3, description: '组织现场演示或培训' },
            { type: 'record', label: '记录归档', duration: 2, description: '记录演示过程并存档' }
          ]
        },
        system: {
          label: '信息系统演示',
          description: '系统类任务：HIS/EMR 等医疗信息系统功能演示',
          defaultDuration: 14,
          subTasks: [
            { type: 'inventory', label: '功能清单整理', duration: 3, description: '整理系统功能清单，对照评审标准' },
            { type: 'prepare', label: '演示环境准备', duration: 4, description: '准备演示账号、数据和场景' },
            { type: 'demo', label: '演示执行', duration: 4, description: '执行系统功能演示' },
            { type: 'document', label: '文档整理', duration: 3, description: '整理演示截图和说明文档' }
          ]
        }
      },
      categoryDefaults: {
        '管理类': { priority: 'high', escalation: '医务科' },
        '临床类': { priority: 'high', escalation: '医务科' },
        '信息系统类': { priority: 'medium', escalation: '信息科' }
      }
    };
  }

  /**
   * 获取规则模板
   */
  getRuleForType(type: TaskType): RuleTemplate | undefined {
    return this.rules?.rules[type];
  }

  /**
   * 自动拆解子任务
   * 根据任务类型生成对应的子任务列表
   */
  splitTask(article: ReviewArticle, task: TaskItem): TaskItem[] {
    const rule = this.getRuleForType(task.type);
    if (!rule) {
      console.warn(`No rule found for task type: ${task.type}`);
      return [task];
    }

    const subTasks: TaskItem[] = [];
    const baseDeadline = new Date(task.deadline);

    for (let i = 0; i < rule.subTasks.length; i++) {
      const subTaskTemplate = rule.subTasks[i];
      // 计算子任务截止日期：从主任务截止日期往前推
      const subTaskDeadline = new Date(baseDeadline);
      subTaskDeadline.setDate(subTaskDeadline.getDate() - (rule.subTasks.length - i - 1) * subTaskTemplate.duration);

      const subTask: TaskItem = {
        id: `${task.id}-${subTaskTemplate.type}`,
        articleId: task.articleId,
        title: `[${subTaskTemplate.label}] ${task.title}`,
        type: task.type,
        assignee: task.assignee,
        status: 'pending',
        deadline: subTaskDeadline,
        progress: 0,
        description: subTaskTemplate.description,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      subTasks.push(subTask);
    }

    return subTasks;
  }

  /**
   * 批量拆解任务
   * 拆解条文下所有任务
   */
  batchSplit(articles: ReviewArticle[]): Map<string, TaskItem[]> {
    const result = new Map<string, TaskItem[]>();

    for (const article of articles) {
      const allSubTasks: TaskItem[] = [];

      for (const task of article.tasks) {
        const subTasks = this.splitTask(article, task);
        allSubTasks.push(...subTasks);
      }

      result.set(article.id, allSubTasks);
    }

    return result;
  }

  /**
   * 批量生成默认任务
   * 根据条文类别和类型生成默认任务
   */
  getDefaultTasks(article: ReviewArticle, types: TaskType[]): TaskItem[] {
    const tasks: TaskItem[] = [];
    const categoryInfo = this.rules?.categoryDefaults[article.category];

    for (const type of types) {
      const rule = this.getRuleForType(type);
      if (!rule) continue;

      const task: TaskItem = {
        id: `${article.id}-${type}-${Date.now()}`,
        articleId: article.id,
        title: `${rule.label} - ${article.title}`,
        type: type,
        assignee: categoryInfo?.escalation || '待定',
        status: 'pending',
        deadline: article.deadline,
        progress: 0,
        description: rule.description,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      tasks.push(task);
    }

    return tasks;
  }

  /**
   * 根据类型获取所有子任务
   */
  getSubTasksForType(type: TaskType): SubTaskTemplate[] {
    const rule = this.getRuleForType(type);
    return rule?.subTasks || [];
  }

  /**
   * 验证规则配置
   */
  validateRules(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!this.rules) {
      errors.push('Rules not loaded');
      return { valid: false, errors };
    }

    const validTypes: TaskType[] = ['doc', 'demo', 'system'];
    for (const type of validTypes) {
      const rule = this.rules.rules[type];
      if (!rule) {
        errors.push(`Missing rule for type: ${type}`);
      } else {
        if (!rule.label) errors.push(`Rule ${type} missing label`);
        if (!rule.defaultDuration) errors.push(`Rule ${type} missing defaultDuration`);
        if (!rule.subTasks || rule.subTasks.length === 0) {
          errors.push(`Rule ${type} missing subTasks`);
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }
}

// 导出单例实例
export const taskSplitter = new TaskSplitter();