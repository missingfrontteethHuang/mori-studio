# Mori · 应用工作台

**[在线试用](https://mori-studio-ai.onrender.com/)**　·　[源码仓库](https://github.com/missingfrontteethHuang/mori-studio)　·　[项目设计与验收](./docs/项目说明与验收.md)

用中文描述需求，生成可运行的 React + TypeScript 应用。可以在预览里直接改标题、调整组件外观，再用对话添加功能。每次成功修改都会保存一份代码快照，切回旧版时保留最新业务记录。

在线版部署于 Render 免费实例。闲置后首次打开可能需要约一分钟。也可以打开[静态备用站](https://missingfrontteethhuang.github.io/mori-studio/)体验示例与本地规则。两个站点分别保存项目。

## 先试生成结果

[打开今日专注](https://mori-studio-ai.onrender.com/?example=focus) · [打开旅伴分账](https://mori-studio-ai.onrender.com/?example=trip)

「今日专注」保留了 gpt-6.3-astra 实际生成的两个版本。打开时自动建立本地副本，包含两次示例记录。点击「完成一次」，累计时长从 50 变为 75 分钟。切回 V1，时长消失，次数仍为 3。再点击 V2 并刷新，75 分钟仍在。点击「代码」可展开 `src/components` 目录，打开进度环 `ProgressRing.tsx` 和统计卡 `StatsCard.tsx`。打开示例不会调用模型。

## 一分钟体验 React 可视化编辑

在首页点击「体验 React 编辑 · 旅伴分账」。工作台会在当前浏览器创建一份独立的 React 模板副本，内含 4 位虚构成员和 7 笔消费。打开模板、直接编辑、版本切换和导出均无需模型额度。

![旅伴分账 React 模板与预览底部的编辑工具](./docs/react-trip.png)

1. **试用账本。** 总支出为 3,680 元，人均 920 元。点击「交通」可筛选出 2 笔共 1,280 元的费用，点击「全部分类」恢复明细。
2. **修改文字。** 在预览底部点「修改文字」，点击「大理漫游记」，输入「周末旅行」。按 Enter 或点击空白处保存为 V2，按 Esc 可取消。金额、姓名等动态值通过应用自身的功能修改。
3. **编辑组件。** 点「编辑组件」并选中刚改过的标题。将字号调为 28，文字颜色选为 `#4E60D5`，预览会同步变化。点「应用」保存为 V3。也可调背景色、粗细和圆角。
4. **查看变化。** 点「对比」，V3 相对 V2 只改动了 `src/App.css`。在「代码」的 `src/App.tsx` 中可找到「周末旅行」。切回 V1 再切到 V3 并刷新，11 条记录仍在。

![编辑组件时预览标题的颜色与字号](./docs/react-style.png)

## 从需求新建应用

在[在线版](https://mori-studio-ai.onrender.com/)点击「新建项目」，选择模型并发送「做一个今日专注计数器，初始为 0，点击完成一次就加一，刷新后保留次数」。点两次后追问「每次按 25 分钟计算，在次数下方显示累计专注分钟数」。可检查是否显示 50 分钟，再点一次应为 75 分钟。

提交需求后立刻进入独立项目地址。左侧显示流式进度，右侧预览就绪后自动显示应用。首次生成中途刷新，当前标签页会保留已提交的需求，可手动重试。项目地址中的编号只用于定位当前浏览器的项目。分享演示时请用上方的示例链接。

新建 AI 项目采用 Vite + React + TypeScript。工作台提供固定的项目结构和存储模块，模型负责生成组件、样式与数据字段。选中组件后也可点「在对话中修改」，描述需要的交互变化。向模型发送请求会使用额度，可能等待一分钟以上，可随时停止。

## 查看工程目录

点击「代码」，左侧按目录查看或搜索文件，右侧可以切换、关闭标签，复制当前文件或切换行号。在手机上点左上角的侧栏图标展开目录。下图来自线上实际生成的「小账簿」，表单、支出明细和汇总各有独立的 TSX 文件。

![小账簿的项目目录和 App.tsx](./docs/file-tree.png)

## 导出自己的 React 工程

点击「导出应用」，完整解压 ZIP。使用 Node.js 22.12+，在导出目录中执行以下命令，打开终端显示的地址。

```sh
npm install
npm run dev
```

- `src/App.tsx` 组装页面，`src/App.css` 引入样式。按实际需要生成 `components`、`hooks`、`lib` 和 `styles` 目录。项目还包括 React 入口、带字段类型和写入校验的存储模块、Vite 配置、TypeScript 配置和运行说明。
- 运行 `npm run typecheck` 检查类型，运行 `npm run build` 打包到 `dist/`，通过 `npm run preview` 预览生产构建。浏览器预览不执行完整类型检查。
- 独立应用首次启动时记录为空，写入自己的 localStorage。工作台的对话、版本历史和记录保留在原浏览器。独立工程运行在自己的站点，运行前请检查生成的代码。

## 本地启动 Mori 工作台

使用 Node.js 22.12+ 和 npm，在包含 `package.json` 的目录执行以下命令。

```sh
npm ci
npm run dev
```

打开 [本地工作台](http://127.0.0.1:3000/)。如果端口已被占用，使用终端显示的地址。也可以运行 `npm run dev -- --port 3210` 指定端口。相同域名下的不同端口，以及 localhost 与 127.0.0.1，分别保存项目。

开发和构建命令会自动运行 [React 预览运行库打包脚本](./scripts/build-react.mjs)。无密钥时可直接打开示例，或选择「本地规则」。选择需求快捷项后按 Enter 发送，Shift + Enter 换行。可从「我的项目」继续编辑。请使用虚构数据。

## 旧版示例与本地规则

首页「使用指南」里的「体验旧版 HTML 示例 · 羽毛球积分榜」复用早期模型生成的两版代码。给小雨加一分，合计从 29 变为 30。切回 V1 时总分区消失，切回 V2 并刷新后合计仍为 30。打开此示例不会请求模型。

以下「旅行分账」是本地规则支持的空白账本，适合体验从零录入和追加功能。

1. 在输入框切换到「本地规则」，选择「旅行分账」并发送。在 V1 添加 `小林、小齐、小雨` 三位成员，录入小林垫付的晚餐 100 元。
2. 继续发送「显示结算建议，列出谁该转给谁」。V2 会列出小齐和小雨各应还小林 33.33 元。标记一笔结清，在账单明细里撤销，核对总支出仍为 100 元。
3. 点击「编辑组件」，点选「结算建议」标题，选择「在对话中修改」并发送「文字改成深蓝色，字号 22px，加粗」。在「对比」里以 V2 为基准，V3 应只修改 `app.css`。按 Esc 可退出选择。
4. 点击 V1，再切回 V3，刷新后仍有三名成员和一笔支出。若从 V1 发起新修改，下个版本以 V1 为父版本，V2 和 V3 仍可打开。
5. 点击「导出应用」。解压 ZIP 并打开 `index.html`。新应用从空数据开始运行。源码在 `src/` 中，编辑后运行 `node refresh.mjs` 更新快照。

本地分账以整数分计算，所有成员平摊全部支出，多出的分按加入顺序分配。增删成员会重新计算历史费用。结清只记录线下还款。也可用「随手记账」录入咖啡 18 元和地铁 6 元，追问「增加总支出和分类筛选」，应看到合计 24 元。

## 三种运行方式

| 方式 | 适用范围 | 需要什么 |
|---|---|---|
| 本地规则 | 旅行分账、记账、旅行及待办清单、打卡、计时。可按规则调整功能、标题和配色，也支持点选后改样式 | 无需密钥，不调用模型。部分指令无法识别，计时状态会在预览重载后重置 |
| 本地模拟 | 固定的计数器，复现流式输出、失败、一次修复和取消 | `npm run build` 后运行 `npm run verify:stream`，仅监听本机 |
| AI 模式 | 根据需求、当前代码和可选的元素位置生成或修改应用。新项目输出 React 组件 | 需要在服务端配置模型。具体耗时、质量和费用随模型与需求变化 |

旧版和本地规则项目沿用 HTML、CSS、JavaScript 格式，切换到模型追问时也保留原格式。它们导出的是可直接打开的离线包。AI 调用失败时会保留原版本，用户可自行决定是否重试。

## 测试与打包

```sh
npm run typecheck
npm test
npm run build
npm run start -- -H 127.0.0.1
```

`npm test` 使用 Vitest、本地模拟响应和内存 IndexedDB。生产服务启动后可在 [本机 3000 端口](http://127.0.0.1:3000/) 访问。生产构建、测试和打包均无需模型密钥。

### 浏览器验收

构建完成后运行 `npm run verify:stream`。它启动独立的 Next.js 生产实例和模拟上游，分别使用 127.0.0.1 的 3221、3222 端口，模型名为 `mock-stream-test`。模拟请求共用 6 次本地短窗口配额，重复验收前可按 Ctrl+C 重启该命令。

- 手动打开 [模拟工作台](http://127.0.0.1:3221/)，输入「计数器」并点击加一。输入「修复一次」后应出现清零按钮，计数保持 1。输入「连续失败」后 V2 仍可操作。最后发送任意内容并在 3 秒内点击停止。
- 自动验收需要 Python 3.11 和本机 Google Chrome。在第二个终端进入同一目录，运行下列命令。`tests/react-browser.py` 在两种屏幕宽度下检查 React 模板、文字编辑、样式预览和版本差异，并在桌面端检查导出文件。该脚本不会调用模型。`tests/browser.py` 检查本地规则、旧版导出和模拟模型的失败恢复。在 `test-results/` 保存截图与实测样例。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install playwright==1.66.0
.venv/bin/python tests/react-browser.py
.venv/bin/python tests/browser.py
```

`npm run package` 在 `deliverables/` 生成 `Mori-source.zip`。浏览器回归成功后执行 `npm run package -- --bundle`，还会打包独立样例和包含两个项目目录的 `Mori-local.zip`。打包仅选取项目所需文件，排除本机环境配置、安装目录和构建缓存。

## 模型与部署配置

可选的 AI 模式可能产生费用。把 [.env.example](./.env.example) 复制为 `.env.local` 并配置服务端环境变量，再重启进程。真实密钥只放服务端，不写入前端、对话框或仓库。

| 变量 | 用途 |
|---|---|
| `OPENAI_API_KEY` | 未设置时关闭 AI 模式 |
| `OPENAI_MODEL` | 默认值 `gpt-6.3-astra`。当前在线版固定使用该型号生成和修复，不自动切换其他模型 |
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
| [React 编译](./src/browser/compile-react.ts) 和 [工程模板](./src/core/react-project.ts) | Babel 解析 TSX 并定位静态文字，Sucrase 转译预览代码。根据 create-vite 模板生成工程 |
| [模块拆分](./src/core/react-modules.ts) 和 [文件目录](./src/components/CodeExplorer.tsx) | 将支持的顶层声明拆成互相引用的源文件。按完整 CSS 规则拆分长样式表。查看、对比和下载使用同一份工程结构 |
| [修改文字](./src/browser/inline-edit.ts)、[编辑组件](./src/components/VisualTools.tsx) 和 [样式处理](./src/core/target-edit.ts) | 对应源码位置替换静态文字，按元素位置预览并提交 CSS 修改 |
| [版本对比](./src/components/Compare.tsx) 和 [导出](./src/browser/export-app.ts) | 逐文件展示源代码和字段变化，按项目类型生成 React 工程或旧版离线包 |

## 使用边界

需求最多 800 字，单个产物最多 32 KiB，单项目业务记录最多 256 KiB。工作台按浏览器和站点保存数据，导出的应用另用 localStorage。清理站点数据或关闭隐私会话会丢失数据。当前只支持单页应用，工作台预览使用内置 React 运行库及存储接口。暂未支持任意第三方依赖、自定义后端、云同步或作品托管。

模型请求不自动附带业务记录。需求、代码和可选的元素定位会发往模型服务，修复还会附带失败代码、错误类型和行号。导出包含当前代码本身，分享前请检查是否手工写入了敏感内容。沙箱对同源访问、网络和表单有限制，仍有页面自身导航、资源耗尽或同步死循环的风险。请勿输入密码或私密数据。
