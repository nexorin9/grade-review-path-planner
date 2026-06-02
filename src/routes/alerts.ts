/**
 * 提醒路由
 * GET /api/alerts - 获取逾期提醒
 * GET /api/alerts/export - 导出提醒报表
 */

import { Router } from 'express';
import { AlertService, alertService } from '../services/alert-service.js';

export const alertsRouter = Router();

const alertSvc = alertService;

// 获取逾期提醒
alertsRouter.get('/', (req, res) => {
  try {
    const overdueTasks = alertSvc.checkOverdueTasks();
    const report = alertSvc.generateAlertReport(overdueTasks);
    const summary = alertSvc.getAlertSummary();
    res.json({
      success: true,
      data: {
        tasks: overdueTasks,
        report,
        summary
      }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch alerts',
      message: error.message
    });
  }
});

// 导出提醒报表
alertsRouter.get('/export', (req, res) => {
  try {
    const format = (req.query.format as 'json' | 'csv' | 'txt') || 'json';
    const overdueTasks = alertSvc.checkOverdueTasks();
    const report = alertSvc.generateAlertReport(overdueTasks);

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename=alerts.json');
      res.json(report);
    } else if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=alerts.csv');
      res.send(alertSvc.exportAlerts('csv'));
    } else if (format === 'txt') {
      res.setHeader('Content-Type', 'text/plain');
      res.setHeader('Content-Disposition', 'attachment; filename=alerts.txt');
      res.send(alertSvc.exportAlerts('txt'));
    } else {
      res.status(400).json({
        success: false,
        error: 'Invalid format. Supported: json, csv, txt'
      });
    }
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to export alerts',
      message: error.message
    });
  }
});

// 获取提醒摘要
alertsRouter.get('/summary', (req, res) => {
  try {
    const summary = alertSvc.getAlertSummary();
    res.json({
      success: true,
      data: summary
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch alert summary',
      message: error.message
    });
  }
});