import { api } from "../api";
import { PRIORITY_REVERSE } from "../api";

interface TasksOptions {
  list?: string;
  status?: string;
  json?: boolean;
}

export async function tasksCommand(options: TasksOptions): Promise<void> {
  try {
    let tasks: any[] = [];
    let projectName = "所有项目";

    if (options.list) {
      const project = await api.findProjectByName(options.list);
      if (!project) {
        console.error(`❌ 未找到项目: ${options.list}`);
        process.exit(1);
      }
      const data = await api.getProjectData(project.id);
      tasks = data.tasks || [];
      projectName = project.name;
    } else {
      const projects = await api.listProjects();
      for (const project of projects) {
        try {
          const data = await api.getProjectData(project.id);
          tasks.push(...(data.tasks || []).map((t) => ({ ...t, projectName: project.name })));
        } catch {
          continue;
        }
      }
    }

    // 筛选状态
    if (options.status === "pending") {
      tasks = tasks.filter((t) => t.status !== 2);
    } else if (options.status === "completed") {
      tasks = tasks.filter((t) => t.status === 2);
    }

    if (options.json) {
      console.log(JSON.stringify(tasks, null, 2));
      return;
    }

    if (tasks.length === 0) {
      console.log("📭 没有找到任务");
      return;
    }

    console.log(`\n📝 ${projectName} (${tasks.length} 个任务):\n`);

    for (const task of tasks) {
      const status = task.status === 2 ? "✓" : "○";
      const priority = task.priority > 0 ? "!".repeat(task.priority / 2) : "";
      const due = task.dueDate ? ` - 截止 ${task.dueDate.split("T")[0]}` : "";
      const projectLabel = task.projectName ? ` (${task.projectName})` : "";
      console.log(`${status} [${task.id.substring(0, 8)}] ${priority}${task.title}${due}${projectLabel}`);
    }
    console.log("");
  } catch (error) {
    console.error(`❌ 错误: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
