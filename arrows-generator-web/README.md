# Arrows Puzzle Escape Style Generator

一个可部署到公网的图片生成网页：用户上传照片后，后端会把用户图片 + 固定参考图 + 固定 prompt 一起发送到 OpenAI Image Edit API，生成 Arrows Puzzle Escape 风格箭头图。

## 本地运行

```bash
npm install
cp .env.example .env
# 填写 OPENAI_API_KEY
npm start
```

打开 `http://localhost:3000`。

## 部署到 Render，推荐最省事

当前项目是 Express 后端 + 静态前端，直接适合部署为 Render Web Service。

1. 把整个项目上传到一个 GitHub 仓库。
2. 登录 Render，New > Web Service。
3. 连接这个 GitHub 仓库。
4. Build Command 填：`npm install`
5. Start Command 填：`npm start`
6. Environment Variables 添加：
   - `OPENAI_API_KEY`: 你的 OpenAI API Key
   - `ACCESS_CODE`: 可选，设置后网页生成时需要输入访问码，适合分享给少量用户，避免被陌生人刷接口。
7. 点击 Deploy。
8. Render 会给你一个公网 URL，把这个链接发给别人即可使用。

项目里也包含 `render.yaml`，如果你用 Render Blueprint，可以自动识别基础配置，但 API Key 仍然需要你在 Render 后台手动填写。

## 也可以部署到 Railway / Fly.io / 自己的服务器

只要支持 Node.js 20+ 的平台都可以。核心要求：

- 安装依赖：`npm install`
- 启动：`npm start`
- 设置环境变量：`OPENAI_API_KEY`
- 可选设置：`ACCESS_CODE`

## 分享前建议

公开分享会消耗你的 OpenAI API 额度。建议至少设置 `ACCESS_CODE`，只把访问码发给需要使用的人。

## 环境变量

复制 `.env.example` 到 `.env`：

```bash
OPENAI_API_KEY=sk-your-key-here
ACCESS_CODE=your-private-access-code
```

`ACCESS_CODE` 可以不填；不填时任何访问网页的人都能生成图片。
