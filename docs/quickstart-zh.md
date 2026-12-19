# StackPlanner 本地体验

StackPlanner 让研究、规划和写作智能体协作生成报告。协调器用任务记忆记录决策和执行结果，各角色按需加载[预先整理的技能](../skills/public/)。报告交付后，可以只读查证来源，也可以选择旧版本作为修订底稿。

| 想做什么 | 从哪里开始 | 所需环境 |
| --- | --- | --- |
| 查看论文中的英文采购审批案例 | [五轮对话、四版报告](#先看论文中的英文案例) | 视频播放器 |
| 交互体验另一个中文案例 | [三轮对话、两版报告](#本地播放与补充中文案例) | Docker Compose 或 Node.js 与 pnpm，无需密钥 |
| 使用英文提示词或自己的问题实时生成报告 | [启动实时研究](#生成自己的报告) | 本地前后端及 DeepSeek API 密钥 |

## 先看论文中的英文案例

直接打开[定版视频](../frontend/public/coling/StackPlanner-COLING-EN.mp4)和[英文字幕](../frontend/public/coling/StackPlanner-COLING-EN.srt)。下载到本地即可播放，无需安装依赖。如果 GitHub 没有显示播放器，点击 **Download raw file**。

[五轮原始提示词](coling.md)对应同一条英文采购审批对话。第 1 轮生成 V1，第 2 轮只查证据，报告保持 V1。第 3、4、5 轮都以 V1 为底稿，分别生成 V2、V3、V4。

视频 01:30 处是单独的交接回放，明确选中最后三条记录并替换为一条摘要。系统[自动压缩](../backend/packages/harness/deerflow/sp/memory/stack.py)时优先选择较早的记录，保留近期上下文。

在仓库根目录执行 `python3 scripts/coling.py --check` 可离线校验材料。用 `python3 scripts/coling.py --turn 1` 获取首轮提示词，数字可替换为 1 到 5。

仓库保留了五轮提示词和四版报告的哈希值，省略了原始报告和私有会话快照。`--check` 会校验视频、字幕和版本关系。核对报告正文需要另有原件。实时模式使用 `deepseek-flash` 和配套搜索工具，重新生成的报告可能不同。论文实验使用独立配置，复跑表格还需要模型检查点、评测输入、基线结果和评分流程。

## 本地播放与补充中文案例

在仓库根目录执行 `docker compose up --build`，打开 [首页](http://127.0.0.1:3000/)。也可以使用 Node.js 22 和 pnpm 10.26.2，在 Linux 或 macOS 终端运行以下命令。

```sh
cd frontend
pnpm install --frozen-lockfile
pnpm replay
```

服务启动后可直接打开[英文定版视频](http://127.0.0.1:3000/coling/StackPlanner-COLING-EN.mp4)。首页的中文交互回放是独立的三轮、两版本示例。首页支持切换中英文、查看示例来源和预览局部修改。进入[完整流程回放](http://127.0.0.1:3000/replay)后，点击“发送并回放”，可跳转到检索、大纲、写作、报告、续改和追问。案例数据随代码提供，回放无需模型密钥。首次安装依赖及访问外部文献需要联网。

## 生成自己的报告

先关闭占用 3000 端口的回放服务。实时模式需要 Python 3.12、uv、Node.js 22、pnpm 10.26.2 和具备模型及搜索工具权限的 DeepSeek 账号。请先确认[示例配置](../examples/live.example.yaml)里的模型可用。模型和搜索调用会将请求发送给外部服务，可能产生费用。

在仓库根目录的 Bash 终端运行以下命令，按提示输入密钥。输入内容不会显示在屏幕上。

```bash
read -rs -p 'DeepSeek API key ' key
echo
DEEPSEEK_API_KEY="$key" ./scripts/demo-gateway.sh
unset key
```

另开一个终端，从仓库根目录启动前端。

```sh
cd frontend
pnpm install --frozen-lockfile
pnpm live
```

打开[首页](http://127.0.0.1:3000/)，选择 **Live research（开始实时研究）**，首次使用时完成账号设置。首页示例的语言切换只对示例生效。工作区默认显示英文，可在 **Settings → Appearance → Language** 切换语言。

**跟做英文案例时**，按[五轮提示词](coling.md)在同一个对话中操作。

1. 第 1 轮勾选 **Generate a research report（生成研究报告）** 后提交问题。
2. 第 2、3 轮发送前都只有 V1，每轮勾选 **Continue this report（继续修改这份报告）**。第 2 轮只读查证，第 3 轮生成 V2。
3. 第 4、5 轮勾选继续修改后，分别在 **Edit from（修订底稿）** 里选择 **Version 1**。在 History 中打开旧版本仅用于预览。

实际生成的内容、来源编号和耗时可能与录像不同。

请将服务保留在本机，避免上传密钥、原始日志和对话数据。
