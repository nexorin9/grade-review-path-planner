/**
 * 数据导入服务
 * 支持从 Excel/CSV/JSON 导入条文和任务
 */

import { ReviewArticle, TaskItem, Department, TaskType } from '../models/types.js';

export interface ImportResult {
  success: boolean;
  imported: number;
  skipped: number;
  errors: string[];
  data?: any[];
}

export interface ValidationError {
  row: number;
  field: string;
  message: string;
}

export class ImportService {
  constructor() {
    // Import service is self-contained, no external parser needed
  }

  /**
   * 从 Excel 文件导入（.xlsx, .xls）
   * 使用 xlsx 库解析
   */
  async importFromExcel(buffer: Buffer): Promise<ImportResult> {
    const result: ImportResult = {
      success: false,
      imported: 0,
      skipped: 0,
      errors: []
    };

    try {
      // Dynamic import xlsx to handle missing dependency gracefully
      const xlsx = await import('xlsx');
      const workbook = xlsx.read(buffer, { type: 'buffer' });

      // Get first sheet
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];

      // Convert to JSON
      const jsonData = xlsx.utils.sheet_to_json(worksheet);

      const validation = this.validateImportData(jsonData);
      if (validation.errors.length > 0) {
        result.errors = validation.errors.map(e => `Row ${e.row}: ${e.field} - ${e.message}`);
        return result;
      }

      result.data = jsonData;
      result.imported = jsonData.length;
      result.success = true;
    } catch (error: any) {
      // If xlsx not installed, return error with guidance
      if (error.code === 'MODULE_NOT_FOUND') {
        result.errors.push('xlsx 库未安装，请运行: npm install xlsx');
      } else {
        result.errors.push(`Excel 解析失败: ${error.message}`);
      }
    }

