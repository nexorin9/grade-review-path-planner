/**
 * 科室路由
 * GET /api/departments - 获取所有科室
 * GET /api/departments/:id - 获取单条科室
 * POST /api/departments - 添加科室
 * PUT /api/departments/:id - 更新科室
 * DELETE /api/departments/:id - 删除科室
 */

import { Router } from 'express';
import { DepartmentConfig, departmentConfig } from '../services/department-config.js';
import { Department } from '../models/types.js';

export const departmentsRouter = Router();

const deptConfig = departmentConfig;

// 获取所有科室
departmentsRouter.get('/', (req, res) => {
  try {
    const departments = deptConfig.getAllDepartments();
    res.json({
      success: true,
      data: departments,
      total: departments.length
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch departments',
      message: error.message
    });
  }
});

// 获取单条科室
departmentsRouter.get('/:id', (req, res) => {
  try {
    const department = deptConfig.getDepartmentById(req.params.id);
    if (!department) {
      res.status(404).json({
        success: false,
        error: 'Department not found'
      });
      return;
    }
    res.json({
      success: true,
      data: department
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch department',
      message: error.message
    });
  }
});

// 添加科室
departmentsRouter.post('/', (req, res) => {
  try {
    const department: Department = req.body;
    if (!department.id || !department.name) {
      res.status(400).json({
        success: false,
        error: 'Department id and name are required'
      });
      return;
    }
    deptConfig.addDepartment(department);
    res.status(201).json({
      success: true,
      data: department
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to add department',
      message: error.message
    });
  }
});

// 更新科室
departmentsRouter.put('/:id', (req, res) => {
  try {
    const updated = deptConfig.updateDepartment(req.params.id, req.body);
    if (!updated) {
      res.status(404).json({
        success: false,
        error: 'Department not found'
      });
      return;
    }
    res.json({
      success: true,
      data: updated
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to update department',
      message: error.message
    });
  }
});

// 删除科室
departmentsRouter.delete('/:id', (req, res) => {
  try {
    const success = deptConfig.deleteDepartment(req.params.id);
    if (!success) {
      res.status(404).json({
        success: false,
        error: 'Department not found'
      });
      return;
    }
    res.json({
      success: true,
      message: 'Department deleted successfully'
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to delete department',
      message: error.message
    });
  }
});

// 批量导入科室
departmentsRouter.post('/import', (req, res) => {
  try {
    const departments = req.body;
    if (!Array.isArray(departments)) {
      res.status(400).json({
        success: false,
        error: 'Expected an array of departments'
      });
      return;
    }
    deptConfig.importFromJson(departments);
    res.status(201).json({
      success: true,
      message: `Imported ${departments.length} departments`
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to import departments',
      message: error.message
    });
  }
});