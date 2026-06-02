import { ReviewArticle } from '../models/types.js';
import { sampleArticles } from '../models/sample-articles.js';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class ArticleParser {
  private articles: Map<string, ReviewArticle> = new Map();
  private dataPath: string;

  constructor(dataPath?: string) {
    this.dataPath = dataPath || path.resolve(__dirname, '../../data/articles.json');
  }

  /**
   * 从 JSON 文件加载评审条文
   */
  async loadArticles(): Promise<ReviewArticle[]> {
    try {
      if (fs.existsSync(this.dataPath)) {
        const rawData = fs.readFileSync(this.dataPath, 'utf-8');
        const articlesArray = JSON.parse(rawData) as ReviewArticle[];
        this.articles.clear();
        for (const article of articlesArray) {
          // 转换日期字符串为 Date 对象
          this.articles.set(article.id, this.parseArticle(article));
        }
        return this.getAllArticles();
      } else {
        // 如果文件不存在，使用示例数据
        console.log('articles.json not found, using sample data');
        return this.loadSampleData();
      }
    } catch (error) {
      console.error('Error loading articles:', error);
      return this.loadSampleData();
    }
  }

  /**
   * 加载示例数据
   */
  private loadSampleData(): ReviewArticle[] {
    this.articles.clear();
    for (const article of sampleArticles) {
      this.articles.set(article.id, article);
    }
    return this.getAllArticles();
  }

  /**
   * 将原始条文解析为 ReviewArticle（转换日期等）
   */
  parseArticle(raw: any): ReviewArticle {
    const article: ReviewArticle = {
      id: raw.id,
      code: raw.code,
      title: raw.title,
      category: raw.category,
      tasks: raw.tasks || [],
      departments: raw.departments || [],
      deadline: new Date(raw.deadline),
      description: raw.description,
      createdAt: raw.createdAt ? new Date(raw.createdAt) : undefined,
      updatedAt: raw.updatedAt ? new Date(raw.updatedAt) : undefined
    };

    // 解析任务项的日期
    if (article.tasks) {
      article.tasks = article.tasks.map(task => ({
        ...task,
        deadline: new Date(task.deadline),
        createdAt: task.createdAt ? new Date(task.createdAt) : undefined,
        updatedAt: task.updatedAt ? new Date(task.updatedAt) : undefined
      }));
    }

    return article;
  }

  /**
   * 单条查询
   */
  getArticleById(id: string): ReviewArticle | undefined {
    return this.articles.get(id);
  }

  /**
   * 返回全部条文
   */
  getAllArticles(): ReviewArticle[] {
    return Array.from(this.articles.values());
  }

  /**
   * 校验条文完整性
   */
  validateArticles(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    for (const article of this.articles.values()) {
      if (!article.id) errors.push('Article missing id');
      if (!article.code) errors.push(`Article ${article.id} missing code`);
      if (!article.title) errors.push(`Article ${article.id} missing title`);
      if (!article.category) errors.push(`Article ${article.id} missing category`);
      if (!article.deadline) errors.push(`Article ${article.id} missing deadline`);
      if (!article.departments || article.departments.length === 0) {
        errors.push(`Article ${article.id} missing departments`);
      }

      // 校验任务
      if (article.tasks) {
        for (const task of article.tasks) {
          if (!task.id) errors.push(`Task in ${article.id} missing id`);
          if (!task.title) errors.push(`Task ${task.id} missing title`);
          if (!task.assignee) errors.push(`Task ${task.id} missing assignee`);
          if (!task.deadline) errors.push(`Task ${task.id} missing deadline`);
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * 保存条文到文件
   */
  async saveArticles(articles: ReviewArticle[]): Promise<void> {
    const dataDir = path.dirname(this.dataPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    fs.writeFileSync(this.dataPath, JSON.stringify(articles, null, 2), 'utf-8');
  }

  /**
   * 按类别获取条文
   */
  getArticlesByCategory(category: string): ReviewArticle[] {
    return this.getAllArticles().filter(a => a.category === category);
  }

  /**
   * 按科室获取条文
   */
  getArticlesByDepartment(department: string): ReviewArticle[] {
    return this.getAllArticles().filter(a => a.departments.includes(department));
  }
}

// 导出单例实例
export const articleParser = new ArticleParser();