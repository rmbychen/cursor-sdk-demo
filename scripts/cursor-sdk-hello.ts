import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { Agent } from "@cursor/sdk";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

dotenv.config({ path: path.join(projectRoot, ".env") });

function readCursorApiKey(): string | undefined {
  const raw = process.env.CURSOR_API_KEY;
  if (raw == null || raw === "") return undefined;
  let v = raw.trim();
  if (
    (v.startsWith('"') && v.endsWith('"')) ||
    (v.startsWith("'") && v.endsWith("'"))
  ) {
    v = v.slice(1, -1).trim();
  }
  return v || undefined;
}

const apiKey = readCursorApiKey();
if (!apiKey) {
  console.error(
    "未读到 CURSOR_API_KEY。请确认文件存在且变量名正确:",
    path.join(projectRoot, ".env"),
  );
  process.exit(1);
}

const agent = await Agent.create({
  apiKey,
  model: { id: "composer-2" }, // 模型具体哪些模型 ID 可用、每个模型支持什么参数，可以通过 Cursor.models.list()
  local: { cwd: projectRoot }, // 传入local和cloud选择运行时
});

try {
  const run = await agent.send("Summarize repository");
  // run.stream() 是异步迭代器，吐出来的 event 是带 discriminated union 的 SDKMessage，包含 system、user、assistant、thinking、tool_call、status、task、request 这几种类型
  for await (const event of run.stream()) {
    console.log(event);
  }
  // console.log(run.stream());
  // Agent.prompt 一次性提示词使用
  // const result = await Agent.prompt("Summarize repository", {
  //   apiKey,
  //   model: { id: "kimi-k2.5" }, // 模型具体哪些模型 ID 可用、每个模型支持什么参数，可以通过 Cursor.models.list()
  //   local: { cwd: projectRoot },
  // });

  const result = await run.wait();
  console.log(result);
} finally {
  // await agent[Symbol.asyncDispose]();
}
