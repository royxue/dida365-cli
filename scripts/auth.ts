/**
 * Dida365 认证模块
 */

import { createServer } from "http";
import { homedir } from "os";
import { join } from "path";
import { chmod, mkdir, readFile, writeFile } from "fs/promises";
import { readFileSync } from "fs";
import { randomBytes } from "crypto";
import { existsSync } from "fs";
import open from "open";

const CONFIG_DIR = join(homedir(), ".clawdbot", "credentials", "dida365-cli");
const CONFIG_FILE = join(CONFIG_DIR, "config.json");

const OAUTH_BASE = "https://dida365.com/oauth";
const DEFAULT_REDIRECT_PORT = 8080;
const DEFAULT_REDIRECT_URI = `http://localhost:${DEFAULT_REDIRECT_PORT}`;

// ==================== Types ====================

export interface Dida365Config {
  clientId: string;
  clientSecret: string;
  accessToken?: string;
  refreshToken?: string;
  tokenExpiry?: number;
  redirectUri?: string;
}

// ==================== Helpers ====================

function generateState(): string {
  return `dida365-cli-${randomBytes(16).toString("hex")}`;
}

export async function ensureConfigDir(): Promise<void> {
  if (!existsSync(CONFIG_DIR)) {
    await mkdir(CONFIG_DIR, { recursive: true, mode: 0o700 });
  }
}

export async function loadConfig(): Promise<Dida365Config | null> {
  try {
    const data = await readFile(CONFIG_FILE, "utf-8");
    return JSON.parse(data);
  } catch {
    return null;
  }
}

export function loadConfigSync(): Dida365Config | null {
  try {
    const data = readFileSync(CONFIG_FILE, "utf-8");
    return JSON.parse(data);
  } catch {
    return null;
  }
}

export async function saveConfig(config: Dida365Config): Promise<void> {
  await ensureConfigDir();
  await writeFile(CONFIG_FILE, JSON.stringify(config, null, 2), { mode: 0o600 });
  await chmod(CONFIG_DIR, 0o700).catch(() => {});
  await chmod(CONFIG_FILE, 0o600).catch(() => {});
}

// ==================== Token Management ====================

export async function getValidToken(): Promise<string> {
  const config = await loadConfig();
  if (!config) {
    throw new Error("未认证。请先运行: npx tsx scripts/dida.ts auth --client-id <ID> --client-secret <SECRET>");
  }

  if (!config.accessToken) {
    throw new Error("未找到访问令牌。请先认证。");
  }

  // 检查令牌是否过期（预留5分钟缓冲）
  if (config.tokenExpiry && Date.now() > config.tokenExpiry - 300000) {
    if (config.refreshToken) {
      return await refreshAccessToken(config);
    }
    console.warn("令牌可能已过期但没有刷新令牌，尝试使用现有令牌...");
    return config.accessToken;
  }

  return config.accessToken;
}

