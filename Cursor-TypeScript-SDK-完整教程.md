# Cursor TypeScript SDK（`@cursor/sdk`）完整教程

> **文档来源**：[Cursor 官方文档 · TypeScript SDK](https://cursor.com/cn/docs/sdk/typescript)  
> **教程目标**：把官方参考文档拆成「先懂原理 → 再写代码 → 最后查表」的阅读顺序，用日常语言解释每一个概念；文末保留配置项与类型速查。

---

## 1. 这篇教程适合你吗？

如果你符合下面任意一条，可以继续读：

- 想在 **Node.js / TypeScript 脚本**、**CI/CD**、**后台服务** 里调用 Cursor 的智能体（Agent），而不是只在 IDE 里点按钮。
- 希望 **同一套代码** 既能跑「本地对着当前仓库改文件」，也能跑「云端克隆 GitHub 仓库、甚至自动开 PR」。
- 需要 **流式输出**（边生成边看）、**多轮对话**、**取消任务**、**事后查询某次运行的状态**。

**SDK 能做什么（一句话）**：`@cursor/sdk` 让你在自有程序里「遥控」与 Cursor IDE / CLI / Web 里 **同一套** Agent 运行时。

---

## 2. 开始前必须知道的：公开测试版

官方明确说明：**TypeScript SDK 仍处于公开测试阶段，正式发布前 API 可能变化。**

实际建议：

- 升级 `@cursor/sdk` 后优先跑一遍集成测试或脚本冒烟。
- 不要把「内部字段结构」写死在业务逻辑里（尤其是工具调用的 `args` / `result`，见后文「稳定性说明」）。

---

## 3. 用一个比喻理解三大概念

把 SDK 想成「雇一个远程员工」：

| 概念 | 通俗理解 | 技术含义 |
|------|----------|----------|
| **智能体（Agent）** | 员工的人事档案 + 工位 + 对话记忆 | **持久化容器**：保存上下文、工作区配置、设置；可以连续多轮交代任务。 |
| **Run** | 其中「一件事」从交代到做完的全过程 | **单次用户提示** 对应的一次执行：有自己的状态、流、结果、可取消。 |
| **SDKMessage** | 这件事进行中的「现场直播弹幕」 | **标准化流事件**：不管本地还是云端，事件种类一致，便于写通用处理代码。 |

记住：**多轮对话** 是「同一个 Agent、多次 Run」；**每一次 Run** 处理的是「当时那一句提示词」。

---

## 4. 三种运行时：本地 / 云端托管 / 云端自托管

SDK 用 **同一套 TypeScript 接口** 屏蔽了运行位置；你要做的是在 `Agent.create({ ... })` 里选 `local` 或 `cloud`。

| 运行时 | 它在干什么 | 典型使用场景 |
|--------|------------|----------------|
| **本地** | Agent 在你的 Node 进程关联的环境里跑，**直接读你磁盘上的工作区** | 本机开发脚本、已有 checkout 的 CI 检查、需要极低延迟地读写当前仓库 |
| **云端（Cursor 托管 VM）** | 在隔离虚拟机里跑，**会克隆你的 GitHub 仓库** | 调用方本地没有仓库、要并行很多任务、或希望 **断线后任务仍继续** |
| **云端（自托管用量池）** | 形态类似云端，但 VM 在你自己的池子里跑 | 与托管云端类似，但 **代码、密钥、构建产物必须留在你的环境** 时的合规需求 |

**认证**：三种方式都用同一个 **`CURSOR_API_KEY`**（或在代码里传 `apiKey`）。

**与 REST 的关系**：若你需要非 TypeScript 客户端或 HTTP 集成，另见官方 [Cloud Agents API](https://cursor.com/docs/cloud-agent/api/endpoints.md)。

---

## 5. 身份验证：密钥从哪来？

创建 Agent 之前，务必配置密钥（环境变量或参数二选一）：

```bash
export CURSOR_API_KEY="your-key"
```

支持的密钥类型（官方说明）：

- **用户 API 密钥**：[Cursor Dashboard → Integrations](https://cursor.com/dashboard/integrations)
- **服务账户 API 密钥**：团队设置中的服务账户（适合自动化、非人类用户）
- **不支持**：团队 Admin API 密钥（当前版本）

---

## 6. 用量与计费：钱从哪扣？

SDK 触发的运行与 **IDE、Cloud Agents** 使用 **同一套**：

- 定价与请求用量池规则一致  
- 隐私模式规则一致  
- 团队 **用量仪表盘** 中会显示为 **SDK** 来源：[用量仪表盘](https://cursor.com/dashboard/usage)

---

## 7. 安装

```bash
npm install @cursor/sdk
```

建议使用与项目一致的 TypeScript / Node 版本；若官方文档有最低版本要求，以文档为准。

---

## 8. 最快上手：本地 Agent + 打印流事件

下面这段代码做三件事：创建本地 Agent → 发一句提示词 → 把流里的事件全部打印出来。

```typescript
import { Agent } from "@cursor/sdk";

const agent = await Agent.create({
  apiKey: process.env.CURSOR_API_KEY!,
  model: { id: "composer-2" },
  local: { cwd: process.cwd() },
});

const run = await agent.send("Summarize what this repository does");

for await (const event of run.stream()) {
  console.log(event);
}
```

**怎么读这些事件**：每个事件都是带 `type` 字段的联合类型（ discriminated union ），官方称为 **`SDKMessage`**。下文「流式事件」一节按类型拆解。

**一次性写法**：如果你不需要多轮、也不想管释放，可以用 `Agent.prompt()`（见 §10）。

---

## 9. 创建智能体：`Agent.create`

签名：

```typescript
function Agent.create(options: AgentOptions): Promise<SDKAgent>;
```

### 9.1 选本地还是云端

**本地示例**（`local.cwd` 指向仓库根目录）：

```typescript
const agent = await Agent.create({
  apiKey: process.env.CURSOR_API_KEY!,
  model: { id: "composer-2" },
  local: { cwd: "/path/to/repo" },
});
```

**云端示例**（`cloud.repos` 告诉云端去克隆哪个仓库；可选自动开 PR）：

```typescript
const agent = await Agent.create({
  apiKey: process.env.CURSOR_API_KEY!,
  model: { id: "composer-2" },
  cloud: {
    repos: [{ url: "https://github.com/your-org/your-repo", startingRef: "main" }],
    autoCreatePR: true,
  },
});
```

### 9.2 `agentId` 长什么样？

创建成功后 **`agent.agentId` 立即可用**：

- **本地**：`agent-<uuid>`
- **云端**：`bc-<uuid>`

**UI 里为什么看不到某些云端 Agent？**  
通过 SDK 启动的云端 Agent 默认会从列表里过滤掉。若在 Cursor Web 或桌面客户端查看，请使用 **Filter → Source → SDK**。

### 9.3 云端「会话级环境变量」`cloud.envVars`

适用场景：某次云端运行需要 **短期凭证**，且 **只应存在于该 Agent 生命周期内**。

```typescript
const agent = await Agent.create({
  apiKey: process.env.CURSOR_API_KEY!,
  cloud: {
    repos: [{ url: "https://github.com/your-org/your-repo" }],
    envVars: {
      STAGING_API_TOKEN: process.env.STAGING_API_TOKEN!,
    },
  },
});
```

官方约束（务必遵守）：

- 这些值会 **静态加密存储**，注入云端 shell，并随 Agent **一并删除**。
- **`envVars` 不能与调用方自定义的 `agentId` 同时使用**：不要传 `agentId`，用服务端生成的 `agent.agentId`。
- **变量名不能以 `CURSOR_` 开头**。

### 9.4 模型参数 `model.params`

不同模型支持不同参数（例如 thinking 档位、Max Mode 等）。不要猜参数名，先用 `Cursor.models.list()`（见 §18）查你账号下可用项。

示例：

```typescript
const agent = await Agent.create({
  apiKey: process.env.CURSOR_API_KEY!,
  model: {
    id: "composer-2",
    params: [{ id: "thinking", value: "high" }],
  },
  local: { cwd: process.cwd() },
});
```

---

## 10. 智能体句柄 `SDKAgent`：你能调用哪些方法？

`Agent.create()` 与 `Agent.resume()` 都返回 `SDKAgent`：

| 成员 | 作用 |
|------|------|
| `agentId` | 稳定 ID：本地 `agent-…`，云端 `bc-…` |
| `model` | 当前模型选择；每次 **`send` 成功且带 `model` 覆盖** 后会更新；未设置过可能是 `undefined`（含恢复会话未传 model 的情况） |
| `send` | 发起一次 Run |
| `close` | 开始释放资源，**不等待**完成（触发即走） |
| `reload` | **不释放**，重新加载基于文件的配置（钩子、项目 MCP、子智能体等） |
| `[Symbol.asyncDispose]` | 异步释放；配合 `await using` 自动清理 |
| `listArtifacts` | 列出产出物（**仅云端** meaningful；本地通常为空列表） |
| `downloadArtifact` | 下载产出物（**仅云端**；本地会抛错） |

---

## 11. 一次性调用：`Agent.prompt`

适合：**脚本跑完就退出**，不需要保留会话。

```typescript
function Agent.prompt(message: string, options?: AgentOptions): Promise<RunResult>;
```

示例：

```typescript
const result = await Agent.prompt("What does the auth middleware do?", {
  apiKey: process.env.CURSOR_API_KEY!,
  model: { id: "composer-2" },
  local: { cwd: process.cwd() },
});
```

它会帮你完成：**创建 → 发送 → 等结束 → 销毁** 一条龙。

---

## 12. 发送消息：`agent.send` 与 `Run`

每次 `agent.send(...)` 返回一个 **`Run`**。

### 12.1 `Run` 上有什么？

（以下为官方接口的结构化理解，便于查字段）

- **标识与状态**：`id`、`agentId`、`status`（`running` | `finished` | `error` | `cancelled`）
- **结果摘要**：`result`（最终文本）、`model`、`durationMs`、`git`（云端时可有分支/PR 信息）
- **方法**：
  - `stream()`：异步迭代 `SDKMessage`
  - `wait()`：等到结束并返回 `RunResult`
  - `cancel()`：取消本次运行
  - `conversation()`：拿到结构化多轮视图（见 §14）
  - `supports` / `unsupportedReason`：检查某操作当前运行时是否可用
  - `onDidChangeStatus`：监听状态变化

### 12.2 流式处理：最常见的循环写法

下面演示：**打印助手文本**、**思考过程**、**工具调用状态**、**云端状态**。

```typescript
const run = await agent.send("Find the bug in src/auth.ts");

for await (const event of run.stream()) {
  switch (event.type) {
    case "assistant":
      for (const block of event.message.content) {
        if (block.type === "text") process.stdout.write(block.text);
      }
      break;
    case "thinking":
      process.stdout.write(event.text);
      break;
    case "tool_call":
      console.log(`[tool] ${event.name}: ${event.status}`);
      break;
    case "status":
      console.log(`[status] ${event.status}`);
      break;
  }
}

// 再来一轮：上下文仍然在同一个 Agent 里
const run2 = await agent.send("Fix it and add a regression test");
await run2.wait();
```

### 12.3 同时发文字和图片

```typescript
const run = await agent.send({
  text: "What's in this screenshot?",
  images: [{ data: base64Png, mimeType: "image/png" }],
});
```

### 12.4 不订阅流：直接等结果

```typescript
const result = await run.wait();

console.log(result.status); // "finished" | "error" | "cancelled"
console.log(result.result); // 最终文本（若有）
console.log(result.model);
console.log(result.durationMs);
console.log(result.git); // 云端时可能有分支/PR 元数据
```

### 12.5 取消运行

```typescript
await run.cancel();
```

行为要点：

- 状态变为 `cancelled`，实时流停止，进行中的工具调用会停，`wait()` 会以 `cancelled` 结束。
- **已产生的部分输出可能仍保留在 Run 对象上**。
- 本地与云端都适用；若 run 已结束则无副作用。

### 12.6 监听状态变化

```typescript
console.log(run.status);

const stop = run.onDidChangeStatus((status) => {
  console.log(`status changed to ${status}`);
});
// 调用 stop() 取消监听
```

### 12.7 单次发送时覆盖模型

传给 `send` 的 `model` 会 **覆盖本次运行**；成功后还会 **持续影响后续 send**（直到你再次覆盖）。

```typescript
const run = await agent.send("Plan the refactor", {
  model: { id: "composer-2", params: [{ id: "thinking", value: "high" }] },
});

console.log(agent.model); // 发送成功后反映新的模型选择
```

`run.model` / `wait()` 返回的 `model` 表示 **本次运行实际使用** 的模型。

### 12.8 更底层的增量：`onDelta` 与 `onStep`

当你需要 **token 级**、**工具参数渐进拼装**、**步骤边界** 等更细粒度信息时，在 `send` 的选项里加入：

```typescript
const run = await agent.send("Refactor the utils module", {
  onDelta: ({ update }) => {
    if (update.type === "text-delta") process.stdout.write(update.text);
    if (update.type === "thinking-delta") process.stdout.write(update.text);
  },
  onStep: ({ step }) => {
    console.log(`[step] ${step.type}`);
  },
});
```

官方说明：**在处理下一个更新之前会等待这些回调完成**，因此你可以做简单的 **背压控制**。

`InteractionUpdate` 可能包含：`text-delta`、`thinking-delta`、`thinking-completed`、工具相关增量、`token-delta`、`step-started`、`step-completed`、`turn-ended`、摘要与 shell 输出等（完整列表见官方文档）。

### 12.9 `send` 的选项表（官方摘要）

| 属性 | 说明 |
|------|------|
| `model` | 单次模型覆盖；成功后更新 `agent.model` |
| `mcpServers` | 内联 MCP；**本次运行会整体替换**创建时的服务器（不合并） |
| `onStep` | 每个已完成对话步骤后的回调 |
| `onDelta` | 每个原始 `InteractionUpdate` 的回调 |
| `local.force` | **仅本地**。默认 `false`。为 `true` 时：在开始处理这条消息前 **终止卡住的活动运行**。云端若忙会返回 `409 agent_busy`，机制不同 |

---

## 13. 流式事件 `SDKMessage`：每种类型是什么意思？

所有 `run.stream()` 事件都带 `type`，且包含 `agent_id` 与 `run_id`。

### 13.1 总览表

| `type` | 含义 | 关心哪些字段 |
|--------|------|----------------|
| `system` | 初始化元数据；开始时通常有一次 | `subtype`（如 `init`）、`model`、`tools` |
| `user` | 本次 run 的用户提示回显 | `message.content` |
| `assistant` | 模型文本输出（也可能内嵌工具块） | `message.content` 里的 `text` / `tool_use` |
| `thinking` | 思考内容 | `text`、`thinking_duration_ms` |
| `tool_call` | 工具生命周期 | `call_id`、`name`、`status`、`args`、`result`、`truncated` |
| `status` | 云端生命周期状态变化 | `status`、`message` |
| `task` | 任务里程碑/摘要 | `status`、`text` |
| `request` | 等待用户输入或审批 | `request_id` |

### 13.2 工具调用事件的稳定性（非常重要）

官方强调：

- **`tool_call` 里的 `args` / `result` 反映内部工具结构，可能随版本变化**。
- 工具名也可能改名或替换。
- 请把 `args` / `result` 视为 **`unknown`**，做 **防御式解析**。
- **外层结构**（`type`、`call_id`、`name`、`status`）更稳定。

多数工具会 **发两次** `tool_call`：一次 `running` 带 `args`，完成后再发一次 `completed`/`error` 带 `result`。`truncated` 表示负载过大被 SDK 截断。

### 13.3 云端 `SDKStatusMessage.status` 含义提示

常见值：`CREATING`（含 VM、克隆）、`RUNNING`、`FINISHED`、`ERROR`、`CANCELLED`、`EXPIRED` 等；其中 **`CREATING` 包含预配与克隆阶段**。

---

## 14. 结构化对话：`run.conversation()`

当你想 **不靠实时流** 而拿到「这一轮 run 的结构化历史」时：

```typescript
const turns = await run.conversation();
```

返回 `ConversationTurn[]`：智能体回合包含步骤；shell 回合包含命令与输出。适合保存审计记录或做自己的 UI 渲染。

---

## 15. 恢复会话：`Agent.resume`

```typescript
function Agent.resume(agentId: string, options?: Partial<AgentOptions>): Promise<SDKAgent>;
```

用途：

- 重连 **长时间运行的云端 Agent**
- 本地进程重启后继续对话

运行时根据 ID 前缀自动判断：**`bc-` 为云端**，其余按本地处理。

```typescript
await using agent = await Agent.resume("bc-abc123", {
  apiKey: process.env.CURSOR_API_KEY!,
});

const run = await agent.send("Also update the changelog");
await run.wait();
```

**恢复时的注意点**：

- `agent.model` 可能是 `undefined`，除非你在 `resume` 时再次传入 `model`。
- **内联 `mcpServers` 不会跨 resume 保留**（涉及机密且多在内存中）。需要则在 resume 时重新传入，或改用基于文件的 MCP（`.cursor/mcp.json`）配合 `local.settingSources`。

---

## 16. 列举与查询：Agent / Run 管理

### 16.1 列出 Agent：`Agent.list`

支持分页：`{ items, nextCursor? }`。

可按运行时筛选；本地可带 `cwd`，云端可选 `prUrl`、`includeArchived` 等。

### 16.2 获取 Agent：`Agent.get`

根据 `agentId` 自动路由云端或本地；选项里本地常用 `cwd`，云端可传 `apiKey`。

### 16.3 列出某 Agent 的 Runs：`Agent.listRuns`

同样支持 `nextCursor` 分页。

### 16.4 获取单次 Run：`Agent.getRun`

云端 `getRun` **需要父级 `agentId`**（选项里带上）。

### 16.5 云端 Agent 生命周期：归档 / 恢复 / 删除

```typescript
await Agent.archive(agentId);   // 软删除，会话仍可读
await Agent.unarchive(agentId);
await Agent.delete(agentId);      // 永久删除，后续读取 404
```

云端 Agent 会一直留在团队工作区，直到归档或删除。`Agent.list({ runtime: "cloud" })` 默认隐藏已归档；设 `includeArchived: true` 可见。可按 `prUrl` 找关联某 PR 的 Agent。

---

## 17. `Cursor` 命名空间：账户与模型发现

均可选传入 `{ apiKey }`，否则使用 `CURSOR_API_KEY`。

### 17.1 `Cursor.me()`

返回当前 key 关联用户信息（如 `apiKeyName`、`userEmail`、`createdAt`）。

### 17.2 `Cursor.models.list()`（强烈建议在集成里调用一次）

用途：

- 确认你账号 **可用的 `model.id`**
- 查看 **参数定义** 与 **预设变体（variants）**

示例输出中会看到类似 `thinking` 参数的可选值（`low` / `high` 等）。

### 17.3 `Cursor.repositories.list()`

返回团队已连接的 GitHub 仓库列表（**仅 Cloud 场景有意义**）。

---

## 18. MCP 服务器：给 Agent 接外部工具

Agent 可以从多处加载 MCP。最简单的是在 `Agent.create` 或 `agent.send` 里 **内联 `mcpServers`**。

### 18.1 本地加载顺序（优先级从高到低）

当名称冲突时，**先匹配的优先**：

1. `agent.send` 里的 `mcpServers`（**完全替换**创建时的集合）
2. `Agent.create` 里的 `mcpServers`
3. 插件（若 `local.settingSources` 含 `"plugins"`）
4. 项目 `.cursor/mcp.json`（若包含 `"project"`）
5. 用户 `~/.cursor/mcp.json`（若包含 `"user"`）

**若未设置 `local.settingSources`**：默认 **只加载内联服务器**。

**OAuth 提示**：本地若 MCP 需要 OAuth 登录，SDK **无法弹出浏览器**。通常需要你先在 Cursor 应用里登录过该服务，SDK **复用已保存登录状态**。

### 18.2 云端加载顺序

1. `send` 内联（替换）
2. `create` 内联
3. [cursor.com/agents](https://cursor.com/agents) 上配置的用户/团队 MCP

若内联服务器 **不含** `auth` 或 `headers`，且你曾在 agents 页面授权过该 URL，则 **个人 API token** 模式下可自动复用 OAuth token。**服务账户 key** 不与用户绑定，因此 **无法回退到用户 OAuth**。

`local.settingSources` **不适用于云端**。

### 18.3 本地内联示例

```typescript
const agent = await Agent.create({
  apiKey: process.env.CURSOR_API_KEY!,
  model: { id: "auto" },
  local: { cwd: process.cwd() },
  mcpServers: {
    docs: {
      type: "http",
      url: "https://example.com/mcp",
      auth: {
        CLIENT_ID: "client-id",
        scopes: ["read", "write"],
      },
    },
    filesystem: {
      type: "stdio",
      command: "npx",
      args: ["-y", "@modelcontextprotocol/server-filesystem", process.cwd()],
      cwd: process.cwd(),
    },
  },
});
```

### 18.4 云端内联示例（HTTP 头 / OAuth / stdio env）

云端常用 pattern：

- 远端 HTTP MCP：用 `headers` 传 Bearer token，或用 `auth` 走后端 OAuth 代理流程。
- 在云端 VM 内跑 stdio MCP：敏感信息放 `env`。

（完整示例见官方文档；并阅读 [MCP 文档](https://cursor.com/docs/mcp.md) 与 [Cloud Agent · MCP](https://cursor.com/docs/cloud-agent/capabilities.md#mcp-tools)。）

**安全提示（官方）**：

- HTTP 的 `headers` / `auth` 由 Cursor 后端处理，敏感字段会脱敏，不必进 VM。
- stdio 的 `env` 会进入 VM，请像对待运行时密钥一样管理。

---

## 19. 子智能体（Subagents）

目的：让主 Agent 通过工具创建「命名专家」并行或分工完成任务。

可在 `Agent.create` 里内联 `agents`：

```typescript
const agent = await Agent.create({
  model: { id: "composer-2" },
  apiKey: process.env.CURSOR_API_KEY!,
  local: { cwd: process.cwd() },
  agents: {
    "code-reviewer": {
      description: "Expert code reviewer for quality and security.",
      prompt: "Review code for bugs, security issues, and proven approaches.",
      model: "inherit",
    },
    "test-writer": {
      description: "Writes tests for code changes.",
      prompt: "Write comprehensive tests for the given code.",
    },
  },
});
```

仓库中的 `.cursor/agents/*.md`（含 frontmatter：`name`、`description`、可选 `model`）也会被读取。**内联定义覆盖同名文件定义**。

---

## 20. 钩子（Hooks）

- **仅支持文件配置**：`.cursor/hooks.json`（项目）或 `~/.cursor/hooks.json`（用户）；**没有**程序化 Hook API。
- **本地**：钩子在 `local.cwd` 对应仓库（或用户级）里。
- **云端**：把钩子和脚本放进 `cloud.repos` 克隆的仓库；企业场景还可能叠加团队/企业管理钩子。

详见官方 [Hooks](https://cursor.com/docs/hooks.md) 与 Cloud Agent 文档中的 Hooks 说明。

---

## 21. 产出物（Artifacts）

云端可列出 / 下载 Agent 工作区生成的文件：

```typescript
const artifacts = await agent.listArtifacts();
const buffer = await agent.downloadArtifact(artifacts[0].path);
```

**本地限制**：当前本地通常 **无产出物列表**，`downloadArtifact` 会抛错。

---

## 22. 资源管理：别忘了释放 Agent

推荐写法（现代 TS 支持 `await using` 时）：

```typescript
await using agent = await Agent.create({ /* ... */ });
// 离开块自动异步释放
```

或显式：

```typescript
await agent[Symbol.asyncDispose]();
```

`close()` 是「触发释放但不等待」。`reload()` 用于 **热加载**基于文件的配置而不销毁会话。

---

## 23. 错误处理：所有错误继承 `CursorAgentError`

```typescript
class CursorAgentError extends Error {
  readonly isRetryable: boolean;
  readonly code?: string;
  readonly cause?: unknown;
  readonly protoErrorCode?: string;
}
```

常见子类与含义：

| 类型 | 典型原因 |
|------|----------|
| `AuthenticationError` | 密钥无效、未登录、权限不足 |
| `RateLimitError` | 频率或用量限制 |
| `ConfigurationError` | 模型无效、请求参数错误 |
| `IntegrationNotConnectedError` | 云端创建 Agent 但 SCM（如 GitHub）未连接 |
| `NetworkError` | 服务不可用或超时 |
| `UnknownAgentError` | 其他未归类错误 |

### `IntegrationNotConnectedError`

含 `provider` 与 `helpUrl`，可把用户引导到正确的重新连接流程。

### `UnsupportedRunOperationError`

某运行时 **不支持** 当前 `Run` 操作（如某种 `conversation` / `stream` 组合）。先用：

```typescript
run.supports(operation);
run.unsupportedReason(operation);
```

---

## 24. 已知限制（官方清单）

- 内联 `mcpServers` **不会**随 `Agent.resume` 自动恢复 —— 需要手动再传或改用文件配置。  
- 本地 **不支持** 有意义的 artifacts 下载。  
- `local.settingSources` 及其文件路径逻辑 **不适用于云端**；云端总是加载 project / team / plugins 相关规则（以官方为准）。  
- Hook **仅文件配置**，无 SDK 回调。

---

## 25. 配置速查表（官方字段）

### 25.1 `AgentOptions`（节选）

| 属性 | 说明 |
|------|------|
| `model` | 本地通常必填；云端可缺省由服务端解析默认 |
| `apiKey` | 默认读环境变量 |
| `name` | 展示用名称 |
| `local` | `cwd`、`settingSources`、`sandboxOptions` 等 |
| `cloud` | 见下表 |
| `mcpServers` | 内联 MCP |
| `agents` | 子智能体 |
| `agentId` | 自定义持久 ID（注意与 `envVars` 等约束冲突） |

### 25.2 `CloudOptions`（节选）

| 属性 | 说明 |
|------|------|
| `env` | `cloud` / `pool` / `machine` 等执行环境 |
| `repos` | 克隆地址、`startingRef`、`prUrl` |
| `workOnCurrentBranch` | 在现有分支上工作而非新建 |
| `autoCreatePR` | 结束后创建 PR |
| `skipReviewerRequest` | 跳过将发起人加为审阅者 |

### 25.3 `ModelSelection`

```typescript
interface ModelSelection {
  id: string;
  params?: Array<{ id: string; value: string }>;
}
```

### 25.4 `McpServerConfig` 要点

- **stdio**：`command` / `args` / `env` / `cwd`（`cwd` **仅本地**）
- **http/sse**：`url`、`headers`、`auth`（OAuth 客户端字段）

### 25.5 `SettingSource`（本地）

`"project" | "user" | "team" | "mdm" | "plugins" | "all"` —— 控制从哪些层加载设置；云端忽略该字段。

---

## 26. 推荐阅读顺序（给初学者）

1. 弄懂 **Agent / Run / SDKMessage**（§3、§12、§13）。  
2. 先跑通 **本地 `Agent.create` + `send` + `stream`**（§8）。  
3. 学会 **释放资源**（§22）与 **`Agent.prompt` 一次性模式**（§11）。  
4. 需要云端时再读 **`cloud` 与仓库集成**（§9、§16、§18）。  
5. 要做可靠自动化时读 **错误与重试**（§23）与 **已知限制**（§24）。

---

## 27. 版权声明与链接

本教程是对官方公开文档的 **教学性重述与结构化整理**，不替代官方变更。请以官方页面为准：

- [Cursor TypeScript SDK（中文）](https://cursor.com/cn/docs/sdk/typescript)

若本文与官方文档发生冲突，**以官方文档为准**。