    return result;
  }

  /**
   * 从 CSV 文件导入
   */
  async importFromCSV(buffer: Buffer): Promise<ImportResult> {
    const result: ImportResult = {
      success: false,
      imported: 0,
      skipped: 0,
      errors: []
    };

    try {
      const content = buffer.toString('utf-8');
      const lines = content.split('\n').filter(line => line.trim());

      if (lines.length < 2) {
        result.errors.push('CSV 文件内容不足（需要表头和至少一行数据）');
        return result;
      }

      // Parse header
      const headers = lines[0].split(',').map(h => h.trim());

      // Parse data rows
      const jsonData: any[] = [];
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim());
        const row: any = {};
        headers.forEach((header, index) => {
          row[header] = values[index] || '';
        });
        row._rowIndex = i + 1;
        jsonData.push(row);
      }

      const validation = this.validateImportData(jsonData);
      if (validation.errors.length > 0) {
        result.errors = validation.errors.map(e => `Row ${e.row}: ${e.field} - ${e.message}`);
        return result;
      }

      result.data = jsonData;
      result.imported = jsonData.length;
      result.success = true;
    } catch (error: any) {
      result.errors.push(`CSV 解析失败: ${error.message}`);
    }

    return result;
  }

  /**
   * 从 JSON 文件导入
   */
  async importFromJSON(buffer: Buffer): Promise<ImportResult> {
    const result: ImportResult = {
      success: false,
      imported: 0,
      skipped: 0,
      errors: []
    };

    try {
      const content = buffer.toString('utf-8');
      const jsonData = JSON.parse(content);

      let dataArray: any[] = [];
      if (Array.isArray(jsonData)) {
        dataArray = jsonData;
      } else if (jsonData.articles && Array.isArray(jsonData.articles)) {
        dataArray = jsonData.articles;
      } else if (jsonData.tasks && Array.isArray(jsonData.tasks)) {
        dataArray = jsonData.tasks;
      } else if (jsonData.departments && Array.isArray(jsonData.departments)) {
        dataArray = jsonData.departments;
      } else {
        result.errors.push('JSON 格式不支持，请使用数组或包含 articles/tasks/departments 键的对象');
        return result;
      }

      const validation = this.validateImportData(dataArray);
      if (validation.errors.length > 0) {
        result.errors = validation.errors.map(e => `Row ${e.row}: ${e.field} - ${e.message}`);
        return result;
      }

      result.data = dataArray;
      result.imported = dataArray.length;
      result.success = true;
    } catch (error: any) {
      result.errors.push(`JSON 解析失败: ${error.message}`);
    }

    return result;
  }

  /**
   * 校验导入数据
   */
  validateImportData(data: any[]): { valid: boolean; errors: ValidationError[] } {
    const errors: ValidationError[] = [];

    if (!Array.isArray(data)) {
      errors.push({ row: 0, field: 'data', message: '导入数据必须是数组' });
      return { valid: false, errors };
    }

    data.forEach((row, index) => {
      const rowNum = row._rowIndex || index + 1;

      // Check for article data (has code or id)
      if (row.code || row.id) {
        if (!row.title && !row.name) {
          errors.push({ row: rowNum, field: 'title', message: '缺少标题字段' });
        }
        if (!row.category && !row.type) {
          errors.push({ row: rowNum, field: 'category', message: '缺少类别字段' });
        }
      }

      // Check for task data (has articleId or parentId)
      if (row.articleId || row.parentId) {
        if (!row.title && !row.name) {
          errors.push({ row: rowNum, field: 'title', message: '缺少任务标题字段' });
        }
      }

      // Check for department data
      if (row.contact !== undefined || row.role !== undefined) {
        if (!row.name) {
          errors.push({ row: rowNum, field: 'name', message: '缺少科室名称字段' });
        }
      }
    });

    return { valid: errors.length === 0, errors };
  }

  /**
   * 合并导入数据与现有数据
   * 新数据覆盖旧数据（按 ID 匹配）
   */
  mergeImportData(newData: any[], existing: any[]): any[] {
    const result = [...existing];

    for (const newItem of newData) {
      const existingIndex = result.findIndex(item => item.id === newItem.id);

      if (existingIndex >= 0) {
        // Update existing item
        result[existingIndex] = { ...result[existingIndex], ...newItem };
      } else {
        // Add new item
        result.push(newItem);
      }
    }

    return result;
  }

  /**
   * 导入条文数据（从预处理的数据）
   */
  async importArticles(data: any[]): Promise<ImportResult> {
    const result: ImportResult = {
      success: false,
      imported: 0,
      skipped: 0,
      errors: []
    };

    try {
      const articles: ReviewArticle[] = [];

      for (const item of data) {
        if (!item.code && !item.id) {
          result.skipped++;
          continue;
        }

        const article: ReviewArticle = {
          id: item.id || this.generateId(),
          code: item.code || '',
          title: item.title || item.name || '',
          category: item.category || 'general',
          tasks: [],
          departments: item.departments || [],
          deadline: item.deadline ? new Date(item.deadline) : new Date(),
          description: item.description || '',
          createdAt: new Date(),
          updatedAt: new Date()
        };

        // Auto-create default task if title exists
        if (article.title) {
          const defaultTask: TaskItem = {
            id: `${article.id}-task-1`,
            articleId: article.id,
            title: article.title,
            type: (item.type as TaskType) || 'doc',
            assignee: item.assignee || '',
            status: 'pending',
            deadline: article.deadline,
            progress: 0,
            description: article.description,
            createdAt: new Date(),
            updatedAt: new Date()
          };
          article.tasks = [defaultTask];
        }

        articles.push(article);
      }

      result.data = articles;
      result.imported = articles.length;
      result.success = true;
    } catch (error: any) {
      result.errors.push(`条文导入失败: ${error.message}`);
    }

    return result;
  }

  /**
   * 导入任务数据（从预处理的数据）
   */
  async importTasks(data: any[]): Promise<ImportResult> {
    const result: ImportResult = {
      success: false,
      imported: 0,
      skipped: 0,
      errors: []
    };

    try {
      const tasks: TaskItem[] = [];

      for (const item of data) {
        if (!item.articleId && !item.id) {
          result.skipped++;
          continue;
        }

        const task: TaskItem = {
          id: item.id || this.generateId(),
          articleId: item.articleId || '',
          title: item.title || item.name || '',
          type: item.type || 'doc',
          assignee: item.assignee || '',
          status: item.status || 'pending',
          deadline: item.deadline ? new Date(item.deadline) : new Date(),
          progress: item.progress || 0,
          description: item.description || '',
          createdAt: new Date(),
          updatedAt: new Date()
        };

        tasks.push(task);
      }

      result.data = tasks;
      result.imported = tasks.length;
      result.success = true;
    } catch (error: any) {
      result.errors.push(`任务导入失败: ${error.message}`);
    }

    return result;
  }

  /**
   * 导入科室数据（从预处理的数据）
   */
  async importDepartments(data: any[]): Promise<ImportResult> {
    const result: ImportResult = {
      success: false,
      imported: 0,
      skipped: 0,
      errors: []
    };

    try {
      const departments: Department[] = [];

      for (const item of data) {
        if (!item.name) {
          result.skipped++;
          continue;
        }

        const dept: Department = {
          id: item.id || this.generateId(),
          name: item.name,
          contact: item.contact || '',
          role: item.role || 'readonly',
          description: item.description || ''
        };

        departments.push(dept);
      }

      result.data = departments;
      result.imported = departments.length;
      result.success = true;
    } catch (error: any) {
      result.errors.push(`科室导入失败: ${error.message}`);
    }

    return result;
  }

  /**
   * 生成简单 ID
   */
  private generateId(): string {
    return 'import_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 8);
  }
}

export default ImportService;