async function refreshAccessToken(config: Dida365Config): Promise<string> {
  const credentials = Buffer.from(
    `${config.clientId}:${config.clientSecret}`
  ).toString("base64");

  const response = await fetch(`${OAUTH_BASE}/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: config.refreshToken!,
    }),
  });

  if (!response.ok) {
    throw new Error(`刷新令牌失败: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();

  config.accessToken = data.access_token;
  if (data.refresh_token) {
    config.refreshToken = data.refresh_token;
  }
  config.tokenExpiry = Date.now() + data.expires_in * 1000;

  await saveConfig(config);
  return config.accessToken;
}

// ==================== Authentication Flow ====================

export async function setupCredentials(
  clientId: string,
  clientSecret: string
): Promise<void> {
  const config = (await loadConfig()) || ({} as Dida365Config);
  config.clientId = clientId;
  config.clientSecret = clientSecret;
  config.redirectUri = DEFAULT_REDIRECT_URI;
  await saveConfig(config);
  console.log("✓ 凭证已保存");
}

export async function authenticate(): Promise<void> {
  const config = await loadConfig();
  if (!config || !config.clientId || !config.clientSecret) {
    throw new Error(
      "未找到凭证。请先运行: npx tsx scripts/dida.ts auth --client-id <ID> --client-secret <SECRET>"
    );
  }

  const redirectUri = config.redirectUri || DEFAULT_REDIRECT_URI;
  const port = new URL(redirectUri).port || DEFAULT_REDIRECT_PORT;
  const state = generateState();

  // 创建一次性本地服务器处理 OAuth 回调
  const authCode = await new Promise<string>((resolve, reject) => {
    const server = createServer((req, res) => {
      const url = new URL(req.url!, `http://localhost:${port}`);

      if (url.pathname === "/") {
        const code = url.searchParams.get("code");
        const error = url.searchParams.get("error");
        const returnedState = url.searchParams.get("state");

        if (!returnedState || returnedState !== state) {
          res.writeHead(400, { "Content-Type": "text/html" });
          res.end(
            "<html><body><h1>认证失败</h1><p>无效的 OAuth 状态。</p></body></html>"
          );
          server.close();
          reject(new Error("无效的 OAuth 状态"));
          return;
        }

        if (error) {
          res.writeHead(400, { "Content-Type": "text/html" });
          res.end(
            `<html><body><h1>认证失败</h1><p>错误: ${error}</p></body></html>`
          );
          server.close();
          reject(new Error(`OAuth 错误: ${error}`));
          return;
        }

        if (code) {
          res.writeHead(200, { "Content-Type": "text/html" });
          res.end(
            "<html><body><h1>✅ 认证成功！</h1><p>可以关闭此窗口并返回终端。</p></body></html>"
          );
          server.close();
          resolve(code);
          return;
        }
      }

      res.writeHead(404);
      res.end("未找到");
    });

    server.listen(port, "127.0.0.1", () => {
      const authUrl = `${OAUTH_BASE}/authorize?scope=tasks:read%20tasks:write&client_id=${encodeURIComponent(config.clientId)}&state=${encodeURIComponent(state)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code`;

      console.log("\n正在打开浏览器进行认证...");
      console.log(`如果浏览器未自动打开，请访问:\n${authUrl}\n`);

      open(authUrl).catch(() => {
        console.log("无法自动打开浏览器，请手动访问上述 URL");
      });
    });

    // 5 分钟超时
    setTimeout(() => {
      server.close();
      reject(new Error("认证超时，请重试"));
    }, 300000);
  });

  // 用 code 换取令牌
  const credentials = Buffer.from(
    `${config.clientId}:${config.clientSecret}`
  ).toString("base64");

  const tokenResponse = await fetch(`${OAUTH_BASE}/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code: authCode,
      redirect_uri: redirectUri,
    }),
  });

  if (!tokenResponse.ok) {
    const errorText = await tokenResponse.text();
    throw new Error(`换取令牌失败: ${tokenResponse.status} - ${errorText}`);
  }

  const tokenData = await tokenResponse.json();

  config.accessToken = tokenData.access_token;
  config.refreshToken = tokenData.refresh_token;
  config.tokenExpiry = Date.now() + tokenData.expires_in * 1000;

  await saveConfig(config);
  console.log("\n✅ 认证成功！令牌已保存。");
  console.log(`令牌过期时间: ${new Date(config.tokenExpiry).toLocaleString()}`);
}

export async function checkAuth(): Promise<boolean> {
  try {
    await getValidToken();
    return true;
  } catch {
    return false;
  }
}

export async function logout(): Promise<void> {
  const config = await loadConfig();
  if (config) {
    delete config.accessToken;
    delete config.refreshToken;
    delete config.tokenExpiry;
    await saveConfig(config);
    console.log("✓ 已登出");
  } else {
    console.log("未登录");
  }
}
