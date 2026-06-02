/**
 * 报表路由
 * GET /api/reports/overall - 全院进度报表
 * GET /api/reports/department/:deptId - 科室报表
 * GET /api/reports/article/:articleId - 条文报表
 * GET /api/reports/summary - 生成摘要供科长阅读
 * GET /api/reports/export - 导出报表（支持格式：json|csv|md）
 */

import { Router } from 'express';
import { ReportGenerator, reportGenerator } from '../services/report-generator.js';
import { progressTracker } from '../services/progress-tracker.js';

export const reportRouter = Router();

const reporter = reportGenerator;

// 获取全院进度报表
reportRouter.get('/overall', (req, res) => {
  try {
    const report = reporter.generateOverallReport();
    res.json({
      success: true,
      data: report
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to generate overall report',
      message: error.message
    });
  }
});

// 获取科室报表
reportRouter.get('/department/:deptId', (req, res) => {
  try {
    const report = reporter.generateDepartmentReport(req.params.deptId);
    if (!report) {
      res.status(404).json({
        success: false,
        error: 'Department not found'
      });
      return;
    }
    res.json({
      success: true,
      data: report
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to generate department report',
      message: error.message
    });
  }
});

// 获取条文报表
reportRouter.get('/article/:articleId', (req, res) => {
  try {
    const report = reporter.generateArticleReport(req.params.articleId);
    if (!report) {
      res.status(404).json({
        success: false,
        error: 'Article not found'
      });
      return;
    }
    res.json({
      success: true,
      data: report
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to generate article report',
      message: error.message
    });
  }
});

// 获取供科长阅读的简洁摘要
reportRouter.get('/summary', (req, res) => {
  try {
    const summary = reporter.generateSummaryForLeader();
    res.json({
      success: true,
      data: {
        text: summary
      }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to generate summary',
      message: error.message
    });
  }
});

// 导出报表（支持 json/csv/md）
reportRouter.get('/export', (req, res) => {
  try {
    const format = (req.query.format as string) || 'json';
    const reportType = (req.query.type as string) || 'overall';

    let report: any;
    let content: string;
    let contentType: string;
    let filename: string;

    switch (reportType) {
      case 'department':
        const deptId = req.query.deptId as string;
        if (!deptId) {
          res.status(400).json({ success: false, error: 'deptId required' });
          return;
        }
        report = reporter.generateDepartmentReport(deptId);
        if (!report) {
          res.status(404).json({ success: false, error: 'Department not found' });
          return;
        }
        break;
      case 'article':
        const articleId = req.query.articleId as string;
        if (!articleId) {
          res.status(400).json({ success: false, error: 'articleId required' });
          return;
        }
        report = reporter.generateArticleReport(articleId);
        if (!report) {
          res.status(404).json({ success: false, error: 'Article not found' });
          return;
        }
        break;
      default:
        report = reporter.generateOverallReport();
    }

    switch (format) {
      case 'csv':
        content = reporter.exportToCSV(report);
        contentType = 'text/csv;charset=utf-8';
        filename = `report-${reportType}-${Date.now()}.csv`;
        break;
      case 'md':
      case 'markdown':
        content = reporter.exportToMarkdown(report);
        contentType = 'text/markdown;charset=utf-8';
        filename = `report-${reportType}-${Date.now()}.md`;
        break;
      case 'json':
      default:
        content = reporter.exportToJSON(report);
        contentType = 'application/json;charset=utf-8';
        filename = `report-${reportType}-${Date.now()}.json`;
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(content);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to export report',
      message: error.message
    });
  }
});

// 获取逾期提醒报表
reportRouter.get('/alerts', (req, res) => {
  try {
    const alertSummary = progressTracker.getOverdueStats();
    const alerts = reporter.getLatestAlerts(10);
    res.json({
      success: true,
      data: {
        summary: alertSummary,
        alerts
      }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch alerts report',
      message: error.message
    });
  }
});