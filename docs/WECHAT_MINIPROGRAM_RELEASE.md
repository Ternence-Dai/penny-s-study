# Penny Science Lab 微信小程序发布记录

- 微信后台名称：历史记录为“是第欧根尼的雪仔啊”，尚未重新登录后台核验当前名称；与仓库产品名 Penny Science Lab 的身份一致性仍待管理员确认
- AppID：wx096ca2c9165205cb
- 仓库：Ternence-Dai/penny-s-study
- 小程序根目录：miniprogram/

## 第一阶段范围
- 原生微信小程序，不使用 WebView 包裹现有 PWA。
- 首页、八大学科入口、课程阅读、形成性自测、学习档案。
- 学习进度只保存在当前设备，不声称账号体系、云同步或跨设备恢复。
- 课程和题目保留 review-needed 状态，不声称已完成专家审校。
- 首期提供函数与变化、统计推断、力学与运动三个示例课程；其他学科内容将逐步迁移。
- 不接入外部 API，不收集身份、健康或其他敏感信息。

## 云端 CI/CD
工作流：`.github/workflows/wechat-miniprogram.yml`

- Pull Request / main 分支涉及小程序源文件时，自动执行项目测试、脚本检查、小程序 JS 语法检查和目录/路由校验。
- 成功后保存 7 天的小程序源代码检查包。该 ZIP 是源码归档，不是微信编译包。
- 微信开发版本上传仅能通过手动触发工作流，并且默认关闭；必须显式选择 `upload_to_wechat=true`，并单独确认 `confirm_product_identity=true`。
- 上传任务会再次校验 AppID、`miniprogram/` 根目录、`app.json`、版本号、描述长度及 PEM 私钥外形；身份确认或任一校验失败都会在上传前终止。
- 上传使用微信官方 `miniprogram-ci`，版本号默认按 `0.1.<GitHub run number>` 生成。
- 上传私钥只能保存在 GitHub 仓库 Settings → Secrets and variables → Actions 的 `WECHAT_PRIVATE_KEY`，不能提交到仓库、Issue、PR 或日志。
- GitHub-hosted runner 的出口 IP 并非固定。微信代码上传 IP 白名单若启用，必须采用受控且固定出口 IP 的 runner/网络方案；不得为了方便擅自关闭白名单。当前免费 GitHub-hosted runner 未经验证不能保证能直接通过微信 IP 白名单。
- 在私钥尚未配置、IP 白名单未解决前，自动验证仍可运行，但自动上传不可用。

## 平台配置与发布门槛
1. 可通过微信开发者工具本地打开项目进行 GUI 编译、交互调试和真机预览；云端 `miniprogram-ci` 可承担 CI 编译/上传，不等同于完成了真实设备验收。
2. 当前账号未完成微信认证，隐私保护指引此前显示未更新；提审前必须按真实 API 使用核验。
3. 本地/真机编译、基础交互、异常/空状态、窄屏布局和无障碍检查必须通过。
4. 验证本地学习记录读写、清除确认和数据丢失提示。
5. 先上传开发版本并由体验者验收，再提交审核；审核通过后才可发布。
6. 保留现有线上版本作为回滚依据，不删除历史版本。
7. AppSecret、开发者私钥、访问令牌或用户数据不得提交到 Git 仓库。

## 当前状态
- [x] 用户确认现有 AppID 分配给 Penny's Study。
- [x] 创建原生小程序目录与首期页面。
- [x] 增加 GitHub Actions 自动验证与手动门控上传工作流（待 PR 检查）。
- [ ] 配置上传私钥 Secret 与安全的固定出口 IP。
- [ ] 本地微信开发者工具编译与真机回归。
- [ ] 微信平台隐私/类目/认证核验。
- [ ] 上传开发版本。
- [ ] 体验验收。
- [ ] 提交审核。
- [ ] 审核通过并发布。

## 2026-12-24 发布核验补充

### 已核实的仓库侧状态
- GitHub 主分支最近已核验微信小程序 CI：run 51532564002（commit 798688b48556f11cddace6d52b9716c4b6d25ae6）成功；run 51532205057 亦成功。
- CI 成功只代表仓库脚本与源代码校验通过，不代表微信后台已收到开发版本，也不代表真机验收、审核或发布。
- 当前工作流只支持显式手动触发开发版上传；不会自动提交审核或发布线上版本。
- `project.config.json` 的 AppID 与上传工作流中的 AppID 均为 `wx096ca2c9165205cb`，属于本仓库 Penny's Study。

