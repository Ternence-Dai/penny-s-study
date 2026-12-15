# Penny Science Lab — 科学知识平台架构与开源复用边界

## 产品定位

Penny Science Lab 从原有天文竞赛学习工具扩展为跨学科科学学习平台。原有星赛通题库、六类判分器、错题账本、间隔复习、天文模拟与离线 PWA 必须继续工作；天文学成为八大学科之一，不再限制整个产品的知识边界。

## 本次落地的纵向切片

- 新增独立「科学平台」导航入口与专属视觉系统，不覆盖原有天文学习流程。
- 八个学科领域：数学与统计、物理、化学、生命科学、计算机与人工智能、地球与环境科学、工程与材料、天文学与空间科学。
- 16 个结构化入门主题，包含学习问题、概念解释、实践任务、建议时长和难度层级。
- 主题完成标记与复习历史保存在当前浏览器本地；显示完成数量、复习覆盖和到期队列，不虚构跨设备同步或考试成绩。
- 主动回忆提供忘记/困难/良好/轻松四档自评，单个主题最近 100 次评价保存在本机。实际排期复用 `src/domain/index.js` 的 `nextReviewDate`；同时回放项目已有 FSRS-6 影子算法，显示默认参数估算，但绝不让影子间隔控制正式到期日期。损坏的整体档案、复习容器或复习条目都会锁定写入；存储写入失败也进入保护状态，原始 JSON 可导出时保留原文导出。
- 科学学习状态在整体 JSON 或嵌套复习历史异常时锁定写入，并提供原始记录导出；复习历史每主题滚动保留最近 100 次。
- OpenAlex 公共 Works API 检索真实学术作品元数据；本地缓存 6 小时、每次最多显示 6 条结果；外部记录以 DOM text 节点呈现，不将第三方元数据作为 HTML 执行。
- 科学数据实验台：PubChem PUG REST 查询分子式/分子量/IUPAC 名称，GBIF Occurrence API 查询最多 12 条带坐标物种记录；查询结果本地缓存 6 小时，可导出带来源字段的 CSV。NASA Exoplanet Archive 使用官方 TAP `ps` 表与 `default_flag=1` 生成 `TOP 12` 精确行星名查询链接；静态网页不直接 `fetch` TAP，避免假设其允许跨源响应读取；页面内数据表需要后续受控同源代理。
- 独立知识图谱领域模块：16 个概念节点、17 条先修/跨学科/应用关系；对节点缺失、关系端点错误和先修环路执行校验，并可计算目标主题的先修顺序。
- 科学实验记录本：问题、假设、自变量、因变量、控制变量、方法、观测、结论、不确定度和可选 HTTPS 来源；本地版本化保存，最多 50 条，可导出 JSON；发现损坏记录时锁定写入，避免覆盖原始内容。
- 13 个开放教材、浏览器 Notebook、交互模拟、科研文献、天文、化学、生物多样性、气候、机器学习、材料与全球发展数据资源入口。
- 新模块 JS/CSS/领域逻辑纳入 PWA install-time shell，缓存版本提升到 v48。
- 新增 validate-science-platform.cjs，并纳入 npm test 与统一 npm run verify。

## 开源项目对标与复用决策

