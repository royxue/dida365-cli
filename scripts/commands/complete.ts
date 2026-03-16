import { api } from "../api";

interface CompleteOptions {
  list?: string;
}

export async function completeCommand(
  name: string,
  options: CompleteOptions
): Promise<void> {
  try {
    const isId = /^[a-f0-9]{24}$/i.test(name);
    
    let found;
    if (isId && !options.list) {
      found = await api.findTaskById(name);
    } else {
      found = await api.findTaskByTitle(name, options.list);
    }

    if (!found) {
      console.error(`❌ 未找到任务: ${name}`);
      process.exit(1);
    }

    const { task, projectId } = found;

    await api.completeTask(projectId, task.id);
    console.log(`\n✅ 已完成: "${task.title}"\n`);
  } catch (error) {
    console.error(`❌ 错误: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