### 微信后台阻断项（未获得新后台证据前保持阻断）
- 账号此前显示微信认证未完成/已逾期；不得在未核验主体资格、类目要求和费用前自动缴费。
- 隐私保护指引此前显示未更新；须由账号管理员在公众平台按实际数据处理行为核验并提交。
- 账号当前名称此前记录为“是第欧根尼的雪仔啊”，与仓库产品名 Penny Science Lab 不一致。
- 账号已有线上版本备注此前记录为“物理化学趣味实验室”，而开发版本备注曾记录为“氢枢 HyHub”；这些历史信息表明账号曾承载不同产品身份。提审前必须由管理员确认当前线上产品、主体、服务类目、展示名称及本次提交内容确属同一产品。不得擅自改名或覆盖现有线上版本。

### 上传前安全门
- 必须确认 `WECHAT_PRIVATE_KEY` 已作为仓库 Actions Secret 安全配置；密钥不得进入代码、日志或聊天。
- 必须确认公众平台代码上传 IP 白名单允许实际运行上传任务的出口 IP。GitHub-hosted runner 出口 IP 不固定；不得为绕过失败而擅自关闭白名单。
- 上传前必须再次核对目标 AppID、仓库、版本号、描述和构建 commit。
- 上传成功后必须在公众平台开发版本中确认版本确实出现，再设置体验成员/体验版并完成真实手机验收。

### 提审与发布门
- 本仓库当前没有自动提审或正式发布步骤。不得把开发版上传视为提审或上线。
- 审核前需在公众平台完成隐私保护指引、服务类目、页面信息、用户生成内容/内容安全等适用声明的核验。
- 审核提交和正式发布由管理员在公众平台执行；只有后台明确显示审核通过，才可执行发布。
- 现有线上版本必须保留为回滚依据。未取得账号管理员对产品身份及审核资料的确认，不提交审核。

## 2026-12-24 上传门控加固

- 工作流新增默认关闭的产品身份确认输入，防止未确认现有 AppID 与 Penny Science Lab 产品归属时误上传。
- 上传前校验 `project.config.json` 的 AppID 必须严格等于 `wx096ca2c9165205cb`，并校验小程序根目录、`app.json`、SemVer 版本格式和 1–100 字符描述。
- 私钥通过 Node.js crypto.createPrivateKey 实际解析，并要求密钥类型为 RSA；不输出密钥内容。密钥仍只能存放在 GitHub Actions Secret。
- 这些门控仅降低误上传风险，不替代微信后台身份、IP 白名单、隐私声明、真机体验和人工审核确认。


## 2026-12-24 小程序隐私行为代码审计

### 当前仓库代码可确认的行为
- 学习进度、练习次数及最近一次练习结果写入微信小程序本机 Storage（键：`penny_mini_progress_v1`）；页面读取同一设备本地数据。
- 代码中未发现开发者服务器请求、文件上传/下载、账号登录/头像昵称/手机号获取、相册/相机/媒体选择、位置读取、剪贴板读取或云开发数据调用。
- 课程来源链接通过 `wx.setClipboardData` 写入系统剪贴板供用户主动复制；代码没有读取剪贴板内容。
- 本地学习记录可由用户在“学习档案”页面主动清除；清除操作仅重置本机学习进度、练习次数和练习历史。
- 以上结论基于仓库当前小程序 JavaScript 静态扫描，不代表微信客户端自身运行日志，也不替代微信平台审核或法律合规判断。

### 自动化回归
- 新增 `scripts/validate-wechat-privacy.cjs`，扫描小程序 JavaScript 中的网络传输、身份信息、媒体、位置、剪贴板读取及云开发接口调用。
- `npm run verify:wechat` 已纳入隐私行为扫描；GitHub Actions 对该审计脚本变更也会触发小程序 CI。
- 若未来新增上述能力，必须先更新真实数据处理清单、用户告知/授权流程和微信后台隐私保护指引，再调整扫描规则；不得为了让 CI 通过而直接移除拦截。

### 提交审核前的隐私声明核对
- 以最终构建代码和微信公众平台“用户隐私保护指引”后台页面为准，逐项确认是否涉及个人信息及适用接口。
- 目前产品功能设计为免注册、学习记录仅存本机；不得在隐私声明中写入云同步、账号画像、服务器保存或AI上传等未实现功能。
- 若平台后台将本机学习记录、系统剪贴板写入或其他运行行为归类为需声明事项，应按平台实际选项如实披露，不得仅凭静态扫描结果选择“未采集”。


