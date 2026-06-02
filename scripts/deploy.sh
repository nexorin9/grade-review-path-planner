#!/bin/bash
# 部署脚本 - 构建并启动服务

set -e

echo "开始部署..."
echo "========================"

# 运行构建
echo "[1/3] 运行构建..."
bash scripts/build.sh

# 检查构建产物
echo "[2/3] 检查构建产物..."
if [ ! -f "dist/index.js" ]; then
    echo "错误: dist/index.js 不存在，构建可能失败"
    exit 1
fi

echo "构建产物检查通过"

# 启动服务（后台运行）
echo "[3/3] 启动服务..."
PORT=${PORT:-3000}
echo "服务将在端口 $PORT 上启动"
echo "访问地址: http://localhost:$PORT"
echo "甘特图: http://localhost:$PORT/gantt.html"
echo "仪表盘: http://localhost:$PORT/dashboard.html"
echo ""
echo "使用 'npm start' 手动启动，或 'npm run dev' 开发模式"

echo "========================"
echo "部署准备完成！"