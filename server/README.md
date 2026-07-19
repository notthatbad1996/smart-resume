# 生产部署的 LLM 代理(等价于开发环境的 Vite proxy)

> 浏览器直接请求 LLM API 会被 CORS 拦。本项目用相对路径 `/llm/<path>` 转发,
> 开发用 Vite proxy,生产用本脚本(Node + Express)或 Nginx / Cloudflare Worker。

## 运行

```bash
pnpm add -g tsx   # 也可用 bun/nodemon
pnpm tsx server/proxy.ts
# 启动 http://localhost:8787,前端 build 后静态文件托管在同端口
```

或用 Node 直接跑(需装 express、express-http-proxy):

```bash
pnpm add express express-http-proxy
node server/proxy.js
```

## Nginx 参考配置

```nginx
location /llm/ {
  # $http_x_baseurl 是前端 fetch 时通过自定义头传过来的真实上游
  proxy_pass $http_x_baseurl/;
  proxy_set_header Host $proxy_host;
  proxy_buffering off;            # SSE 流式响应必须关
  proxy_cache off;
  proxy_read_timeout 300s;
}
```

## Cloudflare Worker 示例

见 `server/worker.ts`。