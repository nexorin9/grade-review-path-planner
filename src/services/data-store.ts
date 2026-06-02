import fs from 'fs';
import path from 'path';
import { ReviewArticle } from '../models/types.js';
import { TaskItem } from '../models/types.js';
import { Department } from '../models/types.js';

export interface StoreData {
  articles: ReviewArticle[];
  tasks: TaskItem[];
  departments: Department[];
  lastModified: string;
}

export class DataStore {
  private dataDir: string;
  private backupDir: string;

  constructor(dataDir: string = './data') {
    this.dataDir = dataDir;
    this.backupDir = path.join(dataDir, 'backups');
  }

  private getFilePath(filename: string): string {
    return path.join(this.dataDir, filename);
  }

  private ensureDir(dir: string): void {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  async saveArticles(articles: ReviewArticle[]): Promise<void> {
    const filePath = this.getFilePath('articles.json');
    const data = JSON.stringify(articles, null, 2);
    fs.writeFileSync(filePath, data, 'utf-8');
  }

  async saveTasks(tasks: TaskItem[]): Promise<void> {
    const filePath = this.getFilePath('tasks.json');
    const data = JSON.stringify(tasks, null, 2);
    fs.writeFileSync(filePath, data, 'utf-8');
  }

  async saveDepartments(departments: Department[]): Promise<void> {
    const filePath = this.getFilePath('departments.json');
    const data = JSON.stringify(departments, null, 2);
    fs.writeFileSync(filePath, data, 'utf-8');
  }

  async loadArticles(): Promise<ReviewArticle[]> {
    const filePath = this.getFilePath('articles.json');
    if (!fs.existsSync(filePath)) {
      return [];
    }
    const data = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(data);
  }

  async loadTasks(): Promise<TaskItem[]> {
    const filePath = this.getFilePath('tasks.json');
    if (!fs.existsSync(filePath)) {
      return [];
    }
    const data = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(data);
  }

  async loadDepartments(): Promise<Department[]> {
    const filePath = this.getFilePath('departments.json');
    if (!fs.existsSync(filePath)) {
      return [];
    }
    const data = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(data);
  }

  async loadAll(): Promise<StoreData> {
    const [articles, tasks, departments] = await Promise.all([
      this.loadArticles(),
      this.loadTasks(),
      this.loadDepartments(),
    ]);

    return {
      articles,
      tasks,
      departments,
      lastModified: new Date().toISOString(),
    };
  }

  async backup(backupDir?: string): Promise<string> {
    const targetDir = backupDir || this.backupDir;
    this.ensureDir(targetDir);

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupSubDir = path.join(targetDir, `backup-${timestamp}`);
    this.ensureDir(backupSubDir);

    const files = ['articles.json', 'tasks.json', 'departments.json', 'alert-templates.json'];

    for (const file of files) {
      const sourcePath = this.getFilePath(file);
      if (fs.existsSync(sourcePath)) {
        const destPath = path.join(backupSubDir, file);
        fs.copyFileSync(sourcePath, destPath);
      }
    }

    return backupSubDir;
  }

  async restore(backupSourceDir: string): Promise<void> {
    if (!fs.existsSync(backupSourceDir)) {
      throw new Error(`Backup directory not found: ${backupSourceDir}`);
    }

    const files = ['articles.json', 'tasks.json', 'departments.json'];

    for (const file of files) {
      const sourcePath = path.join(backupSourceDir, file);
      if (fs.existsSync(sourcePath)) {
        const destPath = this.getFilePath(file);
        fs.copyFileSync(sourcePath, destPath);
      }
    }
  }

  async getLastModified(): Promise<Date | null> {
    const articlesPath = this.getFilePath('articles.json');
    if (!fs.existsSync(articlesPath)) {
      return null;
    }
    const stats = fs.statSync(articlesPath);
    return stats.mtime;
  }

  async getBackupList(): Promise<{ path: string; date: Date }[]> {
    this.ensureDir(this.backupDir);
    const entries = fs.readdirSync(this.backupDir, { withFileTypes: true });
    const backups = entries
      .filter(e => e.isDirectory() && e.name.startsWith('backup-'))
      .map(e => ({
        path: path.join(this.backupDir, e.name),
        date: new Date(e.name.replace('backup-', '').replace(/-/g, ':').replace(/T/, ' ')),
      }))
      .sort((a, b) => b.date.getTime() - a.date.getTime());

    return backups;
  }

  async deleteBackup(backupPath: string): Promise<void> {
    if (fs.existsSync(backupPath) && backupPath.startsWith(this.backupDir)) {
      fs.rmSync(backupPath, { recursive: true, force: true });
    }
  }

  async clearAllData(): Promise<void> {
    const files = ['articles.json', 'tasks.json', 'departments.json'];
    for (const file of files) {
      const filePath = this.getFilePath(file);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
  }
}

export default DataStore;