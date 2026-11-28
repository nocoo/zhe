const NOT_FOUND_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>404 - 页面未找到</title>
  <style>
    :root { color-scheme: light dark; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #fafafa;
      color: #52525b;
    }
    @media (prefers-color-scheme: dark) {
      body { background: #141416; color: #a1a1aa; }
      a:hover { color: #fafafa; }
    }
    h1 {
      font-size: 18vw;
      line-height: 1;
      font-weight: 300;
      letter-spacing: -0.025em;
      user-select: none;
    }
    a {
      margin-top: 1.5rem;
      font-size: 0.875rem;
      color: inherit;
      text-decoration: underline;
      text-underline-offset: 4px;
      transition: color 0.15s ease;
    }
    a:hover { color: #09090b; }
  </style>
</head>
<body>
  <h1>404</h1>
  <a href="/">返回首页</a>
</body>
</html>`;

export function createNotFoundResponse(): Response {
  return new Response(NOT_FOUND_HTML, {
    status: 404,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "max-age=60",
    },
  });
}
