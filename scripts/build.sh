#!/bin/bash
# 构建脚本 - 编译 TypeScript 并准备部署

set -e

echo "开始构建..."
echo "========================"

# 清理旧的构建产物
echo "[1/4] 清理 dist 目录..."
rm -rf dist
mkdir dist

# TypeScript 编译
echo "[2/4] 编译 TypeScript..."
npm run build

# 复制静态文件
echo "[3/4] 复制静态资源..."
mkdir -p dist/templates
cp -r templates/*.html dist/templates/ 2>/dev/null || true
cp -r templates/*.css dist/templates/ 2>/dev/null || true
cp -r templates/*.js dist/templates/ 2>/dev/null || true

mkdir -p dist/locales
cp -r locales/*.json dist/locales/ 2>/dev/null || true

# 复制 data 示例数据
echo "[4/4] 复制示例数据..."
mkdir -p dist/data
cp -r data/*.json dist/data/ 2>/dev/null || true

# 复制 .gitignore 和环境配置示例
cp .gitignore dist/ 2>/dev/null || true
cp .env.example dist/ 2>/dev/null || true

echo "========================"
echo "构建完成！输出目录: dist/"
echo ""
echo "构建产物:"
ls -la dist/