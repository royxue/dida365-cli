import { api } from "../api";

interface MoveOptions {
  json?: boolean;
}

/**
 * 移动任务（通过删除+重建模拟）
 * 注意：这会丢失创建时间、完成时间等元数据
 */
export async function moveCommand(
  taskIdOrName: string,
  targetProjectName: string,
  options: MoveOptions
): Promise<void> {
  try {
    // 1. 查找原任务
    let oldTask: any;
    let oldProjectId: string;
    
    const isId = /^[a-f0-9]{24}$/i.test(taskIdOrName);
    
    // 先尝试常规查找
    const found = isId 
      ? await api.findTaskById(taskIdOrName)
      : await api.findTaskByTitle(taskIdOrName);
    
    if (found) {
      oldTask = found.task;
      oldProjectId = found.projectId;
    } else {
      // 后备：从收件箱查找
      console.log("从项目中未找到，尝试从收件箱查找...");
      const inboxData = await api.getInboxData();
      const inboxTask = isId
        ? inboxData.tasks.find((t) => t.id === taskIdOrName)
        : inboxData.tasks.find((t) => t.title.toLowerCase() === taskIdOrName.toLowerCase());
      
      if (!inboxTask) {
        console.error(`❌ 未找到任务: ${taskIdOrName}`);
        process.exit(1);
      }
      
      oldTask = inboxTask;
      oldProjectId = inboxTask.projectId;
    }

    // 2. 查找目标项目
    const targetProject = await api.findProjectByName(targetProjectName);
    if (!targetProject) {
      console.error(`❌ 未找到项目: ${targetProjectName}`);
      process.exit(1);
    }

    // 检查是否已经在目标项目
    if (oldProjectId === targetProject.id) {
      console.log(`⚠️  任务 "${oldTask.title}" 已经在项目 "${targetProjectName}" 中`);
      return;
    }

    console.log(`\n📦 移动任务: "${oldTask.title}"`);
    console.log(`   从: ${oldProjectId}`);
    console.log(`   到: ${targetProject.name}\n`);

    // 3. 在新项目创建相同任务
    console.log("📝 在新项目创建任务...");
    const newTask = await api.createTask({
      title: oldTask.title,
      projectId: targetProject.id,
      content: oldTask.content,
      priority: oldTask.priority,
      dueDate: oldTask.dueDate,
      startDate: oldTask.startDate,
      isAllDay: oldTask.isAllDay,
      tags: oldTask.tags,
    });

    console.log(`   ✅ 新任务创建: ${newTask.id}`);

    // 4. 如果原任务已完成，标记新任务也完成
    if (oldTask.status === 2) {
      console.log("✅ 标记新任务为已完成...");
      await api.completeTask(targetProject.id, newTask.id);
    }

    // 5. 删除原任务
    console.log("🗑️  删除原任务...");
    await api.deleteTask(oldProjectId, oldTask.id);

    if (options.json) {
      console.log(JSON.stringify({
        success: true,
        oldTask: { id: oldTask.id, title: oldTask.title },
        newTask: { id: newTask.id, title: newTask.title },
        fromProject: oldProjectId,
        toProject: targetProject.name,
      }, null, 2));
      return;
    }

    console.log(`\n✅ 任务已移动到 "${targetProject.name}"`);
    console.log(`   新任务ID: ${newTask.id}`);
    console.log(`\n⚠️  注意：此操作通过"删除+重建"实现，以下数据已丢失：`);
    console.log(`   - 原任务创建时间`);
    console.log(`   - 任务历史记录`);
    console.log(`   - 评论和附件（如有）`);
    console.log("");

  } catch (error) {
    console.error(`❌ 错误: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
