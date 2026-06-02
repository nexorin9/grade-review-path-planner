/**
 * 科室配置服务
 * 管理各科室负责人、联络方式，支持导入院内通讯录 JSON
 */

import { Department } from '../models/types.js';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class DepartmentConfig {
  private departments: Map<string, Department> = new Map();
  private dataPath: string;

  constructor(dataPath?: string) {
    this.dataPath = dataPath || path.resolve(__dirname, '../../data/departments.json');
    this.loadDepartments();
  }

  /**
   * 从 JSON 文件加载科室数据
   */
  private loadDepartments(): void {
    try {
      if (fs.existsSync(this.dataPath)) {
        const rawData = fs.readFileSync(this.dataPath, 'utf-8');
        const deptsArray = JSON.parse(rawData) as Department[];
        this.departments.clear();
        for (const dept of deptsArray) {
          this.departments.set(dept.id, dept);
        }
      }
    } catch (error) {
      console.error('Error loading departments:', error);
      // 使用空映射，不抛异常
    }
  }

  /**
   * 添加科室
   */
  addDepartment(dept: Department): Department {
    if (this.departments.has(dept.id)) {
      throw new Error(`Department with id ${dept.id} already exists`);
    }
    this.departments.set(dept.id, dept);
    return dept;
  }

  /**
   * 更新科室
   */
  updateDepartment(id: string, updates: Partial<Department>): Department | null {
    const existing = this.departments.get(id);
    if (!existing) {
      return null;
    }
    const updated: Department = {
      ...existing,
      ...updates,
      id // 不允许修改 id
    };
    this.departments.set(id, updated);
    return updated;
  }

  /**
   * 删除科室
   */
  deleteDepartment(id: string): boolean {
    return this.departments.delete(id);
  }

  /**
   * 根据 ID 查询科室
   */
  getDepartmentById(id: string): Department | undefined {
    return this.departments.get(id);
  }

  /**
   * 获取所有科室
   */
  getAllDepartments(): Department[] {
    return Array.from(this.departments.values());
  }

  /**
   * 根据角色获取科室
   */
  getDepartmentsByRole(role: 'admin' | 'department_head' | 'readonly'): Department[] {
    return this.getAllDepartments().filter(d => d.role === role);
  }

  /**
   * 批量导入科室
   */
  importFromJson(data: any[]): { imported: number; errors: string[] } {
    let imported = 0;
    const errors: string[] = [];

    for (const item of data) {
      try {
        if (!item.id) {
          errors.push('Department missing id field');
          continue;
        }
        if (!item.name) {
          errors.push(`Department ${item.id} missing name`);
          continue;
        }

        const dept: Department = {
          id: item.id,
          name: item.name,
          contact: item.contact || '',
          role: item.role || 'readonly',
          description: item.description || ''
        };

        if (this.departments.has(dept.id)) {
          // 更新已存在的
          this.departments.set(dept.id, dept);
        } else {
          this.departments.set(dept.id, dept);
        }
        imported++;
      } catch (err) {
        errors.push(`Error processing department: ${err}`);
      }
    }

    return { imported, errors };
  }

  /**
   * 保存科室到文件
   */
  async saveDepartments(): Promise<void> {
    const dataDir = path.dirname(this.dataPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    const allDepts = this.getAllDepartments();
    fs.writeFileSync(this.dataPath, JSON.stringify(allDepts, null, 2), 'utf-8');
  }

  /**
   * 获取科室总数
   */
  getCount(): number {
    return this.departments.size;
  }

  /**
   * 检查科室是否存在
   */
  hasDepartment(id: string): boolean {
    return this.departments.has(id);
  }
}

// 导出单例实例
export const departmentConfig = new DepartmentConfig();