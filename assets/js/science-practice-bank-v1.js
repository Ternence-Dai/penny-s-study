/* Penny Science formative practice bank v1.
 * All items are drafts pending subject-matter review; they are formative,
 * single-concept checks rather than validated exams or certifications.
 */
(function (root) {
  'use strict';
  const BANK_VERSION = '1.0.0';
  const items = [
    {topicId:'functions',questionId:'functions-core-01',prompt:'线性函数 y = 3x + 2 中，x 增加 1 个单位时，y 如何变化？',options:[['a','增加 1'],['b','增加 2'],['c','增加 3'],['d','增加 5']],answerId:'c',explanation:'斜率为 3，表示 x 每增加 1，y 增加 3。常数项 2 决定截距，不改变单位变化率。'},
    {topicId:'statistics',questionId:'statistics-core-01',prompt:'要估计某城市成年居民的平均通勤时间，哪种抽样方式更有助于减少选择偏差？',options:[['a','只调查地铁站出口的乘客'],['b','从完整居民抽样框中随机抽取成年居民'],['c','只调查同一家公司员工'],['d','只调查主动填写网络问卷的人']],answerId:'b',explanation:'从目标总体的抽样框中随机抽样，更有机会覆盖不同通勤方式的人群。仍需报告覆盖不足、无应答和样本量等限制。'},
    {topicId:'mechanics',questionId:'mechanics-core-01',prompt:'在合力保持不变且非零的理想条件下，物体质量变为原来的 2 倍，其加速度如何变化？',options:[['a','变为 2 倍'],['b','变为 4 倍'],['c','保持不变'],['d','变为一半']],answerId:'d',explanation:'由牛顿第二定律 a = F/m，在合力不变时，加速度与质量成反比。'},
    {topicId:'energy',questionId:'energy-core-01',prompt:'一个理想孤立系统的总能量随时间如何变化？',options:[['a','保持不变，能量可以在不同形式间转化'],['b','必然持续增加'],['c','必然全部转化为热'],['d','取决于系统颜色']],answerId:'a',explanation:'孤立系统不与环境交换能量；能量可以在系统内部转化，但总量守恒。实际实验系统通常需要讨论边界和热损失。'},
    {topicId:'reactions',questionId:'reactions-core-01',prompt:'反应 2H₂ + O₂ → 2H₂O 中，完全反应 1 mol O₂ 理论上需要多少 mol H₂？',options:[['a','0.5 mol'],['b','1 mol'],['c','2 mol'],['d','4 mol']],answerId:'c',explanation:'配平后的化学计量系数显示 H₂ 与 O₂ 的物质的量之比为 2:1。'},
    {topicId:'electrochem',questionId:'electrochem-core-01',prompt:'在原电池发生放电时，氧化反应发生在哪个电极？',options:[['a','阴极'],['b','阳极'],['c','盐桥'],['d','外部导线']],answerId:'b',explanation:'电化学中阳极定义为发生氧化反应的电极；原电池放电时电子经外电路由阳极流向阴极。'},
    {topicId:'cell',questionId:'cell-core-01',prompt:'在细胞中，转录过程通常是把哪种信息转写为 RNA？',options:[['a','蛋白质序列'],['b','脂质分子结构'],['c','DNA 序列'],['d','ATP 浓度']],answerId:'c',explanation:'转录以 DNA 为模板合成 RNA；随后部分 RNA 可参与翻译，指导蛋白质合成。'},
    {topicId:'ecosystem',questionId:'ecosystem-core-01',prompt:'在典型生态系统食物链中，能量沿营养级传递时通常会怎样？',options:[['a','每一级都无损传递'],['b','能量总量逐级增加'],['c','物质和能量都只单向消失'],['d','一部分能量耗散为热，传到更高营养级的能量减少']],answerId:'d',explanation:'能量流动沿食物网传递并伴随呼吸和代谢过程中的热耗散；物质则可以通过生物地球化学循环再利用。'},
    {topicId:'algorithms',questionId:'algorithms-core-01',prompt:'对一个已按升序排列、支持随机访问的数组执行二分查找，其典型时间复杂度是什么？',options:[['a','O(log n)'],['b','O(n²)'],['c','O(2ⁿ)'],['d','O(n!)']],answerId:'a',explanation:'二分查找每一步把候选区间缩小约一半，因此比较次数随 log₂(n) 增长；前提是数据有序且可高效访问中点。'},
    {topicId:'ml',questionId:'ml-core-01',prompt:'在常见监督学习流程中，哪一份数据最适合仅在模型选择完成后用于最终泛化性能评估？',options:[['a','训练集'],['b','测试集'],['c','用于调参的验证集'],['d','重复采样后混入训练集的数据']],answerId:'b',explanation:'测试集应尽量保持独立，仅用于最终评估。反复根据测试结果调整模型会造成测试集信息泄漏。'},
    {topicId:'climate',questionId:'climate-core-01',prompt:'某地出现一次异常寒冷的冬日，单凭这一天的天气能否判断长期气候趋势已逆转？',options:[['a','可以，单日天气就等于气候'],['b','可以，只要温度低于零度'],['c','不能，需要分析长期、多地点和有基准期的数据'],['d','不能，因为天气数据没有科学用途']],answerId:'c',explanation:'天气是短期大气状态，气候需要长期统计特征。趋势判断应明确时间范围、基准期、自然变率和观测不确定性。'},
    {topicId:'remote',questionId:'remote-core-01',prompt:'在其他条件相近时，空间分辨率为 10 m 的影像相较于 30 m 影像通常意味着什么？',options:[['a','像元代表的地面范围更小，可分辨更细的空间细节'],['b','每个像元代表的地面范围更大'],['c','时间分辨率必然更高'],['d','影像一定没有云和大气影响']],answerId:'a',explanation:'空间分辨率描述影像像元对应的地面尺度。像元尺度更小通常能表达更细空间细节，但不自动改善时间、光谱或辐射分辨率。'},
    {topicId:'materials',questionId:'materials-core-01',prompt:'在许多多晶金属中，减小晶粒尺寸通常会怎样影响屈服强度（在 Hall–Petch 关系适用范围内）？',options:[['a','必然降为零'],['b','通常提高'],['c','与晶界完全无关'],['d','只改变材料颜色']],answerId:'b',explanation:'在 Hall–Petch 关系适用的尺寸范围内，晶界会阻碍位错运动，晶粒细化通常提高屈服强度；极细晶粒等情况下可能偏离该关系。'},
    {topicId:'systems',questionId:'systems-core-01',prompt:'一个室温控制系统测得温度高于设定值，负反馈控制器通常应如何调整加热器输出？',options:[['a','继续增大加热功率'],['b','保持输出不看误差'],['c','反转温度传感器单位'],['d','降低加热功率']],answerId:'d',explanation:'负反馈通过减小测量值与设定值之间的偏差来稳定系统；温度过高时通常降低加热输入，具体控制律还取决于系统动态。'},
    {topicId:'solar',questionId:'solar-core-01',prompt:'地球绕太阳公转一周所对应的时间尺度约为多少？',options:[['a','24 小时'],['b','约 365.25 天'],['c','约 29.5 天'],['d','约 12 小时']],answerId:'b',explanation:'地球公转周期约为一个回归年，常近似为 365.2422 天；具体定义需区分回归年、恒星年和历法年。'},
    {topicId:'stars',questionId:'stars-core-01',prompt:'恒星在主序阶段最主要的核心能源过程是什么？',options:[['a','氢核聚变形成氦'],['b','铁核裂变'],['c','表面化学燃烧'],['d','反射行星光']],answerId:'a',explanation:'主序星在核心区域通过氢聚变提供能量；质量不同的恒星具有不同的核心条件和演化时间尺度。'}
  ].map(item => Object.freeze({
    topicId:item.topicId,
    questionId:item.questionId,
    prompt:item.prompt,
    options:Object.freeze(item.options.map(option=>Object.freeze({id:option[0],label:option[1]}))),
    answerId:item.answerId,
    explanation:item.explanation,
    sourceTopicId:item.topicId,
    reviewStatus:'review-needed',
    questionVersion:BANK_VERSION
  }));
  const byTopic = new Map(items.map(item=>[item.topicId,item]));
  function validate(records) {
    const values=records===undefined?items:records;
    if(!Array.isArray(values))return {valid:false,errors:['items-not-array']};
    const errors=[];
    const ids=new Set();
    const topicIds=new Set();
    values.forEach((item,index)=>{
      const prefix='item-'+index+':';
      if(!item||typeof item!=='object'){errors.push(prefix+'not-object');return;}
      if(typeof item.topicId!=='string'||!/^[a-z0-9-]{2,40}$/.test(item.topicId))errors.push(prefix+'topic-id-invalid');
      else if(topicIds.has(item.topicId))errors.push(prefix+'topic-id-duplicate');
      else topicIds.add(item.topicId);
      if(typeof item.questionId!=='string'||!/^[a-z0-9-]{2,60}$/.test(item.questionId))errors.push(prefix+'question-id-invalid');
      else if(ids.has(item.questionId))errors.push(prefix+'question-id-duplicate');
      else ids.add(item.questionId);
      if(typeof item.prompt!=='string'||!item.prompt.trim())errors.push(prefix+'prompt-missing');
      if(typeof item.explanation!=='string'||!item.explanation.trim())errors.push(prefix+'explanation-missing');
      if(item.reviewStatus!=='review-needed')errors.push(prefix+'review-status-must-remain-pending');
      if(typeof item.questionVersion!=='string'||!item.questionVersion.trim())errors.push(prefix+'version-missing');
      if(!Array.isArray(item.options)||item.options.length!==4)errors.push(prefix+'exactly-four-options-required');
      else {
        const optionIds=item.options.map(option=>option&&option.id);
        if(optionIds.some(id=>typeof id!=='string'||!/^[a-d]$/.test(id))||new Set(optionIds).size!==4)errors.push(prefix+'option-ids-invalid');
        if(item.options.some(option=>!option||typeof option.label!=='string'||!option.label.trim()))errors.push(prefix+'option-label-missing');
        if(!optionIds.includes(item.answerId))errors.push(prefix+'answer-not-in-options');
      }
      if(item.sourceTopicId!==item.topicId)errors.push(prefix+'source-topic-mismatch');
    });
    const evidence=root.PennyScienceEvidence;
    if(evidence&&typeof evidence.get==='function'){
      values.forEach((item,index)=>{
        if(item&&typeof item.topicId==='string'&&!evidence.get(item.sourceTopicId))errors.push('item-'+index+':source-evidence-missing');
      });
    }
    return {valid:errors.length===0,errors,count:values.length};
  }
  root.PennySciencePractice=Object.freeze({
    version:BANK_VERSION,
    items:Object.freeze(items),
    get:topicId=>byTopic.get(topicId)||null,
    validate
  });
})(typeof window!=='undefined'?window:globalThis);