## 2026-12-24 CI 与上传门最终复核

- 最新已核验运行 51532564002 的源码验证与归档 job 成功；开发版上传 job 因未启用手动上传开关而按设计跳过。
- 工作流上传前现已进行 RSA 私钥密码学解析，而非仅检查 PEM 文本标记。该检查只会在显式启用开发版上传后运行；本轮 CI 未读取或验证仓库 Secret 是否已配置。
- 当前不能据此确认微信开发版已上传。开发版上传仍受账号产品身份确认、有效密钥 Secret 和微信代码上传 IP 白名单约束。
- 历史账号名称、认证状态、隐私指引状态和线上版本信息均为旧后台记录；重新登录公众平台核验前，不作为当前事实。特别是产品名称与历史版本备注不一致，须先完成产品身份核对。


## 2026-12-24 本机间隔复习能力

- 小程序原生课程自测现按题目 ID（lessonId:questionIndex）写入答题复习记录，记录最近答题时间、下一次复习日期、间隔、复习次数和最近回忆结果。
- 首页展示到期复习入口；复习队列从八个学科的本机题目记录中按到期时间排序；学习档案展示待复习题目数量。
- 复习间隔复用主站的现行调度规则：答错/低质量回忆安排 1 天后复习；首次正确回忆安排 1 天后复习；后续正确回忆按既有间隔增长。FSRS-6 仍为主站的离线影子评估，不参与小程序实时排程。
- 小程序复习数据仅写入微信本地 Storage；不增加账号、服务端同步、外部 API 或 AI 上传。清除学习记录会同时清除复习计划。
- 所有课程和题目仍保持 review-needed，复习调度不代表内容完成专家审校，也不代表用户掌握度认证。
- 回归测试将小程序调度结果与 src/domain/index.js 的规范调度器按多个质量等级、历史间隔和时区格式逐项比对，防止算法漂移。


## 2026-12-24 增量：课程目录浏览

- 学科探索页改为完整课程目录，不再通过系统 ActionSheet 隐藏具体课程。
- 8 个学科直接展开 25 门课程卡片，显示学习目标摘要、知识图解标题、课程时长、内容节数、自测题数、来源发布方及学科审校状态。
- 课程完成状态从本机进度记录读取；不新增账号、同步或远程数据请求。
- 验证器对学科数量、课程数量、卡片字段、课程导航和本机进度展示执行运行时断言。


## 2026-12-25 增量：课程路由严格解析

- 课程详情页不再把缺失、空值或非字符串课程 ID 回退为默认的“函数与变化”课程。
- 缺失或未知课程 ID 显示明确空状态，不新增最近访问记录、不污染学习进度。
- 合法课程 ID 仍记录最近访问；进入自测时对路由参数执行 URI 编码。
- 自动验证覆盖缺失、空、非字符串、未知和合法课程 ID，并检查无关课程不会被静默打开。


## 2026-12-25 增量：原生小程序互动图解覆盖 25 门课程

- 小程序课程详情从静态步骤文字卡升级为图解优先的本地视觉学习区：每门课程展示独立 SVG 概念图、读图说明、关键关系，并提供 3 个可切换观察阶段。
- 复用主应用中 23 张与小程序课程主题匹配的原创 SVG 图解；新增铜—银原电池图和熔融氯化钠电解图，避免把原电池与电解混用。
- 所有 SVG 作为项目内静态资源打包；颜色、线型和字体样式直接写入 SVG 元素，不依赖 <style> 标签、CDN 或远程图片。
- 每个视觉步骤只切换本机说明和当前步骤状态，不生成模拟测量值。所有图均明确为原创概念示意，不是实测数据。
- 验证器要求 25 门课全部有独立 SVG 资源、完整替代文本与 3 个观察阶段；检查图片自包含、无远程引用、无脚本和外部对象。


## WeChat mini-program daily course discovery

The mini-program home page selects one recommendation from the structured local course catalog using the learner's local calendar date. Uncompleted lessons are preferred; once every available lesson is marked complete, the selector rotates through the full catalog in review mode. The selection is deterministic within the same local date and changes across adjacent days when the pool contains more than one lesson.

The recommendation card uses the selected lesson's existing local illustration, learning objective, title, domain, level, duration and review-status disclosure. It does not generate lesson content, claim mastery, call an external recommendation service, upload progress, or change the existing spaced-review schedule. The separate resume card continues to open the learner's most recently visited course.

Selection and completion remain on-device. An invalid local date or empty catalog returns an explicit unavailable result rather than a fabricated course.
