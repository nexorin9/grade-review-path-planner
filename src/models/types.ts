/**
 * 评审条文数据模型
 * 定义等级评审系统中的核心数据类型
 */

export type TaskType = 'doc' | 'demo' | 'system';
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'overdue';

export interface TaskItem {
  id: string;
  articleId: string;
  title: string;
  type: TaskType;
  assignee: string;
  status: TaskStatus;
  deadline: Date;
  progress: number;
  description?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ReviewArticle {
  id: string;
  code: string;
  title: string;
  category: string;
  tasks: TaskItem[];
  departments: string[];
  deadline: Date;
  description?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface Department {
  id: string;
  name: string;
  contact: string;
  role: 'admin' | 'department_head' | 'readonly';
  description?: string;
}

export interface GanttRow {
  id: string;
  text: string;
  start_date: Date;
  end_date: Date;
  progress: number;
  department?: string;
  category?: string;
  status: TaskStatus;
  parent?: string;
}

export interface User {
  id: string;
  name: string;
  role: 'admin' | 'department_head' | 'readonly';
  departmentId?: string;
}

export interface AlertInfo {
  taskId: string;
  taskTitle: string;
  department: string;
  overdueDays: number;
  deadline: Date;
}

export interface TaskFilter {
  query?: string;
  department?: string;
  status?: TaskStatus;
  category?: string;
  startDate?: Date;
  endDate?: Date;
  minProgress?: number;
  maxProgress?: number;
}