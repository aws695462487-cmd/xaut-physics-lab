# 开发与构建

[项目首页](../README.md) · [使用手册](usage.md) · [贡献指南](../CONTRIBUTING.md)

## 构建环境

使用 Node.js 22.12 或更高版本和 npm。依赖版本由 package-lock.json 锁定。首次安装需要访问 npm。默认构建不依赖课程文件、学校网络、API 密钥或后台服务。

~~~sh
git clone https://github.com/aws695462487-cmd/xaut-physics-lab.git
cd xaut-physics-lab
npm ci
npm test
npm run build
~~~

用支持 WebGL 2 的浏览器打开根目录的 **开始复习.html**。构建器会重写 static 下的脚本和样式、入口文件、使用指南和第三方许可。修改源文件后需要重新构建。

## Windows x64 桌面版

在装有 .NET Framework 4.8、Windows PowerShell 5.1 和 WebView2 运行时的 Windows x64 环境中构建。

~~~powershell
npm run build:desktop
npm run package:win
~~~

第一条命令编译知衡.exe。第二条命令从源码重建公开版，再按固定文件清单打包，输出到 dist，并生成 SHA256SUMS.txt。只需要便携包时可以直接执行第二条。

首次桌面构建从 NuGet 获取 Microsoft.Web.WebView2 1.0.3537.50，编译前检查三个 DLL 的 SHA-256。desktop 目录中的 SDK 库随便携包分发，系统级 WebView2 运行时需要电脑上已有。JavaScript、样式和指南嵌入程序，实验封面和库文件随目录读取。

在解压后的根目录可运行以下命令。

~~~powershell
(Start-Process -FilePath '.\知衡.exe' -ArgumentList '--verify' -Wait -PassThru).ExitCode
(Start-Process -FilePath '.\知衡.exe' -ArgumentList '--self-test' -Wait -PassThru).ExitCode
~~~

退出码为 0 表示通过。第一项读取打包时生成的资源清单，第二项使用独立测试目录启动桌面窗口和各设备的 WebGL 场景。日志位于 work/qa/desktop/test.log。对外分发前还应核对压缩包本身的 SHA-256。

## 代码导航

| 文件或目录 | 作用 |
| --- | --- |
| src/app.js、src/core.js | 页面、导航、存档与公共交互 |
| src/course.js、media/*.json | 实验索引、章节与可选课程文件映射 |
| src/makers.js、src/lab*.js | 实验入口、设备变体、控制量、响应、记录和评分 |
| src/kit.js、src/scene.js、src/cords.js | Three.js 仪器部件、拾取、视角和线缆 |
| src/elecScope.js、src/scopeFinish.js | GOS-620 共用面板、物理插座位置、显像管与网格 |
| src/tour*.js、tests/checkTour.mjs | 分步示范、动作执行和计算回归测试 |
| src/library.js、src/captions.js | 可选的课程播放器与原片字幕显示 |
| launcher/ | Windows 程序、资源映射和桌面自测 |
| scripts/package.cjs | 公开版可分发文件清单和校验文件 |

### 调整仪器时

同型号示波器的结构由 gos620 创建，实验 07、17、28 传入各自的信号绘制函数、量程、控件键名和端子映射。复用模型时按物理位置映射控件。保存的档位编号与拨杆排列不一致时，用 slots 显式转换。未接入的插座只绘制几何体，不能成为可接线的端子。

变更线缆或面板后，分别检查两种设备布置、全景与近景、接线命中位置和对应的分步示范。检查正确接线后，再试断线、错误通道或错误量程，确认显示随状态变化。

### 测试范围

npm test 遍历已注册的设备与任务组合，运行示范动作，检查操作要求、章节索引、视角和数据处理结果。它不验证真实仪器精度、所有错误操作和每一个渲染像素。图形改动还需做浏览器或桌面端的交互测试。

## 助教与试卷

接口使用仓库根目录的 [assistant.json](../assistant.json)。构建时，桌面程序嵌入此文件，学习者选择外部 Agent 时会在本机发布同一份接口说明。详见[通信协议](assistant.md)。运行知衡.exe --self-test 可在隔离存档验证外部助教的收发、自动检查、取消和清理，测试使用本地程序回执，无需真实助教账号。

公开版的模拟考试展示当前实验任务和测量记录。课程构建使用 9 套原卷整理、14 套回忆和 9 套重组的题号映射。第 36-106 题还需在本地提供 src/examCurve.js，默认导出该题附图的 data URL。请勿提交该文件。

## 课程文件与隐私

默认构建使用空题库，源码中的课程模块保留给已有合法配套资料的维护者。npm run build:course 仅适配原项目的数据格式。需要 src/courseOne.txt、src/examRecall.txt 和按 media/videos.json 对应的 01–19 原片、20–38 三维复现 MP4。复现编号以 src/course.js 为准。实拍图和 PDF 等功能还需要对应资源。此仓库不提供这些文件。

可选的 src/originalCaptions.json 以原片编号为键，每条字幕为开始秒、结束秒、文本组成的数组。播放器按媒体时间显示，切到自带字幕的三维视频时关闭原片字幕层。仅在课程构建时载入本地字幕。请勿提交课堂内容、个人存档、真实试卷、含学生信息的截图或带有这些资料的构建产物。

公开版在本机保存进度。桌面版使用本地应用数据目录下的 ZhihengLabOpen，浏览器版依赖当前浏览器的本地存储。测试时请用独立存档。
