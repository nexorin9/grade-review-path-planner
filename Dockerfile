# Dockerfile - 等级评审路径图可视化系统

FROM node:20-alpine

# 设置工作目录
WORKDIR /app

# 复制 package 文件
COPY package*.json ./

# 安装依赖
RUN npm ci --only=production

# 复制构建产物
COPY dist/ ./dist/
COPY templates/ ./templates/
COPY locales/ ./locales/
COPY data/ ./data/

# 复制配置文件
COPY .gitignore .
COPY .env.example .

# 暴露端口
EXPOSE 3000

# 启动命令
CMD ["node", "dist/index.js"]

# 环境变量
ENV NODE_ENV=production
ENV PORT=3000