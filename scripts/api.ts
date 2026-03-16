/**
 * Dida365 API 客户端
 * 基于 TickTick Open API v1，针对 dida365.com 优化
 */

import { getValidToken, loadConfigSync } from "./auth.ts";

const API_BASE = "https://api.dida365.com/open/v1";

// ==================== Types ====================

export interface Project {
  id: string;
  name: string;
  color?: string;
  sortOrder?: number;
  closed?: boolean;
  groupId?: string;
  viewMode?: string;
  permission?: string;
  kind?: string;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  content?: string;
  desc?: string;
  priority: number;
  status: number; // 0: normal, 1: completed
  dueDate?: string;
  startDate?: string;
  isAllDay?: boolean;
  timeZone?: string;
  reminders?: string[];
  tags?: string[];
  items?: ChecklistItem[];
  sortOrder?: number;
  completedTime?: string;
  etag?: string;
  kind?: string;
  modifiedTime?: string;
}

export interface ChecklistItem {
  id: string;
  title: string;
  status: number;
  sortOrder: number;
}

export interface ProjectData {
  project: Project;
  tasks: Task[];
}

export interface CreateTaskInput {
  title: string;
  projectId: string;
  content?: string;
  priority?: number;
  dueDate?: string;
  startDate?: string;
  isAllDay?: boolean;
  tags?: string[];
}

export interface UpdateTaskInput {
  id: string;
  projectId: string;
  title?: string;
  content?: string;
  priority?: number;
  status?: number;
  dueDate?: string;
  startDate?: string;
  isAllDay?: boolean;
  tags?: string[];
}

// ==================== Priority Map ====================

export const PRIORITY_MAP: Record<string, number> = {
  none: 0,
  low: 1,
  medium: 3,
  high: 5,
};

export const PRIORITY_REVERSE: Record<number, string> = {
  0: "无",
  1: "低",
  3: "中",
  5: "高",
};

// ==================== API Client ====================

class Dida365API {
  private static readonly RETRY_DELAYS = [5000, 15000, 30000, 60000];
  private static readonly MAX_RETRIES = 4;

  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    retryCount = 0
  ): Promise<T> {
    const token = await getValidToken();

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();

      // 处理限流错误
      if (response.status === 500 && errorText.includes("exceed_query_limit")) {
        if (retryCount < Dida365API.MAX_RETRIES) {
          const waitMs = Dida365API.RETRY_DELAYS[retryCount];
          console.error(
            `请求过于频繁，等待 ${waitMs / 1000}秒后重试 (${retryCount + 1}/${Dida365API.MAX_RETRIES})...`
          );
          await new Promise((r) => setTimeout(r, waitMs));
          return this.request(endpoint, options, retryCount + 1);
        }
        throw new Error("请求频率超限，请稍后再试");
      }

      if (response.status === 401) {
        throw new Error("认证已过期，请重新运行: npx tsx scripts/dida.ts auth");
      }
      if (response.status === 404) {
        throw new Error(`未找到: ${endpoint}`);
      }
      if (response.status === 429) {
        if (retryCount < Dida365API.MAX_RETRIES) {
          const waitMs = Dida365API.RETRY_DELAYS[retryCount];
          console.error(
            `请求过于频繁 (429)，等待 ${waitMs / 1000}秒后重试...`
          );
          await new Promise((r) => setTimeout(r, waitMs));
          return this.request(endpoint, options, retryCount + 1);
        }
        throw new Error("请求频率超限，请稍后再试");
      }
      throw new Error(`API 错误 ${response.status}: ${errorText || response.statusText}`);
    }

    const text = await response.text();
    if (!text) {
      return {} as T;
    }

    return JSON.parse(text);
  }

  // ==================== Projects ====================

  async listProjects(): Promise<Project[]> {
    return this.request<Project[]>("/project");
  }

  async createProject(input: { name: string; color?: string }): Promise<Project> {
    return this.request<Project>("/project", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async updateProject(input: { id: string; name?: string; color?: string }): Promise<Project> {
    return this.request<Project>(`/project/${input.id}`, {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async getProjectData(projectId: string): Promise<ProjectData> {
    return this.request<ProjectData>(`/project/${projectId}/data`);
  }

  async getInboxData(): Promise<ProjectData> {
    // 尝试通过 inbox endpoint 获取
    try {
      return this.request<ProjectData>("/project/inbox/data");
    } catch {
      // 回退：从项目列表中找到 Inbox
      const projects = await this.listProjects();
      const inbox = projects.find(
        (p) => p.name.toLowerCase() === "收集箱" || p.kind === "INBOX"
      );
      if (!inbox) {
        throw new Error("找不到收集箱");
      }
      return this.getProjectData(inbox.id);
    }
  }

  // ==================== Tasks ====================

  async createTask(input: CreateTaskInput): Promise<Task> {
    return this.request<Task>("/task", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async updateTask(input: UpdateTaskInput): Promise<Task> {
    return this.request<Task>(`/task/${input.id}`, {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async completeTask(projectId: string, taskId: string): Promise<void> {
    await this.request<void>(`/project/${projectId}/task/${taskId}/complete`, {
      method: "POST",
    });
  }

  async deleteTask(projectId: string, taskId: string): Promise<void> {
    await this.request<void>(`/project/${projectId}/task/${taskId}`, {
      method: "DELETE",
    });
  }

  // ==================== Utility ====================

  async findProjectByName(name: string): Promise<Project | undefined> {
    const projects = await this.listProjects();
    const lowerName = name.toLowerCase();
    return projects.find(
      (p) => p.name.toLowerCase() === lowerName || p.id === name
    );
  }

  async findTaskById(taskId: string): Promise<{ task: Task; projectId: string } | undefined> {
    const projects = await this.listProjects();

    for (const project of projects) {
      try {
        const data = await this.getProjectData(project.id);
        const task = data.tasks?.find((t) => t.id === taskId);
        if (task) {
          return { task, projectId: project.id };
        }
      } catch {
        continue;
      }
    }
    return undefined;
  }

  async findTaskByTitle(
    title: string,
    projectId?: string
  ): Promise<{ task: Task; projectId: string } | undefined> {
    const projects = await this.listProjects();
    const searchProjects = projectId
      ? projects.filter((p) => p.id === projectId || p.name.toLowerCase() === projectId.toLowerCase())
      : projects;

    for (const project of searchProjects) {
      try {
        const data = await this.getProjectData(project.id);
        const task = data.tasks?.find(
          (t) => t.title.toLowerCase() === title.toLowerCase() || t.id === title
        );
        if (task) {
          return { task, projectId: project.id };
        }
      } catch {
        continue;
      }
    }
    return undefined;
  }
}

export const api = new Dida365API();
