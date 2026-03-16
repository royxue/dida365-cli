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
        console.log("\n✅ 已认证\n");
      } else {
        console.log("\n❌ 未认证\n");
        process.exit(1);
      }
      return;
    }

    if (options.clientId && options.clientSecret) {
      await setupCredentials(options.clientId, options.clientSecret);
      await authenticate();
      return;
    }

    console.log("\n用法:");
    console.log("  首次认证: npx tsx scripts/dida.ts auth --client-id <ID> --client-secret <SECRET>");
    console.log("  查看状态: npx tsx scripts/dida.ts auth --status");
    console.log("  登出:     npx tsx scripts/dida.ts auth --logout\n");
  } catch (error) {
    console.error(`❌ 错误: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
