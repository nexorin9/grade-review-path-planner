/**
 * 条文路由
 * GET /api/articles - 获取所有条文
 * GET /api/articles/:id - 获取单条条文
 */

import { Router } from 'express';
import { ArticleParser, articleParser } from '../services/article-parser.js';

export const articlesRouter = Router();

const parser = articleParser;

// 获取所有条文
articlesRouter.get('/', (req, res) => {
  try {
    const articles = parser.getAllArticles();
    res.json({
      success: true,
      data: articles,
      total: articles.length
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch articles',
      message: error.message
    });
  }
});

// 获取单条条文
articlesRouter.get('/:id', (req, res) => {
  try {
    const article = parser.getArticleById(req.params.id);
    if (!article) {
      res.status(404).json({
        success: false,
        error: 'Article not found'
      });
      return;
    }
    res.json({
      success: true,
      data: article
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch article',
      message: error.message
    });
  }
});

// 验证条文
articlesRouter.post('/validate', (req, res) => {
  try {
    const result = parser.validateArticles();
    res.json({
      success: true,
      data: result
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Validation failed',
      message: error.message
    });
  }
});