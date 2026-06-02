/**
 * 国际化路由
 * 提供 locale 文件访问
 */

import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export const localesRouter = express.Router();

// Current locale state
let currentLocale: 'zh' | 'en' = 'zh';

// Serve locale JSON files
localesRouter.get('/:locale.json', (req, res) => {
  const { locale } = req.params;
  if (locale !== 'zh' && locale !== 'en') {
    return res.status(400).json({ error: 'Invalid locale. Use zh or en.' });
  }

  const localePath = join(__dirname, '../../locales', `${locale}.json`);
  res.sendFile(localePath, (err) => {
    if (err) {
      res.status(404).json({ error: 'Locale file not found' });
    }
  });
});

// Get current locale
localesRouter.get('/current', (req, res) => {
  res.json({ locale: currentLocale });
});

// Set current locale
localesRouter.post('/current', (req, res) => {
  const { locale } = req.body;
  if (locale !== 'zh' && locale !== 'en') {
    return res.status(400).json({ error: 'Invalid locale. Use zh or en.' });
  }
  currentLocale = locale;
  res.json({ locale: currentLocale });
});