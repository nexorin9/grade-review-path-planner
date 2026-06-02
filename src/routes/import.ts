/**
 * 数据导入路由
 * POST /api/import - 导入数据
 * GET /api/import/validate - 校验数据格式
 */

import { Router } from 'express';
import { ImportService } from '../services/import-service.js';
import { DataStore } from '../services/data-store.js';
import multer from 'multer';

const router = Router();
const importService = new ImportService();
const dataStore = new DataStore();

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/json',
      'text/csv',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel'
    ];
    const allowedExtensions = ['.json', '.csv', '.xlsx', '.xls'];

    const hasAllowedExtension = allowedExtensions.some(ext =>
      file.originalname.toLowerCase().endsWith(ext)
    );

    if (hasAllowedExtension || allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('不支持的文件类型，支持：JSON, CSV, Excel'));
    }
  }
});

/**
 * POST /api/import
 * 导入数据，支持 JSON/CSV/Excel
 */
router.post('/', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: '请上传文件' });
      return;
    }

    const { importType = 'articles' } = req.body; // articles, tasks, departments
    const buffer = req.file.buffer;
    const filename = req.file.originalname.toLowerCase();

    let result;

    if (filename.endsWith('.json')) {
      result = await importService.importFromJSON(buffer);
    } else if (filename.endsWith('.csv')) {
      result = await importService.importFromCSV(buffer);
    } else if (filename.endsWith('.xlsx') || filename.endsWith('.xls')) {
      result = await importService.importFromExcel(buffer);
    } else {
      res.status(400).json({ error: '不支持的文件格式' });
      return;
    }

    if (!result.success) {
      res.status(400).json({
        error: '导入失败',
        details: result.errors
      });
      return;
    }

    // Process import based on type
    let processResult;
    switch (importType) {
      case 'tasks':
        processResult = await importService.importTasks(result.data || []);
        if (processResult.success) {
          await dataStore.saveTasks(processResult.data || []);
        }
        break;
      case 'departments':
        processResult = await importService.importDepartments(result.data || []);
        if (processResult.success) {
          await dataStore.saveDepartments(processResult.data || []);
        }
        break;
      case 'articles':
      default:
        processResult = await importService.importArticles(result.data || []);
        if (processResult.success) {
          const articles = await dataStore.loadArticles();
          const merged = importService.mergeImportData(processResult.data || [], articles);
          await dataStore.saveArticles(merged);
        }
        break;
    }

    res.json({
      success: true,
      imported: processResult?.imported || result.imported,
      skipped: processResult?.skipped || result.skipped,
      message: `成功导入 ${processResult?.imported || result.imported} 条数据`
    });
  } catch (error: any) {
    console.error('Import error:', error);
    res.status(500).json({
      error: '导入失败',
      message: error.message
    });
  }
});

/**
 * POST /api/import/merge
 * 合并导入数据（不保存，仅预览合并结果）
 */
router.post('/merge', async (req, res) => {
  try {
    const { newData, dataType = 'articles' } = req.body;

    if (!Array.isArray(newData)) {
      res.status(400).json({ error: 'newData 必须是数组' });
      return;
    }

    const validation = importService.validateImportData(newData);
    if (!validation.valid) {
      res.status(400).json({
        error: '数据格式验证失败',
        details: validation.errors
      });
      return;
    }

    let existing: any[] = [];
    switch (dataType) {
      case 'tasks':
        const tasks = await dataStore.loadTasks();
        existing = tasks;
        break;
      case 'departments':
        const depts = await dataStore.loadDepartments();
        existing = depts;
        break;
      case 'articles':
      default:
        const articles = await dataStore.loadArticles();
        existing = articles;
        break;
    }

    const merged = importService.mergeImportData(newData, existing);

    res.json({
      success: true,
      total: merged.length,
      added: merged.length - existing.length,
      updated: existing.length - (merged.length - (merged.length - existing.length)),
      preview: merged.slice(0, 10) // Return first 10 as preview
    });
  } catch (error: any) {
    console.error('Merge error:', error);
    res.status(500).json({
      error: '合并失败',
      message: error.message
    });
  }
});

/**
 * GET /api/import/validate
 * 校验上传文件格式（不保存）
 */
router.get('/validate', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: '请上传文件' });
      return;
    }

    const buffer = req.file.buffer;
    const filename = req.file.originalname.toLowerCase();

    let result;
    let parseResult;

    if (filename.endsWith('.json')) {
      parseResult = await importService.importFromJSON(buffer);
    } else if (filename.endsWith('.csv')) {
      parseResult = await importService.importFromCSV(buffer);
    } else if (filename.endsWith('.xlsx') || filename.endsWith('.xls')) {
      parseResult = await importService.importFromExcel(buffer);
    } else {
      res.status(400).json({ error: '不支持的文件格式' });
      return;
    }

    const validation = importService.validateImportData(parseResult.data || []);

    res.json({
      success: parseResult.success,
      valid: validation.valid,
      rowCount: parseResult.data?.length || 0,
      errors: validation.errors,
      warnings: parseResult.errors
    });
  } catch (error: any) {
    console.error('Validate error:', error);
    res.status(500).json({
      error: '校验失败',
      message: error.message
    });
  }
});

/**
 * GET /api/import/templates
 * 获取导入模板
 */
router.get('/templates', async (req, res) => {
  try {
    const { type = 'articles' } = req.query;

    let template;
    switch (type) {
      case 'tasks':
        template = {
          description: '任务导入模板',
          fields: ['id', 'articleId', 'title', 'type', 'assignee', 'status', 'deadline', 'progress'],
          example: {
            id: 'task_001',
            articleId: 'art_001',
            title: '准备现场演示材料',
            type: 'demo',
            assignee: '信息科',
            status: 'pending',
            deadline: '2026-06-30',
            progress: 0
          }
        };
        break;
      case 'departments':
        template = {
          description: '科室导入模板',
          fields: ['id', 'name', 'contact', 'role', 'description'],
          example: {
            id: 'dept_001',
            name: '信息科',
            contact: '010-12345678',
            role: 'admin',
            description: '信息系统管理部门'
          }
        };
        break;
      case 'articles':
      default:
        template = {
          description: '条文导入模板',
          fields: ['id', 'code', 'title', 'category', 'departments', 'deadline', 'description'],
          example: {
            id: 'art_001',
            code: '4.1.1',
            title: '医院信息系统建设',
            category: 'information',
            departments: ['信息科', '医务科'],
            deadline: '2026-06-30',
            description: '评审标准4.1.1条款'
          }
        };
        break;
    }

    res.json(template);
  } catch (error: any) {
    console.error('Template error:', error);
    res.status(500).json({
      error: '获取模板失败',
      message: error.message
    });
  }
});

export const importRouter = router;
export default router;