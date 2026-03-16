import { api } from "../api";

interface InboxOptions {
  json?: boolean;
}

export async function inboxCommand(options: InboxOptions): Promise<void> {
  try {
    const inboxData = await api.getInboxData();
    const tasks = inboxData.tasks.filter((t) => t.status !== 2); // 过滤已完成的

    if (options.json) {
      console.log(JSON.stringify(tasks, null, 2));
      return;
    }

    if (tasks.length === 0) {
      console.log("📭 收集箱为空");
      return;
    }

    console.log(`\n📥 收集箱 (${tasks.length} 个任务):\n`);

    for (const task of tasks) {
      const priority = task.priority > 0 ? "!".repeat(task.priority / 2) : "";
      const due = task.dueDate
        ? ` - 截止 ${task.dueDate.split("T")[0]}`
        : "";
      console.log(`○ [${task.id.substring(0, 8)}] ${priority}${task.title}${due}`);
    }
    console.log("");
  } catch (error) {
    console.error(`❌ 错误: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
