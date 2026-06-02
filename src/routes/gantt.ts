/**
 * 甘特图数据路由
 * GET /api/gantt/rows - 获取甘特图行数据
 * GET /api/gantt/config - 获取甘特图配置
 */

import { Router } from 'express';
import { GanttTransformer, ganttTransformer } from '../services/gantt-transformer.js';
import { ArticleParser, articleParser } from '../services/article-parser.js';

export const ganttRouter = Router();

const transformer = ganttTransformer;
const parser = articleParser;

// 获取甘特图行数据
ganttRouter.get('/rows', (req, res) => {
  try {
    const { groupBy } = req.query;
    const articles = parser.getAllArticles();
    const allTasks = articles.flatMap(a => a.tasks || []);

    const rows = transformer.transformToGanttRows(allTasks, articles);

    // 按要求分组
    if (groupBy === 'department') {
      const grouped = transformer.groupByDepartment(rows);
      const result = Array.from(grouped.entries()).map(([key, value]) => ({
        groupKey: key,
        tasks: value
      }));
      res.json({
        success: true,
        data: result,
        total: allTasks.length,
        groupBy: 'department'
      });
    } else if (groupBy === 'category') {
      const grouped = transformer.groupByCategory(rows);
      const result = Array.from(grouped.entries()).map(([key, value]) => ({
        groupKey: key,
        tasks: value
      }));
      res.json({
        success: true,
        data: result,
        total: allTasks.length,
        groupBy: 'category'
      });
    } else {
      res.json({
        success: true,
        data: rows,
        total: rows.length,
        groupBy: null
      });
    }
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch gantt rows',
      message: error.message
    });
  }
});

// 获取甘特图配置
ganttRouter.get('/config', (req, res) => {
  try {
    const config = transformer.getGanttConfig();
    res.json({
      success: true,
      data: config
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch gantt config',
      message: error.message
    });
  }
});

// 获取时间轴信息
ganttRouter.get('/timeline', (req, res) => {
  try {
    const articles = parser.getAllArticles();
    const allTasks = articles.flatMap(a => a.tasks || []);
    const timeline = transformer.buildGanttTimeline(allTasks);
    res.json({
      success: true,
      data: timeline
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch timeline',
      message: error.message
    });
  }
});