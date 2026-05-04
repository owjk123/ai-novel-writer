#!/bin/bash
# GitHub 部署脚本

# 配置（请修改这些值）
GITHUB_TOKEN="YOUR_GITHUB_TOKEN"
GITHUB_USERNAME="owjk123"
REPO_NAME="ai-novel-writer"

echo "🚀 开始部署 AI小说生成器 到 GitHub..."

# 1. 创建 GitHub 仓库
echo "📦 创建 GitHub 仓库..."
curl -X POST \
  -H "Authorization: token $GITHUB_TOKEN" \
  -H "Accept: application/vnd.github.v3+json" \
  https://api.github.com/user/repos \
  -d "{\"name\":\"$REPO_NAME\",\"description\":\"AI小说生成器 - 支持Grok 4.3\",\"public\":true}"

echo ""
echo "✅ 仓库创建成功！"
echo ""

# 2. 初始化本地 Git 仓库
echo "🔧 初始化本地仓库..."
cd ai-novel-writer
git init
git add .
git commit -m "Initial commit: AI小说生成器"

# 3. 添加远程仓库
git remote add origin https://$GITHUB_TOKEN@github.com/$GITHUB_USERNAME/$REPO_NAME.git

# 4. 推送代码
echo "📤 推送代码到 GitHub..."
git branch -M main
git push -u origin main

echo ""
echo "🎉 代码推送成功！"
echo ""

# 5. 启用 GitHub Pages
echo "⚙️ 启用 GitHub Pages..."
sleep 3
curl -X POST \
  -H "Authorization: token $GITHUB_TOKEN" \
  -H "Accept: application/vnd.github.v3+json" \
  -H "Content-Type: application/json" \
  https://api.github.com/repos/$GITHUB_USERNAME/$REPO_NAME/pages \
  -d '{"build_type":"workflow"}'

echo ""
echo "✨ 部署完成！"
echo ""
echo "📋 后续步骤："
echo "1. 访问 https://github.com/$GITHUB_USERNAME/$REPO_NAME/settings/pages"
echo "2. 确认 Source 设置为 'GitHub Actions'"
echo "3. 等待几分钟后访问: https://$GITHUB_USERNAME.github.io/$REPO_NAME"
