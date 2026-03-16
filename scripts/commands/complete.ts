import { api } from "../api";

interface CompleteOptions {
  list?: string;
}

// 检查是否是24位十六进制ID
function isTaskId(str: string): boolean {
  return /^[a-f0-9]{24}$/i.test(str);
}

export async function completeCommand(
  name: string,
  options: CompleteOptions
): Promise<void> {
  try {
    let found: { task: { id: string; title: string }; projectId: string } | undefined;

    if (isTaskId(name) && !options.list) {
      found = await api.findTaskById(name);
    } else {
      found = await api.findTaskByTitle(name, options.list);
    }

    if (!found) {
      console.error(`❌ 未找到任务: ${name}`);
      process.exit(1);
    }

    await api.completeTask(found.projectId, found.task.id);
    console.log(`✅ 已完成: "${found.task.title}"`);
  } catch (error) {
    console.error(`❌ 错误: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