| 项目/数据源 | 许可证/使用边界 | 借鉴或接入方式 |
|---|---|---|
| [Oppia](https://github.com/oppia/oppia) | Apache-2.0 | 采用交互式探索、学习者即时反馈和任务化学习模式；当前先以本地主题学习闭环落地，不复制整套 Angular/Python 服务端。 |
| [Jupyter Book](https://github.com/jupyter-book/jupyter-book) | BSD-3-Clause | 采用可计算教材、Markdown/Notebook、引用和可复现学习内容的组织思想；后续逐步接入 Notebook 实验。 |
| [JupyterLite](https://github.com/jupyterlite/jupyterlite) | BSD-3-Clause | 浏览器内运行 JupyterLab 与 Python 内核，作为下一阶段离线/低部署成本 Notebook 实验室候选；当前仅提供官方入口，未声称已自托管执行环境。 |
| [OpenStax](https://openstax.org/) | 各教材按其具体开放许可 | 作为系统教材来源入口；不得将不同教材的图文许可统一假定为 CC BY。 |
| [PhET](https://phet.colorado.edu/) | 各模拟项目须逐项核对 | 作为交互模拟入口；先链接原站，嵌入或镜像前核对具体模拟的许可、归属与技术要求。 |
| [OpenAlex](https://help.openalex.org/api/) | 元数据 CC0；API 有使用规则 | 已接入公共 Works API 的关键词检索；论文全文版权与开放获取状态另行判断。 |
| [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/) | 遵循 NASA/IPAC 使用和引用要求 | 天文数据实验入口；动态参数必须保留单位、数据日期和查询口径。 |
| [PubChem](https://pubchem.ncbi.nlm.nih.gov/) | 记录级来源和权利声明 | 化学结构与性质数据入口；不得省略上游记录和第三方数据来源。 |
| [GBIF](https://www.gbif.org/) | 逐条遵循 CC0 / CC BY / CC BY-NC 等记录许可 | 生物多样性数据入口；展示记录时必须保留来源与许可归属。 |
| [Our World in Data](https://ourworldindata.org/) | 多数内容 CC BY，具体内容需核对 | 全球健康、能源、环境和人口数据入口；引用时注明指标、单位、时间范围和来源。 |
| [UCI Machine Learning Repository](https://archive.ics.uci.edu/) | 数据集级许可 | 为机器学习实践提供可引用数据集；数据使用前逐条核对许可、引用要求和字段含义。 |
| [NASA Earthdata Search](https://search.earthdata.nasa.gov/) | 具体数据产品条款 | 通过空间范围、时间与主题发现地球观测数据；下载与再分发前按产品条款核对。 |
| [NOAA Climate Data Online](https://www.ncei.noaa.gov/cdo-web/) | 数据集与 NOAA 使用说明 | 历史气候和天气观测入口；保留站点、时间范围、观测字段和质量标记。 |
| [Materials Project](https://materialsproject.org/) | Materials Project Terms of Use；API 需用户密钥 | 材料计算性质与结构入口；密钥不得写入前端仓库或静态网页，未来应经安全后端代理。 |

## 科学内容质量门槛

1. 每个知识条目应有稳定 ID、学科、主题、难度、学习目标、来源、版本、更新时间和审核状态。
2. 事实、假设、模型、推断和观点必须区分；生成式 AI 输出不能自动升级为已核验知识。
3. 数据必须注明单位、时间范围、地理范围、采样/统计口径和许可。
4. 动态数据必须标注查询时间；不能把可变化的行星、卫星、物种或任务状态写成永久常数。
5. 科学实验要记录变量、控制条件、测量方法、误差和可重复性。
6. 用户学习记录与公开科学数据分离；本次主题完成标记只保存在本设备，不宣称云同步。

## 后续工程切片

- 学科知识图谱：当前已有首批 16 节点/17 关系的可执行模型，下一步扩大覆盖并增加学习目标、证据引用和掌握状态。
- 学习内容编辑器：Markdown/公式/引用/图片/交互模拟，并带版本与审核工作流。
- 主动回忆与间隔复习：科学主题已接入四档自评、当前 live `nextReviewDate` 排期和 FSRS-6 shadow 对照；下一步应先积累至少 30 条可比较记录，再评估是否需要调整 live scheduler，不能把未拟合的影子估算当成个人化 FSRS 模型。
- Notebook 实验室：实验记录本已落地；下一步评估自托管 JupyterLite，接入浏览器 Python/SQL、数据集导入、图表、计算单元和可复现导出。
- 科研证据库：文献、数据集、教材章节和实验结论之间可追溯关联。
- 个性化学习路径：依据先修知识、掌握证据和用户目标生成下一步任务；展示依据，不以黑箱分数代替学习诊断。
- 账户/跨设备同步：先定义隐私、冲突恢复和备份策略，再实现，不伪称现有 localStorage 已同步。

## 验收范围

本次版本只宣称已实现上述纵向切片；尚未实现的自托管 Notebook 执行环境、账号云同步、完整知识图谱、全量教材导入和教师协作不应在 UI 中伪装成已完成能力。
