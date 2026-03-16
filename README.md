# Dida365 CLI

滴答清单 (Dida365) 的命令行工具，**专为中文用户优化**。

## 特性

- ✅ **原生支持** dida365.com（中文滴答清单）
- ✅ **Node.js 原生支持**，无需 Bun
- ✅ 查看/创建/完成任务
- ✅ 设置优先级和截止日期
- ✅ 项目管理
- ✅ 自动限流重试
- ✅ 中文错误提示

## 安装

```bash
# 克隆仓库
git clone https://github.com/royxu/dida365-cli.git
cd dida365-cli

# 安装依赖
npm install
```

## 快速开始

### 1. 注册开发者应用

1. 访问 [滴答清单开发者中心](https://developer.dida365.com/manage)
2. 创建新应用
3. 设置回调 URI: `http://localhost:8080`
4. 获取 Client ID 和 Client Secret

### 2. 认证

```bash
npx tsx scripts/dida.ts auth --client-id YOUR_ID --client-secret YOUR_SECRET
```

### 3. 使用

```bash
# 查看收集箱
npx tsx scripts/dida.ts inbox

# 查看项目列表
npx tsx scripts/dida.ts lists

# 查看指定项目的任务
npx tsx scripts/dida.ts tasks --list "生活杂事"

# 创建任务
npx tsx scripts/dida.ts task "新任务" --list "生活杂事" --priority high --due tomorrow

# 完成任务
npx tsx scripts/dida.ts complete "任务名称"
```

## 命令参考

### `inbox` - 查看收集箱
```bash
npx tsx scripts/dida.ts inbox
npx tsx scripts/dida.ts inbox --json
```

### `lists` - 查看项目列表
```bash
npx tsx scripts/dida.ts lists
npx tsx scripts/dida.ts lists --json
```

### `tasks` - 查看任务
```bash
npx tsx scripts/dida.ts tasks                    # 所有任务
npx tsx scripts/dida.ts tasks --list "工作"      # 指定项目
npx tsx scripts/dida.ts tasks --status pending   # 待办
```

### `task` - 创建/更新任务
```bash
# 创建
npx tsx scripts/dida.ts task "标题" --list "项目名"
npx tsx scripts/dida.ts task "标题" --list "项目" --content "描述" --priority high --due "2024-12-25"

# 更新
npx tsx scripts/dida.ts task "任务ID" --update --priority high
```

### `complete` - 完成任务
```bash
npx tsx scripts/dida.ts complete "任务名称"
npx tsx scripts/dida.ts complete 任务ID
```

### `auth` - 认证管理
```bash
npx tsx scripts/dida.ts auth --status
npx tsx scripts/dida.ts auth --logout
```

## 日期格式

- `today` / `今天` - 今天
- `tomorrow` / `明天` - 明天
- `in 3 days` - 3天后
- `2024-12-25` - 具体日期

## 优先级

- `none` - 无（默认）
- `low` - 低
- `medium` - 中
- `high` - 高

## 已知限制

- ❌ **无法通过 API 移动任务到其他项目**（滴答清单 API 限制）
- ✅ 但可以在 App 中手动拖拽移动

## 与原版 ticktick-cli 的区别

| 功能 | ticktick-cli | dida365-cli |
|------|-------------|-------------|
| 支持平台 | ticktick.com | **dida365.com** |
| Node.js | 需修改 | **原生支持** |
| 中文优化 | 一般 | **专为中文优化** |
| 错误提示 | 英文 | **中文** |

## 作为 OpenClaw Skill 使用

```bash
# 安装 skill
clawhub install dida365-cli

# 使用
使用 dida365-cli skill 查看收集箱
```

## License

MIT

## 致谢

基于 [ticktick-cli](https://github.com/ManuelHettich/ticktick-cli) 重构，专为中文滴答清单优化。
