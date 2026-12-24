const domains = [
  { id: "math", name: "数学与统计", en: "MATHEMATICS", icon: "∑", color: "#eaf0ff", topics: ["函数与变化", "统计推断"], topicSummary: "函数与变化 · 统计推断", available: true },
  { id: "physics", name: "物理", en: "PHYSICS", icon: "◉", color: "#e8f6f5", topics: ["力学与运动"], topicSummary: "力学与运动", available: true },
  { id: "chemistry", name: "化学", en: "CHEMISTRY", icon: "⚗", color: "#fff2e8", topics: ["反应计量", "原电池与电势", "电解与法拉第定律"], topicSummary: "反应计量 · 电池电势 · 电解定量", available: true },
  { id: "life", name: "生命科学", en: "LIFE SCIENCE", icon: "✳", color: "#edf7e9", topics: ["遗传信息流"], topicSummary: "细胞与遗传信息", available: true },
  { id: "computing", name: "计算机与人工智能", en: "COMPUTING & AI", icon: "⌘", color: "#f1edff", topics: ["算法基础"], topicSummary: "算法与复杂度", available: true },
  { id: "earth", name: "地球与环境科学", en: "EARTH & CLIMATE", icon: "◎", color: "#eaf4fb", topics: ["气候系统"], topicSummary: "天气、气候与能量平衡", available: true },
  { id: "engineering", name: "工程与材料", en: "ENGINEERING", icon: "⌁", color: "#f4f0e8", topics: ["反馈控制"], topicSummary: "工程系统与反馈控制", available: true },
  { id: "astronomy", name: "天文学与空间科学", en: "ASTRONOMY", icon: "✦", color: "#eef0fa", topics: ["太阳系与轨道"], topicSummary: "太阳系与行星轨道", available: true }
];

