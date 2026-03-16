import {
  setupCredentials,
  authenticate,
  checkAuth,
  logout,
} from "../auth";

interface AuthOptions {
  clientId?: string;
  clientSecret?: string;
  status?: boolean;
  logout?: boolean;
}

export async function authCommand(options: AuthOptions): Promise<void> {
  try {
    if (options.logout) {
      await logout();
      return;
    }

    if (options.status) {
      const isAuthed = await checkAuth();
      if (isAuthed) {
        console.log("✅ 已认证到滴答清单");
      } else {
        console.log("❌ 未认证");
      }
      return;
    }

    if (options.clientId && options.clientSecret) {
      await setupCredentials(options.clientId, options.clientSecret);
      await authenticate();
      return;
    }

    // 默认：尝试认证（如果已有凭证）
    await authenticate();
  } catch (error) {
    console.error(`❌ 错误: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
