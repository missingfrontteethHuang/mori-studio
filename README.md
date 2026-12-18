# Mori · 应用工作台

**[在线试用](https://mori-studio-ai.onrender.com/)**　·　[源码仓库](https://github.com/missingfrontteethHuang/mori-studio)　·　[项目设计与验收](./docs/项目说明与验收.md)

用中文描述一个小工具，在预览里录入数据，再用对话或点选修改。每次成功修改都会保存一份代码快照。切回旧版时，已经录入的业务记录会保留。

在线版部署于 Render 免费实例。闲置后首次打开可能需要约一分钟。如果希望立即试用，可打开[静态备用站](https://missingfrontteethhuang.github.io/mori-studio/)，支持示例与本地规则。不同站点的本机项目互相独立。

### 先试一局

首页点击「体验 AI 生成示例 · 羽毛球积分榜」。系统会在当前浏览器创建一份含两版源码和三名虚构选手的副本，可以直接加分、对比 V1 和 V2、回退并刷新。示例复用两次真实模型输出，打开示例不消耗模型额度。

要试一次全新生成，在在线版选择模型，输入「做一个今日专注计数器，初始为 0，点击完成一次就加一，刷新后保留次数」。点两次后继续输入「每次按 25 分钟计算，在次数下方显示累计专注分钟数」。检查是否显示 50 分钟，再点一次应为 75 分钟。[查看实测截图](./docs/focus.png)。生成可能需要一分钟以上，可随时停止。模型额度用尽时，示例和本地规则仍然可用。

![线上模型生成的羽毛球积分榜，追问增加总分和领先者并保留三位选手](./docs/live.png)

## 本地启动

使用 Node.js 22.12+ 和 npm，在包含 `package.json` 的目录执行以下命令。

```sh
npm ci
npm run dev
```

打开 [本地工作台](http://127.0.0.1:3000/)。如果端口已被占用，使用终端显示的地址。也可以运行 `npm run dev -- --port 3210` 指定端口。相同域名下的不同端口，以及 localhost 与 127.0.0.1，分别保存项目。

无密钥时可以立即使用「本地规则」。示例按钮会填入需求，按 Enter 或点击发送后生成，Shift + Enter 换行。可从「我的项目」继续编辑。请使用虚构数据。

## 体验本地规则

1. 选择「旅行分账」并发送。在 V1 添加 `小林、小齐、小雨` 三位成员，录入小林垫付的晚餐 100 元。
2. 继续发送「显示结算建议，列出谁该转给谁」。V2 会列出小齐和小雨各应还小林 33.33 元。标记一笔结清，在账单明细里撤销，核对总支出仍为 100 元。
3. 点击「选择元素」，点选「结算建议」标题，再发送「文字改成深蓝色，字号 22px，加粗」。在「对比」里以 V2 为基准，V3 应只修改 `app.css`。按 Esc 可退出选择。
4. 点击 V1，再切回 V3，刷新后仍有三名成员和一笔支出。若从 V1 发起新修改，下个版本以 V1 为父版本，V2 和 V3 仍可打开。
5. 点击「导出应用」。解压 ZIP 并打开 `index.html`。新应用从空数据开始运行。源码在 `src/` 中，编辑后运行 `node refresh.mjs` 更新快照。

本地分账以整数分计算，所有成员平摊全部支出，多出的分按加入顺序分配。增删成员会重新计算历史费用。结清只记录线下还款。也可用「随手记账」录入咖啡 18 元和地铁 6 元，追问「增加总支出和分类筛选」，应看到合计 24 元。

## 三种运行方式

| 方式 | 适用范围 | 需要什么 |
|---|---|---|
| 本地规则 | 旅行分账、记账、旅行及待办清单、打卡、计时。可按规则调整功能、标题和配色，也支持点选后改样式 | 无需密钥，不调用模型。部分指令无法识别，计时状态会在预览重载后重置 |
| 本地模拟 | 固定的计数器，复现流式输出、失败、一次修复和取消 | `npm run build` 后运行 `npm run verify:stream`，仅监听本机 |
| AI 模式 | 模型根据本次需求、当前代码和可选的元素位置生成完整单页应用 | 服务端配置有调用权限的模型。已验证读书工具和积分榜，具体耗时、质量和费用随模型与需求变化 |

已有的本地项目可以切换到 AI 继续修改。AI 调用失败不会自动换成本地规则。规则生成器只能理解它支持的结构，点选改样式则可以单独追加 CSS。

## 测试与打包

```sh
npm run typecheck
npm test
npm run build
npm run start -- -H 127.0.0.1
```

`npm test` 使用 Vitest、本地模拟响应和内存 IndexedDB。生产服务启动后可在 [本机 3000 端口](http://127.0.0.1:3000/) 访问。生产构建、测试和打包均无需模型密钥。

### 浏览器验收

构建完成后运行 `npm run verify:stream`。它启动独立的 Next.js 生产实例和模拟上游，分别使用 127.0.0.1 的 3221、3222 端口，模型名为 `mock-stream-test`。两种验收方式任选一种，每轮共用 6 次本地配额，重复验收前按 Ctrl+C 重启该命令。

- 手动打开 [模拟工作台](http://127.0.0.1:3221/)，输入「计数器」并点击加一。输入「修复一次」后应出现清零按钮，计数保持 1。输入「连续失败」后 V2 仍可操作。最后发送任意内容并在 3 秒内点击停止。
- 自动验收需要 Python 3.11 和本机 Google Chrome。在第二个终端进入同一目录，运行下列命令。脚本先检查模拟模型名称，再验证桌面和手机宽度、跨版本数据、点选、导出及异常处理。在 `test-results/` 保存截图与实测样例。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install playwright==1.66.0
.venv/bin/python tests/browser.py
```

`npm run package` 在 `deliverables/` 生成 `Mori-source.zip`。浏览器回归成功后执行 `npm run package -- --bundle`，还会打包独立样例和包含两个项目目录的 `Mori-local.zip`。打包仅选取项目所需文件，排除本机环境配置、安装目录和构建缓存。

## 模型与部署配置

可选的 AI 模式可能产生费用。把 [.env.example](./.env.example) 复制为 `.env.local` 并配置服务端环境变量，再重启进程。真实密钥只放服务端，不写入前端、对话框或仓库。

| 变量 | 用途 |
|---|---|
| `OPENAI_API_KEY` | 未设置时关闭 AI 模式 |
| `OPENAI_MODEL` | 默认值 `gpt-6.2-sol`。请按账户权限选择支持 Responses API、流式传输和结构化输出的模型 |
| `OPENAI_BASE_URL` | 可选，仅使用受信任且支持相同协议的服务端地址 |
| `MORI_PUBLIC_ORIGIN` | 仅单进程 Linux 部署使用，填完整 HTTPS 来源，如 `https://example.com`，不含路径、端口和尾斜杠。其他部署请省略此变量 |
| `UPSTASH_REDIS_REST_URL`、`UPSTASH_REDIS_REST_TOKEN`、`RATE_LIMIT_SALT` | 多实例 Node.js 公网部署的共享限流配置。Netlify 函数只需要 RATE_LIMIT_SALT。盐值可用 `openssl rand -hex 32` 生成 |

### 部署方式

- **Render 单实例（当前在线版）** 使用 Node.js 22，构建命令为 `npm ci --include=dev && npm run build`。服务端设置模型和供应商地址，密钥写入 Render Secret File `mori.env` 中的 OPENAI_API_KEY。启动命令见下方。此模式要求 HTTPS 代理保留原始 Host，单进程运行，支持 SSE。免费实例休眠或重新部署可能清空临时磁盘。

```sh
MORI_PUBLIC_ORIGIN="$RENDER_EXTERNAL_URL" node --env-file=/etc/secrets/mori.env node_modules/next/dist/bin/next start --hostname 0.0.0.0 --port "$PORT"
```

- **Netlify** 使用 [netlify.toml](./netlify.toml) 构建静态前端，两个原生函数提供生成入口和后台任务。为生产环境配置 OPENAI_API_KEY、OPENAI_MODEL、可选的 OPENAI_BASE_URL，以及独立随机的 RATE_LIMIT_SALT。密钥和盐值设为私密变量。先用 Netlify CLI 登录并关联自己的站点，再运行下列命令。此路径以 Netlify Blobs 做强一致条件写入，无需 Redis。
- **普通 Node.js 或 Vercel** 直接使用 Next.js App Router 和同域 /api/generate。支持 SSE 与 JSON，推荐允许单次请求 180 秒。公网使用 Upstash Redis 做原子限流。代理须正确处理 Host、HTTPS 和流式响应。
- **GitHub Pages** 运行 `npm run build:pages`，发布 dist-static 目录。默认子路径为 /mori-studio，静态站只支持示例与本地规则。

```sh
npm run build:netlify
netlify deploy --prod --no-build --dir=dist-static --functions=netlify/functions
```

模型配置齐全时新项目默认使用 AI。GET /api/generate 只检查配置是否存在。Netlify 入口校验同源、请求和配额，返回 202，客户端每两秒持任务编号查询进度。后台验签、去重后请求模型，约每三秒更新代码草稿，完成结果取走即删除。无人领取的结果正常情况下在完成约一分钟后清理。任务异常退出时清理可能延迟。取消会尝试停止上游，已产生的用量可能计费。

Render 单实例全站共享每 10 分钟固定窗口 6 次、每 UTC 自然日 30 次的限额。自动修复也计次。计数保存在私有临时目录，同一磁盘上的进程重启可保留，更换容器会重置。多实例部署须改用共享限流。Netlify 和 Vercel 使用平台提供的 IP 做 HMAC 摘要，短窗口按 IP 计数，其他公网主机共用一个短窗口。本机使用进程内计数，每日上限 60 次。限流服务异常时暂停付费调用。次数限制无法保证金额上限，需在供应商设置预算。

## 代码导览

| 模块 | 职责 |
|---|---|
| [生成接口](./src/server/handler.ts)、[后台任务](./src/server/jobs.ts) 和 [模型适配](./src/server/model.ts) | 同源 POST、Zod 校验、配额和超时。以 SSE 传递草稿与最终结果，也支持普通 JSON。SDK 不隐式重试，单次最多 6,000 输出 tokens，模型超时 165 秒 |
| [任务控制](./src/browser/use-studio.ts) 和 [流读取](./src/browser/stream.ts) | 不执行草稿。候选通过校验和沙箱试跑、完成保存后才切换。AI 启动错误最多触发一次修复。成功版本记录步骤及到沙箱就绪的耗时 |
| [预览沙箱](./src/browser/sandbox.ts) 和 [写入校验](./src/browser/records.ts) | 仅允许脚本的 iframe、CSP、MessageChannel。页面用 `api.records` 读取记录副本，通过异步 `api.add/update/remove` 请求宿主写入 |
| [存储](./src/browser/projects.ts) 和 [数据约定](./src/core/contracts.ts) | IndexedDB 按项目保存版本、当前指针及记录。写入和删除检查修订号。有记录时禁止改字段名、类型或单位 |
| [点选修改](./src/core/target-edit.ts)、[版本对比](./src/components/Compare.tsx) 和 [导出](./src/browser/export-app.ts) | 使用静态 ID 或结构路径定位元素，按文件显示实际差异，打包当前版本和独立运行环境 |

## 使用边界

需求最多 800 字，单个产物最多 32 KiB，单项目业务记录最多 256 KiB。工作台按浏览器和站点保存数据，导出的应用另用 localStorage。清理站点数据或关闭隐私会话会丢失数据。不支持云同步、任意后端、安装外部依赖或作品托管。

模型请求不自动附带业务记录。需求、代码和可选的元素定位会发往模型服务，修复还会附带失败代码、错误类型和行号。导出包含当前代码本身，分享前请检查是否手工写入了敏感内容。沙箱对同源访问、网络和表单有限制，仍有页面自身导航、资源耗尽或同步死循环的风险。请勿输入密码或私密数据。