const lessons = {
  functions: {
    id: "functions", domainId: "math", domain: "数学与统计",
    title: "函数与变化：把现实关系写成可检验的模型",
    duration: "50–60 分钟", level: "基础", reviewStatus: "review-needed",
    objectives: ["识别自变量、因变量、定义域和值域。", "用表格、图像和解析式表达同一关系。", "根据变化率判断线性模型是否适用。"],
    visual: { title: "从观测到模型", caption: "先定义变量与单位，再检查模型是否适用于观测范围。", steps: ["明确输入与输出", "绘制数据图像", "估计变化率", "检查残差与边界"] },
    sections: [
      { title: "01 / 函数描述什么", body: "函数是一种对应规则：在给定定义域内，每个允许的输入 x 对应唯一的输出 y。建立模型前，先明确研究对象、输入、输出、单位和观察范围。" },
      { title: "02 / 用变化率识别关系", body: "线性模型常写为 y = kx + b。斜率 k 表示 x 每增加一个单位，y 平均改变多少。若 x 与 y 有单位，k 的单位必须是“y 的单位 / x 的单位”。" },
      { title: "03 / 模型需要边界", body: "拟合之后检查残差：残差 = 观测值 − 模型预测值。若残差呈现弯曲或周期规律，模型形式或遗漏变量可能有问题。不要把观测范围之外的外推当作事实。" }
    ],
    example: "实验小车在 0 s 时位于 0 m，5 s 时位于 10 m。若速度恒定，斜率 k = 10 / 5 = 2 m/s，模型为 s(t)=2t；预测 8 s 时位置为 16 m。该结论依赖恒速假设。",
    activity: "在安全、平整的短轨道上记录小车至少 6 个时刻的位置。绘制位置—时间图，计算区间速度，拟合线性模型，并说明测量不确定度和模型适用范围。",
    source: { title: "Precalculus 2e — Preface and learning objectives", publisher: "OpenStax", url: "https://openstax.org/books/precalculus-2e/pages/preface", checkedAt: "2026-12-16" },
    quiz: {"prompt":"在线性模型 y = kx + b 中，斜率 k 表示什么？","options":["每增加 1 个单位输入，输出平均改变 k 个单位","输入和输出必须相等","模型在任何范围内都准确","截距始终为 0"],"answer":0,"feedback":"斜率表示输入每增加一个单位时，输出的平均变化量；它具有明确的单位。","questions":[{"prompt":"在线性模型 y = kx + b 中，斜率 k 表示什么？","options":["每增加 1 个单位输入，输出平均改变 k 个单位","输入和输出必须相等","模型在任何范围内都准确","截距始终为 0"],"answer":0,"feedback":"斜率表示输入每增加一个单位时，输出的平均变化量；它具有明确的单位。"},{"prompt":"函数 y = 3x + 2 中，x = 4 时 y 等于多少？","options":["10","12","14","16"],"answer":2,"feedback":"代入 x = 4：y = 3 × 4 + 2 = 14。"},{"prompt":"当 x 从 1 增加到 3，y 从 2 增加到 8，区间平均变化率是多少？","options":["2","3","4","6"],"answer":1,"feedback":"平均变化率为 Δy / Δx = (8 − 2) / (3 − 1) = 3。"},{"prompt":"在数据拟合中，残差通常定义为哪一个量？","options":["观测值减去模型预测值","模型预测值减去样本均值","自变量减去因变量","两个观测值的乘积"],"answer":0,"feedback":"残差 = 观测值 − 模型预测值；残差结构可帮助判断模型是否遗漏系统性规律。"}]}
  },
  statistics: {
    id: "statistics", domainId: "math", domain: "数学与统计",
    title: "统计推断：从有限样本表达不确定性",
    duration: "55–65 分钟", level: "基础 → 进阶", reviewStatus: "review-needed",
    objectives: ["区分总体、样本、参数与统计量。", "计算均值、中位数和样本标准差。", "解释置信区间与 p 值的正确含义。"],
    visual: { title: "从数据到推断", caption: "样本统计量并不等于总体参数；抽样设计决定推断边界。", steps: ["定义目标总体", "设计抽样方案", "描述样本分布", "报告不确定性"] },
    sections: [
      { title: "01 / 数据如何产生", body: "总体是希望描述的全部对象，样本是实际观测的一部分。统计推断必须同时考虑抽样设计、测量过程和不确定性。便利抽样可能产生覆盖不足和选择偏差。" },
      { title: "02 / 中心与离散程度", body: "样本均值 x̄ = Σxᵢ/n；样本标准差 s = √[Σ(xᵢ−x̄)²/(n−1)]。标准差描述观测值的离散程度，标准误描述估计量的抽样波动，两者不能混用。" },
      { title: "03 / 正确解释推断", body: "p 值是在零假设及模型假设成立时，得到当前或更极端检验统计量的概率。它不是零假设为真的概率，也不等于效应大小。" }
    ],
    example: "测量值为 2、4、4、6。均值为 4，偏差平方和为 8，样本方差为 8/3，样本标准差约为 1.633。",
    activity: "选择一份公开数据，记录数据来源、总体定义和变量单位。比较随机抽样与便利抽样的样本均值、离散程度，并讨论偏差。",
    source: { title: "1.1 Definitions of Statistics, Probability, and Key Terms", publisher: "OpenStax", url: "https://openstax.org/books/introductory-statistics-2e/pages/1-1-definitions-of-statistics-probability-and-key-terms", checkedAt: "2026-12-16" },
    quiz: {"prompt":"样本标准差主要描述什么？","options":["样本均值的抽样波动","样本观测值的离散程度","总体参数为真的概率","样本量本身"],"answer":1,"feedback":"样本标准差描述样本观测值的离散程度；标准误描述估计量的抽样波动。","questions":[{"prompt":"样本标准差主要描述什么？","options":["样本均值的抽样波动","样本观测值的离散程度","总体参数为真的概率","样本量本身"],"answer":1,"feedback":"样本标准差描述样本观测值的离散程度；标准误描述估计量的抽样波动。"},{"prompt":"数据 3、5、7 的算术平均数是多少？","options":["3","4","5","7"],"answer":2,"feedback":"均值为 (3 + 5 + 7) / 3 = 5。"},{"prompt":"计算样本方差时，为什么通常除以 n − 1？","options":["为了让结果总是小于均值","这是样本方差的自由度修正","因为样本量必须是奇数","为了消除所有测量误差"],"answer":1,"feedback":"样本均值由同一组数据估计，使用 n − 1 是常见的自由度修正，使样本方差成为总体方差的无偏估计。"},{"prompt":"p 值为 0.03，最恰当的解释是什么？","options":["零假设为真的概率是 3%","备择假设为真的概率是 97%","在零假设和模型假设成立时，观察到当前或更极端统计量的概率为 3%","结果的实际效应大小为 3%"],"answer":2,"feedback":"p 值是条件概率，不是零假设为真的概率，也不直接表达效应大小或实际重要性。"}]}
  },
  mechanics: {
    id: "mechanics", domainId: "physics", domain: "物理",
    title: "力学与运动：从运动描述到受力解释",
    duration: "55–65 分钟", level: "基础", reviewStatus: "review-needed",
    objectives: ["区分位置、位移、路程、速度和加速度。", "从位置—时间图读取运动信息。", "应用牛顿运动定律。"],
    visual: { title: "描述运动，再解释原因", caption: "运动学描述如何运动；动力学研究合力与运动变化的关系。", steps: ["选定参考系", "记录位置与时间", "计算速度和加速度", "绘制受力图"] },
    sections: [
      { title: "01 / 先描述运动", body: "位置 x(t) 描述物体相对参考点的位置；位移是位置变化，路程是实际轨迹长度。速度有方向，速率没有方向。选择参考系和正方向是建模的第一步。" },
      { title: "02 / 恒加速度模型", body: "当加速度近似恒定，可使用 v=v₀+at、x=x₀+v₀t+½at²。若加速度明显变化，不能直接套用恒加速度公式。" },
      { title: "03 / 力与加速度", body: "牛顿第二定律为 ΣF=ma。自由体图只画选定物体受到的外力；作用力与反作用力作用在不同物体上。" }
    ],
    example: "若小车初速度为 1 m/s，恒加速度为 0.5 m/s²，经过 4 s 后速度 v=1+0.5×4=3 m/s。",
    activity: "用手机视频记录小车运动，标定长度尺度后读取位置数据，绘制速度—时间图，并说明视频帧率与像素标定带来的误差。",
    source: { title: "5.3 Newton’s Second Law", publisher: "OpenStax", url: "https://openstax.org/books/university-physics-volume-1/pages/5-3-newtons-second-law", checkedAt: "2026-12-16" },
    quiz: {"prompt":"位置—时间图像的斜率表示什么？","options":["物体的速度","物体的质量","物体受到的合力","物体的加速度变化率"],"answer":0,"feedback":"位置—时间图像的斜率对应速度；速度—时间图像的斜率才对应加速度。","questions":[{"prompt":"位置—时间图像的斜率表示什么？","options":["物体的速度","物体的质量","物体受到的合力","物体的加速度变化率"],"answer":0,"feedback":"位置—时间图像的斜率对应速度；速度—时间图像的斜率才对应加速度。"},{"prompt":"物体在 4 s 内沿正方向从 2 m 移动到 14 m，区间平均速度是多少？","options":["2 m/s","3 m/s","4 m/s","12 m/s"],"answer":1,"feedback":"平均速度 = 位移 / 时间 = (14 − 2) / 4 = 3 m/s。"},{"prompt":"质量为 2 kg 的物体受到 6 N 合力，其加速度是多少？","options":["2 m/s²","3 m/s²","6 m/s²","12 m/s²"],"answer":1,"feedback":"根据 ΣF = ma，a = 6 / 2 = 3 m/s²。"},{"prompt":"速度—时间图像的斜率表示什么？","options":["位置","动量","加速度","合力"],"answer":2,"feedback":"速度对时间的变化率是加速度；图像面积则对应该时间段的位移。"}]}
  },
  reactions: {
    id: "reactions", domainId: "chemistry", domain: "化学",
    title: "反应计量：用守恒关系计算反应物与产物",
    duration: "45–55 分钟", level: "基础", reviewStatus: "review-needed",
    objectives: ["用原子守恒配平化学方程式。", "从配平系数读取物质的量比例。", "根据给定投料识别限量试剂。"],
    visual: { title: "从方程式到产量", caption: "配平系数代表粒子数比例，也代表物质的量比例。", steps: ["写出反应物与产物", "配平原子数", "转换为摩尔数", "识别限量试剂"] },
    sections: [
      { title: "01 / 方程式必须守恒", body: "化学反应前后元素种类与各元素原子总数保持不变。配平方程式时改变物质前的系数，不改变化学式中的下标。" },
      { title: "02 / 系数表示摩尔比例", body: "配平后的系数给出反应物与产物之间的化学计量比例。把已知质量转换为物质的量后，才能用比例关系计算理论产量。" },
      { title: "03 / 限量试剂决定上限", body: "限量试剂是按反应比例最先耗尽的反应物，它决定在当前投料和反应方程式假设下可形成的理论产量。实际产量还会受副反应、转化率和分离损失影响。" }
    ],
    example: "反应 2H₂ + O₂ → 2H₂O。若有 4 mol H₂ 和 1 mol O₂，1 mol O₂ 只需要 2 mol H₂，因此 O₂ 是限量试剂，理论上生成 2 mol H₂O，剩余 2 mol H₂。",
    activity: "使用无害的纸片或积木分别代表不同原子，按配平方程式组合反应物与产物。再给定不同摩尔数，判断限量试剂并写出理论产量。",
    source: { title: "4.3 Reaction Stoichiometry", publisher: "OpenStax", url: "https://openstax.org/books/chemistry-2e/pages/4-3-reaction-stoichiometry", checkedAt: "2026-12-16" },
    quiz: {"prompt":"在反应 2H₂ + O₂ → 2H₂O 中，2 mol H₂ 完全反应需要多少 mol O₂？","options":["0.5 mol","1 mol","2 mol","4 mol"],"answer":1,"feedback":"配平系数给出 H₂ 与 O₂ 的摩尔比为 2:1，因此 2 mol H₂ 需要 1 mol O₂。","questions":[{"prompt":"在反应 2H₂ + O₂ → 2H₂O 中，2 mol H₂ 完全反应需要多少 mol O₂？","options":["0.5 mol","1 mol","2 mol","4 mol"],"answer":1,"feedback":"配平系数给出 H₂ 与 O₂ 的摩尔比为 2:1，因此 2 mol H₂ 需要 1 mol O₂。"},{"prompt":"方程式 H₂ + O₂ → H₂O 配平后，H₂、O₂、H₂O 的系数依次是什么？","options":["1、1、1","2、1、2","1、2、1","2、2、1"],"answer":1,"feedback":"配平后为 2H₂ + O₂ → 2H₂O，反应前后氢、氧原子数分别守恒。"},{"prompt":"反应 2H₂ + O₂ → 2H₂O 中，若只有 2 mol H₂ 和 2 mol O₂，限量试剂是什么？","options":["H₂","O₂","H₂O","无法判断"],"answer":0,"feedback":"2 mol H₂ 只需要 1 mol O₂，因此 H₂ 先耗尽，是限量试剂。"},{"prompt":"36 g 水约等于多少 mol？（H₂O 摩尔质量取 18 g/mol）","options":["0.5 mol","1 mol","2 mol","18 mol"],"answer":2,"feedback":"物质的量 n = m / M = 36 / 18 = 2 mol。"}]}
  },
  galvanic: {
    id: "galvanic", domainId: "chemistry", domain: "化学",
    title: "原电池：把自发氧化还原反应转化为电能",
    duration: "50–60 分钟", level: "基础 → 进阶", reviewStatus: "review-needed",
    objectives: ["拆分氧化与还原半反应，并识别阳极和阴极。", "解释电子在外电路中的流向，以及盐桥维持电中性的作用。", "用阴极与阳极的标准还原电势差计算标准电池电势。"],
    visual: { title: "从氧化还原到电能", caption: "原电池把空间分开的氧化与还原过程连接成外电路；此流程图是概念示意，不按比例绘制。", steps: ["拆分氧化与还原半反应", "电子经外电路由阳极流向阴极", "盐桥离子迁移维持溶液电中性", "用阴极减阳极计算电池电势"] },
    sections: [
      { title: "01 / 两个半反应组成一个电池反应", body: "原电池（又称伏打电池）利用自发氧化还原反应输出电能。阳极发生氧化，释放电子；阴极发生还原，接收电子。以铜—银离子体系为例：铜在阳极变成 Cu²⁺ 并释放电子，Ag⁺ 在阴极获得电子并形成银。把两个半反应相加时，电子必须完全抵消。"},
      { title: "02 / 外电路与盐桥承担不同任务", body: "在原电池外电路中，电子从阳极流向阴极；常规电流方向与电子流方向相反。盐桥或多孔隔膜允许离子迁移，帮助两侧溶液维持电中性。电子通过外部导线传输，不是通过盐桥在两半电池之间传输。"},
      { title: "03 / 用还原电势计算电池电势", body: "标准电池电势按 E°cell = E°cathode − E°anode 计算，其中两项都使用表列的标准还原电势。计算电势差时不要再乘以半反应的化学计量系数，因为电势不是按反应系数缩放的广延量。在标准状态与该反应方向下，E°cell 为正表示反应方向具有热力学自发性。"}
    ],
    example: "铜—银原电池的标准还原电势约为 E°(Ag⁺/Ag)=+0.7996 V、E°(Cu²⁺/Cu)=+0.3400 V。铜为阳极、银为阴极，因此 E°cell = 0.7996 − 0.3400 = +0.4596 V。总反应为 Cu(s) + 2Ag⁺(aq) → Cu²⁺(aq) + 2Ag(s)。该电势计算适用于所述标准状态，不代表任意浓度下的实际端电压。",
    activity: "用两种颜色的纸卡分别表示电子和溶液离子，画出铜—银原电池的两半电池、外部导线和盐桥。标出阳极、阴极、氧化、还原和电子流向；随后用给定的两个标准还原电势计算 E°cell。不要使用未知浓度或不明来源的化学溶液做家庭实验。",
    source: { title: "17.3 Electrode and Cell Potentials", publisher: "OpenStax Chemistry 2e", url: "https://openstax.org/books/chemistry-2e/pages/17-3-electrode-and-cell-potentials", checkedAt: "2026-12-24" },
    quiz: {"prompt":"原电池的外电路中，电子通常从哪里流向哪里？","options":["从阳极流向阴极","从阴极流向阳极","从盐桥流向阳极","电子只在溶液内部移动"],"answer":0,"feedback":"原电池阳极发生氧化并释放电子，电子经外部导线流向发生还原的阴极。","questions":[{"prompt":"原电池的外电路中，电子通常从哪里流向哪里？","options":["从阳极流向阴极","从阴极流向阳极","从盐桥流向阳极","电子只在溶液内部移动"],"answer":0,"feedback":"原电池阳极发生氧化并释放电子，电子经外部导线流向发生还原的阴极。"},{"prompt":"在原电池中，阳极发生哪一种反应？","options":["还原，获得电子","氧化，释放电子","酸碱中和","沉淀溶解"],"answer":1,"feedback":"阳极定义为发生氧化的电极；在原电池中，氧化产生的电子进入外电路。"},{"prompt":"盐桥或多孔隔膜在原电池中的主要作用是什么？","options":["让电子直接穿过溶液连接两电极","允许离子迁移以帮助维持两侧溶液电中性","替代外部导线传输电子","持续产生新的反应物"],"answer":1,"feedback":"盐桥允许离子迁移以维持电荷平衡；电子则经外部导线从阳极流向阴极。"},{"prompt":"若 E°cathode = +0.80 V、E°anode = +0.34 V，标准电池电势是多少？","options":["+1.14 V","−0.46 V","+0.46 V","+0.34 V"],"answer":2,"feedback":"E°cell = E°cathode − E°anode = 0.80 − 0.34 = +0.46 V；两项均使用标准还原电势。"}]}
  },
  cell: {
    id: "cell", domainId: "life", domain: "生命科学",
    title: "遗传信息流：从 DNA 序列到蛋白质",
    duration: "45–55 分钟", level: "基础", reviewStatus: "review-needed",
    objectives: ["区分 DNA、RNA 与蛋白质的角色。", "描述转录与翻译的基本方向。", "解释密码子如何对应氨基酸或终止信号。"],
    visual: { title: "基因表达路径", caption: "这是细胞基因表达的简化示意，不代表所有 RNA 的功能。", steps: ["DNA 保存序列信息", "转录形成 RNA", "核糖体读取密码子", "连接氨基酸形成多肽"] },
    sections: [
      { title: "01 / DNA 保存遗传信息", body: "DNA 的核苷酸序列提供遗传信息。基因是具有功能信息的 DNA 片段，但并不是所有 DNA 序列都编码蛋白质。" },
      { title: "02 / 转录生成 RNA", body: "在转录过程中，RNA 聚合酶以 DNA 模板链为依据合成 RNA。对于蛋白质编码基因，成熟 mRNA 会携带供核糖体读取的密码子序列。" },
      { title: "03 / 翻译连接氨基酸", body: "核糖体按 mRNA 上的三联体密码子读取信息，tRNA 参与递送相应氨基酸。起始、延伸和终止信号共同决定多肽链的合成过程。" }
    ],
    example: "以标准遗传密码为例，mRNA 序列 AUG-GGC-UAA 中，AUG 是起始密码子并编码甲硫氨酸，GGC 编码甘氨酸，UAA 是终止密码子。",
    activity: "用三种颜色的卡片分别表示 DNA 模板、mRNA 密码子和氨基酸。将一段短 mRNA 按三个碱基分组，并使用公开遗传密码表查找对应关系。",
    source: { title: "15.1 The Genetic Code", publisher: "OpenStax", url: "https://openstax.org/books/biology-2e/pages/15-1-the-genetic-code", checkedAt: "2026-12-16" },
    quiz: {"prompt":"蛋白质编码基因的转录产物 mRNA 主要在下一步中被什么结构读取？","options":["核糖体","细胞壁","线粒体外膜","高尔基体"],"answer":0,"feedback":"核糖体读取 mRNA 的密码子，并在 tRNA 参与下连接氨基酸形成多肽。","questions":[{"prompt":"蛋白质编码基因的转录产物 mRNA 主要在下一步中被什么结构读取？","options":["核糖体","细胞壁","线粒体外膜","高尔基体"],"answer":0,"feedback":"核糖体读取 mRNA 的密码子，并在 tRNA 参与下连接氨基酸形成多肽。"},{"prompt":"mRNA 上一个密码子通常由多少个核苷酸组成？","options":["1 个","2 个","3 个","4 个"],"answer":2,"feedback":"标准遗传密码以三个核苷酸为一个密码子读取。"},{"prompt":"在标准遗传密码中，AUG 通常承担什么角色？","options":["常见起始密码子，并编码甲硫氨酸","唯一终止密码子","DNA 复制引物","脂质合成信号"],"answer":0,"feedback":"AUG 通常是翻译起始密码子，也编码甲硫氨酸；不同生物或细胞环境可能存在起始规则差异。"},{"prompt":"翻译过程中，tRNA 的主要作用是什么？","options":["复制 DNA","把氨基酸递送到核糖体并通过反密码子识别密码子","合成细胞膜","分解核糖体"],"answer":1,"feedback":"tRNA 通过反密码子与 mRNA 密码子配对，并携带相应氨基酸参与多肽合成。"}]}
  },
  algorithms: {
    id: "algorithms", domainId: "computing", domain: "计算机与人工智能",
    title: "算法基础：理解二分查找与计算复杂度",
    duration: "40–50 分钟", level: "基础", reviewStatus: "review-needed",
    objectives: ["解释算法是有限且明确的步骤序列。", "说明二分查找要求输入有序。", "用数量级描述算法随输入规模增长的成本。"],
    visual: { title: "二分查找如何缩小范围", caption: "每一步保留可能包含目标值的一半区间；数据必须预先有序。", steps: ["确认数据已排序", "比较中间元素", "丢弃不可能的一半", "重复直到找到或区间为空"] },
    sections: [
      { title: "01 / 算法需要明确输入与输出", body: "算法是解决问题的有限步骤序列。描述算法时要说明输入格式、输出含义、前置条件，以及无法得到结果时如何结束。" },
      { title: "02 / 二分查找的前置条件", body: "二分查找通过比较中间元素决定继续搜索哪一半区间。它依赖数据已按同一比较规则排序；在未排序列表上直接使用，会丢失正确性保证。" },
      { title: "03 / 复杂度描述增长趋势", body: "若每一步把候选范围减半，所需比较次数随输入规模的对数增长，时间复杂度为 O(log n)。复杂度是增长阶数描述，不等于具体设备上的运行秒数。" }
    ],
    example: "在 64 个已排序元素中进行二分查找，每次比较后最多保留约一半候选项。比较次数按对数级增长，而不是逐个扫描全部 64 项。",
    activity: "用纸条写出 1 到 64 的有序数字。请一位同伴随机选一个数字，你每次只能猜中间值并根据“大了/小了”缩小区间，记录比较次数，再与线性查找对比。",
    source: { title: "Data and Algorithm Analysis — OpenDSA", publisher: "Virginia Tech OpenDSA", url: "https://opendsa-server.cs.vt.edu/OpenDSA/Books/Catalog/html/AAIntro.html", checkedAt: "2026-12-16" },
    quiz: {"prompt":"二分查找要保持正确性，最关键的前置条件是什么？","options":["列表必须按同一比较规则排序","列表必须包含偶数个元素","每个元素必须是整数","列表必须恰好有 64 个元素"],"answer":0,"feedback":"二分查找依赖有序性，才能根据中间值的比较结果安全地排除一半候选区间。","questions":[{"prompt":"二分查找要保持正确性，最关键的前置条件是什么？","options":["列表必须按同一比较规则排序","列表必须包含偶数个元素","每个元素必须是整数","列表必须恰好有 64 个元素"],"answer":0,"feedback":"二分查找依赖有序性，才能根据中间值的比较结果安全地排除一半候选区间。"},{"prompt":"当输入规模 n 翻倍时，O(log n) 算法的增长通常如何变化？","options":["工作量翻倍","工作量增加一个常数量级","工作量变为 n²","工作量不再变化"],"answer":1,"feedback":"对数复杂度在输入规模翻倍时只增加约一个常数级的迭代次数。"},{"prompt":"哪一种查找方法通常不要求列表预先排序？","options":["二分查找","线性查找","按中间值丢弃区间","基于有序索引的查找"],"answer":1,"feedback":"线性查找可以逐项检查未排序数据；二分查找需要有序性来保证排除区间的正确性。"},{"prompt":"在 128 个有序元素中，标准二分查找最坏情况下最多需要多少次比较？","options":["4 次","7 次","8 次","128 次"],"answer":2,"feedback":"对常见的区间折半实现，128 个候选元素最坏情况下需要 8 次比较；复杂度仍为 O(log n)。"}]}
  },
  climate: {
    id: "climate", domainId: "earth", domain: "地球与环境科学",
    title: "气候系统：从天气波动理解长期能量平衡",
    duration: "45–55 分钟", level: "基础", reviewStatus: "review-needed",
    objectives: ["区分单次天气事件与长期气候统计特征。", "描述地球吸收与释放能量的基本路径。", "解释温室气体对地球辐射能量收支的影响。"],
    visual: { title: "地球能量收支", caption: "概念图展示能量路径，不是按比例绘制的实测能量通量。", steps: ["太阳短波辐射到达", "地表与大气吸收能量", "地球向外释放长波辐射", "大气成分影响能量交换"] },
    sections: [
      { title: "01 / 天气与气候不是同一尺度", body: "天气描述某地较短时间内的大气状态；气候描述一个地区或地球系统在较长时期内的统计特征，包括平均状态、变率和极端事件特征。一次冷空气过程不能单独说明长期气候趋势。" },
      { title: "02 / 地球持续交换能量", body: "地球系统接收太阳短波辐射，并通过地表和大气吸收、反射、储存与传输能量。地球也以长波红外辐射向外释放能量，能量收支变化会影响气候状态。" },
      { title: "03 / 温室效应与证据", body: "水汽、二氧化碳等温室气体能够吸收并向各方向发射部分地球长波辐射，从而改变地表—大气系统的能量交换。评估趋势需要长期观测、明确基准期并考虑自然变率与测量不确定性。" }
    ],
    example: "一周的气温记录只能描述短期天气变化。若要研究几十年的区域升温，需要统一测量定义和时间序列，检查观测覆盖、基准期、长期趋势及不确定性。",
    activity: "从 NASA Climate Change 数据页面选择一条长期气候序列，记录指标定义、时间范围、单位与基准期。画出时间序列，并用自己的话区分短期波动和长期变化。",
    source: { title: "Climate Change — NASA Science", publisher: "NASA", url: "https://science.nasa.gov/climate-change/", checkedAt: "2026-12-16" },
    quiz: {"prompt":"判断气候变化趋势时，哪种证据最合适？","options":["某一天的最高气温","单次寒潮是否发生","定义一致且覆盖较长时期的观测序列","一张没有时间信息的天气照片"],"answer":2,"feedback":"长期气候趋势需要可比较的长期数据，并说明指标、时间范围、基准期和不确定性。","questions":[{"prompt":"判断气候变化趋势时，哪种证据最合适？","options":["某一天的最高气温","单次寒潮是否发生","定义一致且覆盖较长时期的观测序列","一张没有时间信息的天气照片"],"answer":2,"feedback":"长期气候趋势需要可比较的长期数据，并说明指标、时间范围、基准期和不确定性。"},{"prompt":"气候与天气最核心的区别是什么？","options":["天气只发生在海洋","气候描述较长时期的统计特征，天气描述较短时期的大气状态","气候只描述温度","天气不受大气环流影响"],"answer":1,"feedback":"气候关注长期平均状态、变率和极端特征；单次天气事件不能独立代表长期气候趋势。"},{"prompt":"地球系统主要以哪种辐射形式向外释放能量？","options":["短波紫外辐射","长波红外辐射","可见光反射全部能量","无线电信号"],"answer":1,"feedback":"地球吸收太阳能量后，主要以长波红外辐射向外释放能量。"},{"prompt":"温室气体影响地球能量收支的重要机制是什么？","options":["完全阻断太阳短波辐射","吸收并向各方向发射部分地球长波辐射","停止海洋蒸发","使地球重力减小"],"answer":1,"feedback":"温室气体参与吸收和发射地球长波辐射，改变地表与大气之间的能量交换。"}]}
  },
  systems: {
    id: "systems", domainId: "engineering", domain: "工程与材料",
    title: "工程系统：用反馈控制让设备接近目标状态",
    duration: "50–60 分钟", level: "基础", reviewStatus: "review-needed",
    objectives: ["识别设定值、测量值、误差、控制器与执行器。", "区分开环控制与闭环反馈控制。", "说明传感器延迟、噪声和执行器限幅的影响。"],
    visual: { title: "闭环控制结构", caption: "控制器根据设定值与测量值之差调整输入，传感器再反馈实际状态。", steps: ["设定目标值", "传感器测量输出", "计算偏差", "控制器调整执行器"] },
    sections: [
      { title: "01 / 系统由边界和变量定义", body: "工程系统可用输入、状态、输出、扰动和边界来描述。建模前先说明研究对象、测量位置、单位和时间尺度，避免把系统外部条件误当作内部状态。" },
      { title: "02 / 闭环反馈如何工作", body: "闭环控制将测量值与设定值比较，形成误差；控制器根据误差决定控制动作，执行器改变被控过程，传感器再测量新的输出。开环控制没有使用输出反馈来修正动作。" },
      { title: "03 / 真实系统有约束", body: "传感器可能有噪声、偏置和延迟；执行器有速度、范围和安全限制。控制效果不能只看设定值，还应检查超调、稳定时间、稳态误差和保护条件。" }
    ],
    example: "恒温水浴的目标温度设为 40 °C。传感器测到 37 °C，控制器据此增加加热功率；当温度接近设定值时，控制器降低功率。真实控制策略还需避免过冲并满足设备安全限制。",
    activity: "用纸笔画出恒温水浴的闭环结构，标注设定值、温度传感器、控制器、加热器和扰动。再讨论传感器读数滞后或执行器功率受限时会发生什么。",
    source: { title: "Systems and Controls — Course Home, Lecture Notes and Assignments", publisher: "MIT OpenCourseWare", url: "https://ocw.mit.edu/courses/2-04a-systems-and-controls-spring-2013/", checkedAt: "2026-12-16" },
    quiz: {"prompt":"闭环控制相对于开环控制最关键的区别是什么？","options":["闭环控制使用测量输出反馈来修正控制动作","闭环控制不需要传感器","闭环控制不受扰动影响","闭环控制只能用于机械设备"],"answer":0,"feedback":"闭环控制会把测量输出反馈给控制器，用偏差来调整控制动作；它并不意味着系统没有扰动或测量误差。","questions":[{"prompt":"闭环控制相对于开环控制最关键的区别是什么？","options":["闭环控制使用测量输出反馈来修正控制动作","闭环控制不需要传感器","闭环控制不受扰动影响","闭环控制只能用于机械设备"],"answer":0,"feedback":"闭环控制会把测量输出反馈给控制器，用偏差来调整控制动作；它并不意味着系统没有扰动或测量误差。"},{"prompt":"闭环温控系统中，控制误差通常由哪两个量比较得到？","options":["目标设定值与传感器测量值","电源电压与设备重量","设备成本与运行时间","两个执行器的额定功率"],"answer":0,"feedback":"控制器比较设定值和反馈测量值，得到误差后计算控制动作。"},{"prompt":"温度传感器存在明显测量延迟时，闭环控制可能出现什么风险？","options":["系统永远不需要调节","控制动作滞后，可能增加超调或振荡风险","测量误差必定为零","执行器自动获得更高功率"],"answer":1,"feedback":"延迟使控制器依据过时状态调节，可能削弱稳定性并增加超调或振荡风险。"},{"prompt":"开环控制和闭环控制的关键区别是什么？","options":["开环不使用输出反馈来修正控制动作","开环一定更精确","闭环不需要执行器","闭环只适用于温度系统"],"answer":0,"feedback":"开环控制不根据测量输出修正动作；闭环控制将输出反馈用于调节。"}]}
  },
  electrolysis: {
    id: "electrolysis", domainId: "chemistry", domain: "化学",
    title: "电解与法拉第定律：从电荷量估算产物质量",
    duration: "50–60 分钟", level: "基础 → 进阶", reviewStatus: "review-needed",
    objectives: ["把电流和通电时间转换为通过的电荷量。", "根据半反应中的电子计量关系计算产物物质的量。", "区分 100% 电流效率下的理论产量与考虑法拉第效率后的估算产量。"],
    visual: { title: "从电流到理论产量", caption: "本流程图描述定量计算链，不表示真实电解装置或可直接执行的实验参数。", steps: ["记录恒定电流 I 与时间 t", "计算电荷量 Q = It", "用法拉第常数换算电子物质的量", "按半反应电子数 z 求产物量", "用法拉第效率 η 修正理论质量"] },
    sections: [
      { title: "01 / 电流和时间决定通过的电荷", body: "电流 I 表示单位时间通过截面的电荷量。若电流近似恒定，通电时间为 t，则总电荷量 Q = It，单位为库仑（C）。若电流随时间改变，应对 I(t) 积分；不能把变化电流简单当作恒定电流。"},
      { title: "02 / 电子计量关系决定产物量", body: "法拉第常数 F 约为 96485 C·mol⁻¹，表示每摩尔电子所对应的电荷量。电子物质的量 n(e⁻) = Q/F。若目标产物的半反应每生成 1 mol 产物需要 z mol 电子，则理想产物物质的量 n(product) = Q/(zF)。z 必须来自正确配平的半反应，而不是任意选择。"},
      { title: "03 / 理论质量与实际效率不同", body: "目标产物的理论质量为 mₜₕ = MIt/(zF)，其中 M 是产物摩尔质量。若法拉第效率为 η（0–1），用于目标产物的电荷比例可用 m ≈ ηMIt/(zF) 估算。副反应、传质限制、电极状态和产物损失都会使实际结果偏离理想理论值；效率修正不是对真实实验数据的替代。"}
    ],
    example: "以银离子还原为例：Ag⁺ + e⁻ → Ag，故 z = 1。若恒定电流 I = 10.23 A、时间 t = 3600 s，Q = 10.23 × 3600 = 36828 C；n(e⁻) = 36828 / 96485.33212 ≈ 0.3817 mol。取 M(Ag) = 107.8682 g/mol，100% 法拉第效率下理论银质量约 41.17 g；若仅作 75% 效率情景估算，则约 30.88 g。该数值是模型计算，不是实测沉积结果或实验建议。",
    activity: "使用纸笔或电子表格做三个情景：固定电流与时间，分别改变电子转移数 z 和法拉第效率 η。检查产物质量是否随电流、时间和效率线性变化，是否随 z 增大而减小。只做数据和方程推演，不搭建或运行电解装置。",
    source: { title: "17.7 Electrolysis", publisher: "OpenStax Chemistry 2e", url: "https://openstax.org/books/chemistry-2e/pages/17-7-electrolysis", checkedAt: "2026-12-24" },
    quiz: {"prompt":"若电流恒定，电流 I 通过时间 t 对应的总电荷量 Q 是什么？","options":["Q = I/t","Q = It","Q = t/I","Q = I + t"],"answer":1,"feedback":"恒定电流下 Q = It；单位为 A·s，也就是库仑 C。","questions":[{"prompt":"若电流恒定，电流 I 通过时间 t 对应的总电荷量 Q 是什么？","options":["Q = I/t","Q = It","Q = t/I","Q = I + t"],"answer":1,"feedback":"恒定电流下 Q = It；单位为 A·s，也就是库仑 C。"},{"prompt":"法拉第常数 F 在电解计量中表示什么？","options":["每摩尔电子对应的电荷量","每摩尔产物的质量","电解槽的电压上限","每秒通过的电子数"],"answer":0,"feedback":"F 约为 96485 C·mol⁻¹，表示每摩尔电子对应的电荷量。"},{"prompt":"半反应每生成 1 mol 目标产物需要 z mol 电子。通过电荷量 Q 后，理想产物物质的量是多少？","options":["Qz/F","QF/z","Q/(zF)","zF/Q"],"answer":2,"feedback":"电子物质的量为 Q/F；再除以每摩尔产物所需的电子数 z，得到 n(product)=Q/(zF)。"},{"prompt":"法拉第效率为 75% 时，最恰当的理解是什么？","options":["产物质量一定等于理论值的 75%，且不受其他损失影响","约 75% 的通过电荷用于目标产物形成，仍需考虑模型假设和其他损失","反应的电子转移数自动减少 25%","电流测量误差为 25%"],"answer":1,"feedback":"法拉第效率描述用于目标产物形成的电荷比例；效率修正是估算，不应冒充真实测量值。"}]}
  },
  solar: {
    id: "solar", domainId: "astronomy", domain: "天文学与空间科学",
    title: "太阳系与行星轨道：从观测数据理解椭圆运动",
    duration: "45–55 分钟", level: "基础", reviewStatus: "review-needed",
    objectives: ["识别太阳系中太阳、行星和小天体的基本关系。", "解释开普勒第一定律的两体近似含义。", "为天体数据记录参考日期、单位和来源。"],
    visual: { title: "行星绕日轨道", caption: "椭圆与焦点为概念示意，轨道形状和行星大小均非按比例绘制。", steps: ["确定太阳与行星", "选择参考平面和历元", "读取轨道参数", "核对数据来源与单位"] },
    sections: [
      { title: "01 / 太阳系是一个引力系统", body: "太阳系包含太阳、八颗行星及其卫星、矮行星、小行星、彗星和其他小天体。太阳占太阳系总质量的绝大部分，太阳引力主导行星的轨道运动。" },
      { title: "02 / 椭圆轨道与焦点", body: "在理想两体模型中，受引力束缚的行星轨道是椭圆，中心天体位于椭圆的一个焦点，而不是几何中心。真实太阳系还受到其他天体摄动，精密星历需要指定参考系与历元。" },
      { title: "03 / 观测数据必须带上下文", body: "轨道周期、半长轴和偏心率等参数依赖定义与参考历元。引用天体数据时，应记录数据集或页面、检索日期、单位和不确定性，不要把示意图当作实时位置或测量结果。" }
    ],
    example: "一条椭圆轨道有两个焦点。对于太阳系行星的理想两体描述，太阳位于其中一个焦点；行星与太阳的距离随轨道位置改变。",
    activity: "访问 NASA 行星资料页面，选取一颗行星，记录其轨道周期和平均距离等参数。为每个参数注明单位、来源页面和检索日期，并说明为什么示意图不能替代星历。",
    source: { title: "About the Planets — NASA Science", publisher: "NASA", url: "https://science.nasa.gov/solar-system/planets/", checkedAt: "2026-12-16" },
    quiz: {"prompt":"在理想两体模型中，行星的椭圆轨道具有什么特征？","options":["太阳位于椭圆的一个焦点","太阳始终位于椭圆的几何中心","行星到太阳的距离恒定","轨道必须是正圆"],"answer":0,"feedback":"开普勒第一定律指出行星轨道为椭圆，太阳位于其中一个焦点；圆轨道是偏心率为零的特殊情况。","questions":[{"prompt":"在理想两体模型中，行星的椭圆轨道具有什么特征？","options":["太阳位于椭圆的一个焦点","太阳始终位于椭圆的几何中心","行星到太阳的距离恒定","轨道必须是正圆"],"answer":0,"feedback":"开普勒第一定律指出行星轨道为椭圆，太阳位于其中一个焦点；圆轨道是偏心率为零的特殊情况。"},{"prompt":"开普勒第一定律在理想两体模型中的轨道形状是什么？","options":["抛物线","椭圆","直线","必须是正圆"],"answer":1,"feedback":"受引力束缚的理想两体轨道为椭圆；圆轨道是偏心率为零的特殊情况。"},{"prompt":"理想圆轨道的偏心率是多少？","options":["0","0.5","1","大于 1"],"answer":0,"feedback":"圆是椭圆的特殊情况，其偏心率 e = 0。"},{"prompt":"引用精密天体位置或轨道数据时，为什么要注明参考系和历元？","options":["它们只影响页面排版","天体状态与坐标表达依赖参考系和时间基准","它们可以代替单位","它们能消除所有观测误差"],"answer":1,"feedback":"星历数据必须明确参考系、历元和时间尺度，才能正确比较和复现位置计算。"}]}
  }
};

function getDomain(id) {
  return domains.find(item => item.id === id) || null;
}
function getLesson(id) {
  return lessons[id] || null;
}
function getLessonsForDomain(domainId) {
  return Object.values(lessons).filter(lesson => lesson.domainId === domainId);
}
function getDomainLessonCount(domainId) {
  return getLessonsForDomain(domainId).length;
}

module.exports = { domains, lessons, getDomain, getLesson, getLessonsForDomain, getDomainLessonCount };
