import { api } from "../api";

interface ListsOptions {
  json?: boolean;
}

export async function listsCommand(options: ListsOptions): Promise<void> {
  try {
    const projects = await api.listProjects();

    if (options.json) {
      console.log(JSON.stringify(projects, null, 2));
      return;
    }

    const activeProjects = projects.filter((p) => !p.closed);
    const closedProjects = projects.filter((p) => p.closed);

    console.log(`\n📁 项目列表:\n`);
    console.log(`活跃项目 (${activeProjects.length}):`);
    for (const p of activeProjects) {
      const color = p.color ? ` (${p.color})` : "";
      console.log(`  • ${p.name}${color}`);
    }

    if (closedProjects.length > 0) {
      console.log(`\n已归档 (${closedProjects.length}):`);
      for (const p of closedProjects) {
        console.log(`  • ${p.name} [已归档]`);
      }
    }
    console.log("");
  } catch (error) {
    console.error(`❌ 错误: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
