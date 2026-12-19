# StackPlanner 本地体验

## 先看论文中的英文案例

直接打开[定版视频](../frontend/public/coling/StackPlanner-COLING-EN.mp4)和[英文字幕](../frontend/public/coling/StackPlanner-COLING-EN.srt)。下载到本地即可播放，无需安装依赖。如果 GitHub 没有显示播放器，点击 **Download raw file**。

[五轮原始提示词](coling.md)对应同一条英文采购审批对话。第 1 轮生成 V1，第 2 轮只查证据，报告保持 V1。第 3、4、5 轮都以 V1 为底稿，分别生成 V2、V3、V4。视频 01:30 处的记忆压缩来自单独的交接回放。

在仓库根目录执行 `python3 scripts/coling.py --check` 可离线校验材料。用 `python3 scripts/coling.py --turn 1` 获取首轮提示词，数字可替换为 1 到 5。

## 本地播放与补充中文案例

在仓库根目录执行 `docker compose up --build`，打开 [首页](http://127.0.0.1:3000/)。也可以使用 Node.js 22 和 pnpm 10.26.2，在 Linux 或 macOS 终端运行以下命令。

```sh
cd frontend
pnpm install --frozen-lockfile
pnpm replay
```

服务启动后可直接打开[英文定版视频](http://127.0.0.1:3000/coling/StackPlanner-COLING-EN.mp4)。首页的中文交互回放是独立的三轮、两版本示例。首页支持切换中英文、查看示例来源和预览局部修改。进入[完整流程回放](http://127.0.0.1:3000/replay)后，点击“发送并回放”，可跳转到检索、大纲、写作、报告、续改和追问。案例数据随代码提供，回放无需模型密钥。首次安装依赖及访问外部文献需要联网。

## 生成自己的报告

先关闭回放服务。实时模式还需要 Python 3.12、uv 和具备模型及搜索工具权限的 DeepSeek 账号。请先确认[示例配置](../examples/live.example.yaml)里的模型可用。模型和搜索调用可能产生费用。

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

打开[首页](http://127.0.0.1:3000/)，选择“开始实时研究”，首次使用时完成账号设置。新对话中勾选“生成研究报告”，再提交问题。交付后可在来源中核对引用，勾选“继续修改这份报告”进行局部修订或追问。复现英文案例时，所有轮次都留在同一个对话中。第 4、5 轮发送前，务必在“修订底稿”里重新选择版本 1。模型和检索结果会变化，实际生成的内容、来源编号和耗时可能与录像不同。请将服务保留在本机，避免上传密钥、原始日志和对话数据。
