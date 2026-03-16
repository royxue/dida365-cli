import { api, PRIORITY_MAP } from "../api";

interface TaskCreateOptions {
  list: string;
  content?: string;
  priority?: string;
  due?: string;
  tag?: string[];
  json?: boolean;
}

interface TaskUpdateOptions {
  update: boolean;
  list?: string;
  content?: string;
  priority?: string;
  due?: string;
  tag?: string[];
  json?: boolean;
}

function parseDueDate(dueStr: string): string {
  const now = new Date();
  const lowerDue = dueStr.toLowerCase();

  const toEndOfDay = (d: Date): string => {
    d.setHours(23, 59, 59, 0);
    return d.toISOString().replace("Z", "+0000");
  };

  if (lowerDue === "today" || lowerDue === "今天") {
    return toEndOfDay(now);
  }
  if (lowerDue === "tomorrow" || lowerDue === "明天") {
    now.setDate(now.getDate() + 1);
    return toEndOfDay(now);
  }
  if (lowerDue.match(/^in (\d+) days?$/i)) {
    const match = lowerDue.match(/^in (\d+) days?$/i);
    if (match) {
      now.setDate(now.getDate() + parseInt(match[1], 10));
      return toEndOfDay(now);
    }
  }

  const parsed = new Date(dueStr);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().replace("Z", "+0000");
  }

  throw new Error(`无效的日期格式: ${dueStr}。尝试 'today', 'tomorrow', 'in 3 days', 或 YYYY-MM-DD`);
}

export async function taskCreateCommand(
  title: string,
  options: TaskCreateOptions
): Promise<void> {
  try {
    if (!options.list) {
      console.error("❌ 创建任务需要指定 --list 项目名");
      process.exit(1);
    }

    const project = await api.findProjectByName(options.list);
    if (!project) {
      console.error(`❌ 未找到项目: ${options.list}`);
      process.exit(1);
    }

    const input: any = {
      title,
      projectId: project.id,
    };

    if (options.content) input.content = options.content;

    if (options.priority) {
      const priority = PRIORITY_MAP[options.priority.toLowerCase()];
      if (priority === undefined) {
        console.error(`❌ 无效的优先级: ${options.priority}。使用 none, low, medium, 或 high`);
        process.exit(1);
      }
      input.priority = priority;
    }

    if (options.due) {
      input.dueDate = parseDueDate(options.due);
    }

    if (options.tag?.length) {
      input.tags = options.tag;
    }

    const task = await api.createTask(input);

    if (options.json) {
      console.log(JSON.stringify(task, null, 2));
      return;
    }

    console.log(`✅ 任务已创建: "${task.title}"`);
    console.log(`   ID: ${task.id}`);
    console.log(`   项目: ${project.name}`);
    if (task.dueDate) {
      console.log(`   截止: ${new Date(task.dueDate).toLocaleDateString()}`);
    }
  } catch (error) {
    console.error(`❌ 错误: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}

// 检查是否是24位十六进制ID
function isTaskId(str: string): boolean {
  return /^[a-f0-9]{24}$/i.test(str);
}

export async function taskUpdateCommand(
  taskNameOrId: string,
  options: TaskUpdateOptions
): Promise<void> {
  try {
    let found: { task: { id: string; title: string }; projectId: string } | undefined;

    if (isTaskId(taskNameOrId) && !options.list) {
      found = await api.findTaskById(taskNameOrId);
    } else {
      found = await api.findTaskByTitle(taskNameOrId, options.list);
    }

    if (!found) {
      console.error(`❌ 未找到任务: ${taskNameOrId}`);
      process.exit(1);
    }

    const { task, projectId } = found;

    const input: any = {
      id: task.id,
      projectId: projectId,
    };

    if (options.content !== undefined) input.content = options.content;

    if (options.priority) {
      const priority = PRIORITY_MAP[options.priority.toLowerCase()];
      if (priority === undefined) {
        console.error(`❌ 无效的优先级: ${options.priority}`);
        process.exit(1);
      }
      input.priority = priority;
    }

    if (options.due) {
      input.dueDate = parseDueDate(options.due);
    }

    if (options.tag?.length) {
      input.tags = options.tag;
    }

    const updated = await api.updateTask(input);

    if (options.json) {
      console.log(JSON.stringify(updated, null, 2));
      return;
    }

    console.log(`✅ 任务已更新: "${updated.title}"`);
    console.log(`   ID: ${updated.id}`);
  } catch (error) {
    console.error(`❌ 错误: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
