const domains=[
{id:"math",name:"数学与统计",en:"MATHEMATICS",icon:"∑",color:"#eaf0ff",topics:["函数与变化","统计推断"]},
{id:"physics",name:"物理",en:"PHYSICS",icon:"◉",color:"#e8f6f5",topics:["力学与运动","能量与热力学"]},
{id:"chemistry",name:"化学",en:"CHEMISTRY",icon:"⚗",color:"#fff2e8",topics:["化学反应","电化学基础"]},
{id:"life",name:"生命科学",en:"LIFE SCIENCE",icon:"✳",color:"#edf7e9",topics:["细胞结构","生物演化"]},
{id:"computing",name:"计算机与人工智能",en:"COMPUTING & AI",icon:"⌘",color:"#f1edff",topics:["算法基础","机器学习"]},
{id:"earth",name:"地球与环境科学",en:"EARTH & CLIMATE",icon:"◎",color:"#eaf4fb",topics:["气候系统","水循环"]},
{id:"engineering",name:"工程与材料",en:"ENGINEERING",icon:"⌁",color:"#f4f0e8",topics:["工程系统","功能材料"]},
{id:"astronomy",name:"天文学与空间科学",en:"ASTRONOMY",icon:"✦",color:"#eef0fa",topics:["太阳系","系外行星"]}];
const lessons={
functions:{id:"functions",domain:"数学与统计",title:"函数与变化：把现实关系写成可检验的模型",duration:"50–60 分钟",level:"基础",reviewStatus:"review-needed",objectives:["识别自变量、因变量、定义域和值域。","用表格、图像和解析式表达同一关系。","根据变化率判断线性模型是否适用。"],sections:[{title:"01 / 函数描述什么",body:"函数是一种对应规则：在给定定义域内，每个允许的输入 x 对应唯一的输出 y。建立模型前，先明确研究对象、输入、输出、单位和观察范围。"},{title:"02 / 用变化率识别关系",body:"线性模型常写为 y = kx + b。斜率 k 表示 x 每增加一个单位，y 平均改变多少。若 x 与 y 有单位，k 的单位必须是“y 的单位 / x 的单位”。"},{title:"03 / 模型需要边界",body:"拟合之后检查残差：残差 = 观测值 − 模型预测值。若残差呈现弯曲或周期规律，模型形式或遗漏变量可能有问题。不要把观测范围之外的外推当作事实。"}],example:"实验小车在 0 s 时位于 0 m，5 s 时位于 10 m。若速度恒定，斜率 k = 10 / 5 = 2 m/s，模型为 s(t)=2t；预测 8 s 时位置为 16 m。该结论依赖恒速假设。",activity:"在安全、平整的短轨道上记录小车至少 6 个时刻的位置。绘制位置—时间图，计算区间速度，拟合线性模型，并说明测量不确定度和模型适用范围。"},
statistics:{id:"statistics",domain:"数学与统计",title:"统计推断：从有限样本表达不确定性",duration:"55–65 分钟",level:"基础 → 进阶",reviewStatus:"review-needed",objectives:["区分总体、样本、参数与统计量。","计算均值、中位数和样本标准差。","解释置信区间与 p 值的正确含义。"],sections:[{title:"01 / 数据如何产生",body:"总体是希望描述的全部对象，样本是实际观测的一部分。统计推断必须同时考虑抽样设计、测量过程和不确定性。便利抽样可能产生覆盖不足和选择偏差。"},{title:"02 / 中心与离散程度",body:"样本均值 x̄ = Σxᵢ/n；样本标准差 s = √[Σ(xᵢ−x̄)²/(n−1)]。标准差描述观测值的离散程度，标准误描述估计量的抽样波动，两者不能混用。"},{title:"03 / 正确解释推断",body:"p 值是在零假设及模型假设成立时，得到当前或更极端检验统计量的概率。它不是零假设为真的概率，也不等于效应大小。"}],example:"测量值为 2、4、4、6。均值为 4，偏差平方和为 8，样本方差为 8/3，样本标准差约为 1.633。",activity:"选择一份公开数据，记录数据来源、总体定义和变量单位。比较随机抽样与便利抽样的样本均值、离散程度，并讨论偏差。"},
mechanics:{id:"mechanics",domain:"物理",title:"力学与运动：从运动描述到受力解释",duration:"55–65 分钟",level:"基础",reviewStatus:"review-needed",objectives:["区分位置、位移、路程、速度和加速度。","从位置—时间图读取运动信息。","应用牛顿运动定律。"],sections:[{title:"01 / 先描述运动",body:"位置 x(t) 描述物体相对参考点的位置；位移是位置变化，路程是实际轨迹长度。速度有方向，速率没有方向。选择参考系和正方向是建模的第一步。"},{title:"02 / 恒加速度模型",body:"当加速度近似恒定，可使用 v=v₀+at、x=x₀+v₀t+½at²。若加速度明显变化，不能直接套用恒加速度公式。"},{title:"03 / 力与加速度",body:"牛顿第二定律为 ΣF=ma。自由体图只画选定物体受到的外力；作用力与反作用力作用在不同物体上。"}],example:"若小车初速度为 1 m/s，恒加速度为 0.5 m/s²，经过 4 s 后速度 v=1+0.5×4=3 m/s。",activity:"用手机视频记录小车运动，标定长度尺度后读取位置数据，绘制速度—时间图，并说明视频帧率与像素标定带来的误差。"}};
function getDomain(id){return domains.find(item=>item.id===id)||domains[0];}
function getLesson(id){return lessons[id]||lessons.functions;}
module.exports={domains,lessons,getDomain,getLesson};