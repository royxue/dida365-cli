/**
 * Dida365 CLI 主入口
 * 滴答清单命令行工具
 */

import { Command } from "commander";
import { inboxCommand } from "./commands/inbox.ts";
import { listsCommand } from "./commands/lists.ts";
import { tasksCommand } from "./commands/tasks.ts";
import { taskCreateCommand, taskUpdateCommand } from "./commands/task.ts";
import { completeCommand } from "./commands/complete.ts";
import { moveCommand } from "./commands/move.ts";
import { authCommand } from "./commands/auth.ts";

const program = new Command();

program
  .name("dida")
  .description("滴答清单 (Dida365) CLI 工具")
  .version("1.0.0");

// Inbox 命令
program
  .command("inbox")
  .description("查看收集箱任务")
  .option("--json", "JSON 格式输出")
  .action(inboxCommand);

// Lists 命令
program
  .command("lists")
  .description("查看项目列表")
  .option("--json", "JSON 格式输出")
  .action(listsCommand);

// Tasks 命令
program
  .command("tasks")
  .description("查看任务")
  .option("--list <name>", "指定项目")
  .option("--status <status>", "筛选状态 (pending/completed)")
  .option("--json", "JSON 格式输出")
  .action(tasksCommand);

// Task 命令（创建/更新）
program
  .command("task <title>")
  .description("创建或更新任务")
  .option("--update", "更新现有任务")
  .option("--list <name>", "项目名（创建时必需）")
  .option("--content <content>", "任务描述")
  .option("--priority <priority>", "优先级 (none/low/medium/high)")
  .option("--due <date>", "截止日期 (today/tomorrow/YYYY-MM-DD)")
  .option("--tag <tags...>", "标签")
  .option("--json", "JSON 格式输出")
  .action(async (title: string, options: any) => {
    if (options.update) {
      await taskUpdateCommand(title, options);
    } else {
      await taskCreateCommand(title, options);
    }
  });

// Complete 命令
program
  .command("complete <name>")
  .description("完成任务")
  .option("--list <name>", "指定项目")
  .action(completeCommand);

// Move 命令（删除+重建模拟移动）
program
  .command("move <task> <project>")
  .description("移动任务到其他项目（通过删除+重建模拟）")
  .option("--json", "JSON 格式输出")
  .action(moveCommand);

// Auth 命令
program
  .command("auth")
  .description("认证管理")
  .option("--client-id <id>", "Client ID")
  .option("--client-secret <secret>", "Client Secret")
  .option("--status", "查看认证状态")
  .option("--logout", "登出")
  .action(authCommand);

program.parse();
