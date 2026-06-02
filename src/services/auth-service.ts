/**
 * 权限控制服务
 * 基础权限控制：科长可编辑全部任务，科室负责人只可编辑本科室任务，普通用户只读
 */

import { User, TaskItem } from '../models/types.js';
import { progressTracker } from './progress-tracker.js';
import { Request } from 'express';

// 扩展 Express Request 类型
declare global {
  namespace Express {
    interface Request {
      user: User;
    }
  }
}

export type Role = 'admin' | 'department_head' | 'readonly';

/**
 * 权限服务
 */
export class AuthService {
  private static instance: AuthService;

  private constructor() {}

  /**
   * 获取单例实例
   */
  static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  /**
   * 检查用户是否有权限访问指定任务
   * - admin（信息科）：可查看和编辑所有任务
   * - department_head（科室负责人）：可查看和编辑本科室任务
   * - readonly（普通查看）：只可查看所有任务，不可编辑
   */
  checkPermission(user: User, task: TaskItem): { allowed: boolean; reason?: string } {
    if (!user || !task) {
      return { allowed: false, reason: 'Invalid user or task' };
    }

    switch (user.role) {
      case 'admin':
        // 信息科可查看和编辑所有任务
        return { allowed: true };

      case 'department_head':
        // 科室负责人只能操作本科室任务
        if (user.departmentId && task.assignee === user.departmentId) {
          return { allowed: true };
        }
        // 如果用户没有指定科室，则允许（兼容旧数据）
        if (!user.departmentId) {
          return { allowed: true };
        }
        return { allowed: false, reason: '只能操作本科室任务' };

      case 'readonly':
        // 只读用户只能查看，不可编辑（编辑权限在 canEditTask 中判断）
        return { allowed: true };

      default:
        return { allowed: false, reason: 'Unknown role' };
    }
  }

  /**
   * 检查用户是否可以编辑指定任务
   */
  canEditTask(user: User, taskId: string): { allowed: boolean; reason?: string } {
    if (!user) {
      return { allowed: false, reason: 'Invalid user' };
    }

    // 只读用户不能编辑任何任务
    if (user.role === 'readonly') {
      return { allowed: false, reason: '只读用户无权编辑任务' };
    }

    // 获取任务信息
    const task = progressTracker.getTaskById(taskId);
    if (!task) {
      return { allowed: false, reason: 'Task not found' };
    }

    // admin 可编辑所有任务
    if (user.role === 'admin') {
      return { allowed: true };
    }

    // department_head 只能编辑本科室任务
    if (user.role === 'department_head') {
      if (user.departmentId && task.assignee === user.departmentId) {
        return { allowed: true };
      }
      if (!user.departmentId) {
        return { allowed: true };
      }
      return { allowed: false, reason: '只能编辑本科室任务' };
    }

    return { allowed: false, reason: 'Unknown role' };
  }

  /**
   * 检查用户是否可以查看指定任务
   */
  canViewTask(user: User, taskId: string): { allowed: boolean; reason?: string } {
    if (!user) {
      return { allowed: false, reason: 'Invalid user' };
    }

    // 所有角色都可以查看任务
    return { allowed: true };
  }

  /**
   * 获取用户可查看的任务列表（过滤后的任务）
   */
  getVisibleTasks(user: User): TaskItem[] {
    const allTasks = progressTracker.getAllTasks();

    if (!user) {
      return [];
    }

    // admin 可查看所有任务
    if (user.role === 'admin') {
      return allTasks;
    }

    // department_head 只返回本科室任务
    if (user.role === 'department_head') {
      if (user.departmentId) {
        return allTasks.filter(t => t.assignee === user.departmentId);
      }
      return allTasks;
    }

    // readonly 可查看所有任务
    if (user.role === 'readonly') {
      return allTasks;
    }

    return [];
  }

  /**
   * 获取用户可编辑的任务列表（过滤后的任务）
   */
  getEditableTasks(user: User): TaskItem[] {
    const allTasks = progressTracker.getAllTasks();

    if (!user) {
      return [];
    }

    // 只读用户无可编辑任务
    if (user.role === 'readonly') {
      return [];
    }

    // admin 可编辑所有任务
    if (user.role === 'admin') {
      return allTasks;
    }

    // department_head 只可编辑本科室任务
    if (user.role === 'department_head') {
      if (user.departmentId) {
        return allTasks.filter(t => t.assignee === user.departmentId);
      }
      return allTasks;
    }

    return [];
  }

  /**
   * 创建模拟用户（用于测试或演示）
   */
  createMockUser(role: Role, departmentId?: string): User {
    return {
      id: `mock-${role}-${Date.now()}`,
      name: this.getRoleName(role),
      role,
      departmentId
    };
  }

  /**
   * 获取角色显示名称
   */
  getRoleName(role: Role): string {
    const roleNames: Record<Role, string> = {
      admin: '信息科管理员',
      department_head: '科室负责人',
      readonly: '普通查看'
    };
    return roleNames[role] || role;
  }

  /**
   * 获取角色徽章颜色
   */
  getRoleBadgeColor(role: Role): string {
    const colors: Record<Role, string> = {
      admin: '#1a73e8',
      department_head: '#f9ab00',
      readonly: '#5f6368'
    };
    return colors[role] || '#5f6368';
  }
}

// 导出单例实例
export const authService = AuthService.getInstance();

/**
 * Express 中间件：从请求头获取当前用户
 * 请求头格式：X-User-Id, X-User-Name, X-User-Role, X-User-Department
 */
export function authMiddleware(req: Request, res: any, next: any) {
  // headers 可能返回 string | string[] | undefined，需要统一处理
  const getHeader = (name: string): string | undefined => {
    const value = req.headers[name];
    if (Array.isArray(value)) {
      return value[0];
    }
    return value;
  };

  const userId = getHeader('x-user-id');
  const userName = getHeader('x-user-name');
  const userRole = getHeader('x-user-role') as Role | undefined;
  const userDepartment = getHeader('x-user-department');

  if (userId && userRole) {
    req.user = {
      id: userId,
      name: userName || 'Unknown',
      role: userRole,
      departmentId: userDepartment
    };
  } else {
    // 默认只读用户
    req.user = {
      id: 'anonymous',
      name: '匿名用户',
      role: 'readonly' as Role
    };
  }

  next();
}

/**
 * 权限检查中间件：确保用户有编辑权限
 */
export function requireEditPermission(req: Request, res: any, next: any) {
  const user = req.user;
  const taskId = req.params.id || req.body.taskId;

  if (!taskId) {
    return res.status(400).json({
      success: false,
      error: 'Task ID is required'
    });
  }

  const permission = authService.canEditTask(user, taskId);

  if (!permission.allowed) {
    return res.status(403).json({
      success: false,
      error: 'Permission denied',
      reason: permission.reason
    });
  }

  next();
}

/**
 * 权限检查中间件：确保用户有查看权限
 */
export function requireViewPermission(req: Request, res: any, next: any) {
  const user = req.user;
  const taskId = req.params.id;

  if (taskId) {
    const permission = authService.canViewTask(user, taskId);

    if (!permission.allowed) {
      return res.status(403).json({
        success: false,
        error: 'Permission denied',
        reason: permission.reason
      });
    }
  }

  next();
}
