/**
 * 搜索路由
 * GET /api/search - 全文搜索任务
 * GET /api/search/filter - 组合过滤
 * GET /api/search/date-range - 日期范围过滤
 * GET /api/search/progress-range - 进度范围过滤
 * GET /api/search/highlight - 带高亮的搜索结果
 */

import { Router } from 'express';
import { searchService } from '../services/search-service.js';
import { TaskFilter } from '../models/types.js';

export const searchRouter = Router();

const service = searchService;

// 全文搜索
searchRouter.get('/', (req, res) => {
  try {
    const { q } = req.query;

    if (!q || typeof q !== 'string') {
      res.status(400).json({
        success: false,
        error: 'Query parameter "q" is required'
      });
      return;
    }

    const results = service.searchTasks(q);

    res.json({
      success: true,
      data: results,
      total: results.length,
      query: q
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Search failed',
      message: error.message
    });
  }
});

// 组合过滤
searchRouter.get('/filter', (req, res) => {
  try {
    const filters: TaskFilter = {
      query: req.query.query as string,
      department: req.query.department as string,
      status: req.query.status as any,
      category: req.query.category as string,
      startDate: req.query.startDate ? new Date(req.query.startDate as string) : undefined,
      endDate: req.query.endDate ? new Date(req.query.endDate as string) : undefined,
      minProgress: req.query.minProgress ? parseInt(req.query.minProgress as string, 10) : undefined,
      maxProgress: req.query.maxProgress ? parseInt(req.query.maxProgress as string, 10) : undefined
    };

    const results = service.filterTasks(filters);

    res.json({
      success: true,
      data: results,
      total: results.length,
      filters
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Filter failed',
      message: error.message
    });
  }
});

// 日期范围过滤
searchRouter.get('/date-range', (req, res) => {
  try {
    const { start, end } = req.query;

    if (!start || !end) {
      res.status(400).json({
        success: false,
        error: 'start and end date parameters are required'
      });
      return;
    }

    const startDate = new Date(start as string);
    const endDate = new Date(end as string);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      res.status(400).json({
        success: false,
        error: 'Invalid date format'
      });
      return;
    }

    const results = service.filterByDateRange(startDate, endDate);

    res.json({
      success: true,
      data: results,
      total: results.length,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString()
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Date range filter failed',
      message: error.message
    });
  }
});

// 进度范围过滤
searchRouter.get('/progress-range', (req, res) => {
  try {
    const { min, max } = req.query;

    if (min === undefined || max === undefined) {
      res.status(400).json({
        success: false,
        error: 'min and max progress parameters are required'
      });
      return;
    }

    const minProgress = parseInt(min as string, 10);
    const maxProgress = parseInt(max as string, 10);

    if (isNaN(minProgress) || isNaN(maxProgress)) {
      res.status(400).json({
        success: false,
        error: 'Invalid progress values'
      });
      return;
    }

    const results = service.filterByProgressRange(minProgress, maxProgress);

    res.json({
      success: true,
      data: results,
      total: results.length,
      minProgress,
      maxProgress
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Progress range filter failed',
      message: error.message
    });
  }
});

// 带高亮的搜索结果
searchRouter.get('/highlight', (req, res) => {
  try {
    const { q } = req.query;

    if (!q || typeof q !== 'string') {
      res.status(400).json({
        success: false,
        error: 'Query parameter "q" is required'
      });
      return;
    }

    const results = service.searchWithHighlight(q);

    res.json({
      success: true,
      data: results,
      total: results.length,
      query: q
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Search with highlight failed',
      message: error.message
    });
  }
});

// 获取筛选选项列表
searchRouter.get('/options', (req, res) => {
  try {
    const departments = service.getAllDepartments();
    const categories = service.getAllCategories();

    res.json({
      success: true,
      data: {
        departments,
        categories
      }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to get filter options',
      message: error.message
    });
  }
});