/* Penny Science formative practice bank v1.
 * All items are drafts pending subject-matter review; they are formative,
 * single-concept checks rather than validated exams or certifications.
 */
(function (root) {
  'use strict';
  const BANK_VERSION = '2.1.0';
  const SUPPLEMENTAL_QUESTIONS = {
  "functions": [
    {
      "questionId": "functions-core-02",
      "level": "understand",
      "prompt": "函数 y = 2x + 1 的定义域限制为 x ≥ 0。下列哪项正确？",
      "options": [
        [
          "a",
          "定义域是所有实数"
        ],
        [
          "b",
          "定义域是非负实数，值域也是 y ≥ 1"
        ],
        [
          "c",
          "值域是 y ≤ 1"
        ],
        [
          "d",
          "x 只能取整数"
        ]
      ],
      "answerId": "b",
      "explanation": "当 x≥0 时，y=2x+1≥1。线性函数的斜率为正，输出随输入增加。"
    },
    {
      "questionId": "functions-core-03",
      "level": "apply",
      "prompt": "某传感器的校准关系为 y = 4x + 2。输入 x = 3.5 时，模型输出 y 是多少？",
      "options": [
        [
          "a",
          "12"
        ],
        [
          "b",
          "14"
        ],
        [
          "c",
          "16"
        ],
        [
          "d",
          "18"
        ]
      ],
      "answerId": "c",
      "explanation": "代入得到 y=4×3.5+2=14+2=16。代入模型时要保留变量单位。"
    },
    {
      "questionId": "functions-core-04",
      "level": "analyze",
      "prompt": "对一组随时间增长的数据拟合直线后，残差呈现明显的 U 形。最合理的下一步是什么？",
      "options": [
        [
          "a",
          "认为直线模型已充分解释数据"
        ],
        [
          "b",
          "删除所有正残差"
        ],
        [
          "c",
          "检查非线性关系或遗漏变量，并比较其他模型"
        ],
        [
          "d",
          "把残差全部改成零"
        ]
      ],
      "answerId": "c",
      "explanation": "残差出现系统曲线通常说明线性模型未捕捉数据结构，需检查非线性、变量遗漏和模型假设。"
    }
  ],
  "statistics": [
    {
      "questionId": "statistics-core-02",
      "level": "understand",
      "prompt": "一组收入数据包含少数特别高的收入值。描述典型水平时，哪个统计量通常对极端值更稳健？",
      "options": [
        [
          "a",
          "最大值"
        ],
        [
          "b",
          "中位数"
        ],
        [
          "c",
          "总和"
        ],
        [
          "d",
          "方差的平方"
        ]
      ],
      "answerId": "b",
      "explanation": "中位数由排序后的中心位置确定，通常比均值更不受少数极端值影响；仍应结合分布和研究问题解释。"
    },
    {
      "questionId": "statistics-core-03",
      "level": "apply",
      "prompt": "样本值为 2、4、6、8。样本均值是多少？",
      "options": [
        [
          "a",
          "4"
        ],
        [
          "b",
          "5"
        ],
        [
          "c",
          "6"
        ],
        [
          "d",
          "20"
        ]
      ],
      "answerId": "b",
      "explanation": "样本均值=(2+4+6+8)/4=20/4=5。"
    },
    {
      "questionId": "statistics-core-04",
      "level": "analyze",
      "prompt": "一项调查得到 95% 置信区间 [12, 18]。以下哪种解释最恰当？",
      "options": [
        [
          "a",
          "总体参数有 95% 概率在这个已算出的区间内"
        ],
        [
          "b",
          "重复使用相同抽样程序构造区间时，长期约 95% 的区间会覆盖固定参数"
        ],
        [
          "c",
          "95% 的个体数值都在 12 到 18 之间"
        ],
        [
          "d",
          "样本均值必定等于 15"
        ]
      ],
      "answerId": "b",
      "explanation": "频率学派置信区间描述程序的长期覆盖率，不应解释为固定参数在已观测区间内的概率。"
    }
  ],
  "mechanics": [
    {
      "questionId": "mechanics-core-02",
      "level": "understand",
      "prompt": "速度—时间图像是一条斜率为负的直线，最直接表示什么？",
      "options": [
        [
          "a",
          "物体一定静止"
        ],
        [
          "b",
          "物体加速度为负且近似恒定"
        ],
        [
          "c",
          "物体质量正在减少"
        ],
        [
          "d",
          "物体所受合力必为零"
        ]
      ],
      "answerId": "b",
      "explanation": "速度—时间图的斜率是加速度；负斜率表示所选正方向下加速度为负。"
    },
    {
      "questionId": "mechanics-core-03",
      "level": "apply",
      "prompt": "质量为 3 kg 的物体受到 12 N 的水平合力。其加速度大小是多少？",
      "options": [
        [
          "a",
          "0.25 m/s²"
        ],
        [
          "b",
          "4 m/s²"
        ],
        [
          "c",
          "9 m/s²"
        ],
        [
          "d",
          "36 m/s²"
        ]
      ],
      "answerId": "b",
      "explanation": "由 a=F/m=12/3=4 m/s²。合力方向与加速度方向相同。"
    },
    {
      "questionId": "mechanics-core-04",
      "level": "analyze",
      "prompt": "一个物体在水平粗糙地面上向右滑动。自由体图中的动摩擦力方向应如何画？",
      "options": [
        [
          "a",
          "向右，与运动方向相同"
        ],
        [
          "b",
          "竖直向上"
        ],
        [
          "c",
          "向左，与相对滑动方向相反"
        ],
        [
          "d",
          "不需要画摩擦力"
        ]
      ],
      "answerId": "c",
      "explanation": "动摩擦力沿接触面，方向反对接触面之间的相对滑动。还需单独画重力和支持力。"
    }
  ],
  "energy": [
    {
      "questionId": "energy-core-02",
      "level": "understand",
      "prompt": "下列哪项正确区分了温度和热量？",
      "options": [
        [
          "a",
          "温度是状态量，热量是因温差传递的能量"
        ],
        [
          "b",
          "温度和热量完全相同"
        ],
        [
          "c",
          "物体的热量可以直接用摄氏度表示"
        ],
        [
          "d",
          "热量只存在于真空中"
        ]
      ],
      "answerId": "a",
      "explanation": "温度表征热状态；热量描述由于温差发生的能量传递，不是物体储存的一种状态量。"
    },
    {
      "questionId": "energy-core-03",
      "level": "apply",
      "prompt": "0.10 kg 水升温 10 °C，取比热容 4200 J/(kg·°C)。忽略热损失，需要吸收多少热量？",
      "options": [
        [
          "a",
          "420 J"
        ],
        [
          "b",
          "4200 J"
        ],
        [
          "c",
          "42,000 J"
        ],
        [
          "d",
          "4.2 J"
        ]
      ],
      "answerId": "b",
      "explanation": "Q=mcΔT=0.10×4200×10=4200 J。假设比热容近似恒定且无相变。"
    },
    {
      "questionId": "energy-core-04",
      "level": "analyze",
      "prompt": "一个闭口系统在加热过程中温度上升，但系统同时对外做功。判断内能变化时需要什么？",
      "options": [
        [
          "a",
          "只看温度计，不考虑做功"
        ],
        [
          "b",
          "只知道系统颜色"
        ],
        [
          "c",
          "明确热量和功的符号约定并做能量收支"
        ],
        [
          "d",
          "把所有能量变化都算成热量"
        ]
      ],
      "answerId": "c",
      "explanation": "内能变化由热量与功共同决定。必须说明符号约定、系统边界和能量交换项。"
    }
  ],
  "reactions": [
    {
      "questionId": "reactions-core-02",
      "level": "understand",
      "prompt": "配平化学方程式时，为什么不能随意改变化学式中的下标？",
      "options": [
        [
          "a",
          "下标只用于装饰"
        ],
        [
          "b",
          "改变下标会改变物质的组成和身份"
        ],
        [
          "c",
          "下标决定反应温度"
        ],
        [
          "d",
          "下标与原子数无关"
        ]
      ],
      "answerId": "b",
      "explanation": "配平只调整化学计量系数；改变化学式下标就改变了物质本身。"
    },
    {
      "questionId": "reactions-core-03",
      "level": "apply",
      "prompt": "水的摩尔质量约为 18 g/mol。36 g 水对应多少 mol？",
      "options": [
        [
          "a",
          "0.5 mol"
        ],
        [
          "b",
          "1 mol"
        ],
        [
          "c",
          "2 mol"
        ],
        [
          "d",
          "18 mol"
        ]
      ],
      "answerId": "c",
      "explanation": "n=m/M=36/18=2 mol。质量与摩尔质量单位相除得到物质的量。"
    },
    {
      "questionId": "reactions-core-04",
      "level": "analyze",
      "prompt": "反应 A + 2B → C。现有 3 mol A 和 4 mol B，假设反应完全。哪种物质是限量试剂？",
      "options": [
        [
          "a",
          "A，因为 3 小于 4"
        ],
        [
          "b",
          "B，因为 4/2 小于 3/1"
        ],
        [
          "c",
          "C，因为它在生成物侧"
        ],
        [
          "d",
          "无法根据化学计量关系判断"
        ]
      ],
      "answerId": "b",
      "explanation": "比较 n/ν：A 为 3/1=3，B 为 4/2=2，B 的比值更小，因此 B 为限量试剂。"
    }
  ],
  "electrochem": [
    {
      "questionId": "electrochem-core-02",
      "level": "understand",
      "prompt": "在电化学术语中，阴极发生什么反应？",
      "options": [
        [
          "a",
          "氧化，失去电子"
        ],
        [
          "b",
          "还原，得到电子"
        ],
        [
          "c",
          "只发生离子迁移"
        ],
        [
          "d",
          "不发生电荷转移"
        ]
      ],
      "answerId": "b",
      "explanation": "阴极始终定义为发生还原反应的电极；阳极发生氧化。"
    },
    {
      "questionId": "electrochem-core-03",
      "level": "apply",
      "prompt": "电流为 2 A，持续 100 s。通过电路的电量是多少？",
      "options": [
        [
          "a",
          "0.02 C"
        ],
        [
          "b",
          "50 C"
        ],
        [
          "c",
          "100 C"
        ],
        [
          "d",
          "200 C"
        ]
      ],
      "answerId": "d",
      "explanation": "Q=It=2×100=200 C。电量单位为库仑。"
    },
    {
      "questionId": "electrochem-core-04",
      "level": "analyze",
      "prompt": "电池的实测端电压在接入较大负载后明显下降。最合理的解释是什么？",
      "options": [
        [
          "a",
          "电池的内阻和极化导致负载下电压下降"
        ],
        [
          "b",
          "电子不再带电"
        ],
        [
          "c",
          "阳极和阴极定义互换"
        ],
        [
          "d",
          "所有电解质都停止导电"
        ]
      ],
      "answerId": "a",
      "explanation": "负载电流会在内阻上产生压降，电极极化和传质限制也会降低端电压。"
    }
  ],
  "cell": [
    {
      "questionId": "cell-core-02",
      "level": "understand",
      "prompt": "真核细胞中，核糖体最主要参与哪项过程？",
      "options": [
        [
          "a",
          "DNA 双螺旋复制"
        ],
        [
          "b",
          "蛋白质合成（翻译）"
        ],
        [
          "c",
          "脂质双层形成所有步骤"
        ],
        [
          "d",
          "细胞外运动"
        ]
      ],
      "answerId": "b",
      "explanation": "核糖体读取 mRNA 密码子并催化多肽链合成，是翻译的核心场所。"
    },
    {
      "questionId": "cell-core-03",
      "level": "apply",
      "prompt": "mRNA 密码子通常由多少个核苷酸组成？",
      "options": [
        [
          "a",
          "1 个"
        ],
        [
          "b",
          "2 个"
        ],
        [
          "c",
          "3 个"
        ],
        [
          "d",
          "4 个"
        ]
      ],
      "answerId": "c",
      "explanation": "遗传密码以三个核苷酸为一组形成密码子，指定氨基酸或终止信号。"
    },
    {
      "questionId": "cell-core-04",
      "level": "analyze",
      "prompt": "某 DNA 编码区发生一个碱基替换，但蛋白质序列未改变。哪种解释可能成立？",
      "options": [
        [
          "a",
          "遗传密码具有简并性，替换后仍可能编码同一氨基酸"
        ],
        [
          "b",
          "DNA 不含遗传信息"
        ],
        [
          "c",
          "所有碱基替换都会删除整个基因"
        ],
        [
          "d",
          "蛋白质不由遗传信息影响"
        ]
      ],
      "answerId": "a",
      "explanation": "不同密码子可以编码同一种氨基酸，因此部分碱基替换为同义突变；是否影响表达还需结合具体位置分析。"
    }
  ],
  "ecosystem": [
    {
      "questionId": "ecosystem-core-02",
      "level": "understand",
      "prompt": "生态系统中的分解者主要发挥什么作用？",
      "options": [
        [
          "a",
          "把所有能量循环回太阳"
        ],
        [
          "b",
          "分解有机物并促进营养元素回到环境"
        ],
        [
          "c",
          "只捕食最高营养级"
        ],
        [
          "d",
          "停止物质循环"
        ]
      ],
      "answerId": "b",
      "explanation": "分解者利用有机物并释放营养元素，使元素能够在生物与环境之间循环。"
    },
    {
      "questionId": "ecosystem-core-03",
      "level": "apply",
      "prompt": "某营养级可利用能量为 1000 kJ。仅为估算，假设下一营养级获得 10%，可获得多少能量？",
      "options": [
        [
          "a",
          "10 kJ"
        ],
        [
          "b",
          "100 kJ"
        ],
        [
          "c",
          "500 kJ"
        ],
        [
          "d",
          "1000 kJ"
        ]
      ],
      "answerId": "b",
      "explanation": "1000×0.10=100 kJ。10% 是教学估算假设，不是普适固定比例。"
    },
    {
      "questionId": "ecosystem-core-04",
      "level": "analyze",
      "prompt": "某物种在一次调查中没有被观测到。最稳妥的结论是什么？",
      "options": [
        [
          "a",
          "该物种在整个地区绝对不存在"
        ],
        [
          "b",
          "该物种已经灭绝"
        ],
        [
          "c",
          "本次调查未记录到它，还需考虑采样努力、季节和检出概率"
        ],
        [
          "d",
          "该调查无需报告方法"
        ]
      ],
      "answerId": "c",
      "explanation": "未检出不等于不存在。观测概率受调查时段、方法、人员和栖息地覆盖影响。"
    }
  ],
  "algorithms": [
    {
      "questionId": "algorithms-core-02",
      "level": "understand",
      "prompt": "线性搜索最适合以下哪种情况？",
      "options": [
        [
          "a",
          "数据必须已经排序，否则不能运行"
        ],
        [
          "b",
          "数据未排序，但可逐项检查"
        ],
        [
          "c",
          "只能处理图像"
        ],
        [
          "d",
          "输入必须是树结构"
        ]
      ],
      "answerId": "b",
      "explanation": "线性搜索不要求数据有序，逐个检查元素即可；最坏时间复杂度为 O(n)。"
    },
    {
      "questionId": "algorithms-core-03",
      "level": "apply",
      "prompt": "一个升序数组有 1024 个元素。二分搜索每次把范围减半，最多约需多少次区间缩减？",
      "options": [
        [
          "a",
          "5 次"
        ],
        [
          "b",
          "10 次"
        ],
        [
          "c",
          "32 次"
        ],
        [
          "d",
          "1024 次"
        ]
      ],
      "answerId": "b",
      "explanation": "log₂(1024)=10。实际比较次数还取决于区间边界实现和命中位置。"
    },
    {
      "questionId": "algorithms-core-04",
      "level": "analyze",
      "prompt": "对未排序数组直接执行标准二分搜索，最主要的问题是什么？",
      "options": [
        [
          "a",
          "二分搜索要求有序数据，比较结果无法保证正确缩小目标区间"
        ],
        [
          "b",
          "数组不能存储数字"
        ],
        [
          "c",
          "复杂度会自动变成 O(1)"
        ],
        [
          "d",
          "二分搜索只适用于链表"
        ]
      ],
      "answerId": "a",
      "explanation": "二分搜索依赖有序性；若数据未排序，不能根据中间值判断目标应在哪一半。"
    }
  ],
  "ml": [
    {
      "questionId": "ml-core-02",
      "level": "understand",
      "prompt": "为什么测试集不应反复用于调整超参数？",
      "options": [
        [
          "a",
          "测试集过大时无法保存"
        ],
        [
          "b",
          "反复调参会让模型间接利用测试集信息，造成评估偏乐观"
        ],
        [
          "c",
          "测试集只能包含数字"
        ],
        [
          "d",
          "模型训练不需要数据"
        ]
      ],
      "answerId": "b",
      "explanation": "测试集一旦用于多轮模型选择，就不再是独立的最终评估集。"
    },
    {
      "questionId": "ml-core-03",
      "level": "apply",
      "prompt": "某分类模型预测 20 个样本为阳性，其中 15 个为真阳性。模型精确率是多少？",
      "options": [
        [
          "a",
          "15%"
        ],
        [
          "b",
          "20%"
        ],
        [
          "c",
          "75%"
        ],
        [
          "d",
          "100%"
        ]
      ],
      "answerId": "c",
      "explanation": "精确率=TP/(TP+FP)=15/20=0.75，即 75%。"
    },
    {
      "questionId": "ml-core-04",
      "level": "analyze",
      "prompt": "使用完整数据先计算标准化均值和标准差，再划分训练集与测试集，可能造成什么问题？",
      "options": [
        [
          "a",
          "数据泄漏：测试集分布信息参与了预处理参数估计"
        ],
        [
          "b",
          "一定提高模型泛化能力"
        ],
        [
          "c",
          "自动消除所有偏差"
        ],
        [
          "d",
          "不会产生任何影响"
        ]
      ],
      "answerId": "a",
      "explanation": "预处理参数应只在训练集拟合，再应用于验证和测试；否则测试数据影响了训练流程。"
    }
  ],
  "climate": [
    {
      "questionId": "climate-core-02",
      "level": "understand",
      "prompt": "气候平均值与单次天气事件的根本区别主要是什么？",
      "options": [
        [
          "a",
          "天气是长期平均，气候是单日状态"
        ],
        [
          "b",
          "气候描述长期统计特征，天气描述较短时间的大气状态"
        ],
        [
          "c",
          "两者完全相同"
        ],
        [
          "d",
          "气候不包含极端事件"
        ]
      ],
      "answerId": "b",
      "explanation": "气候包含平均态、变率和极端事件统计；单次天气不能单独说明长期趋势。"
    },
    {
      "questionId": "climate-core-03",
      "level": "apply",
      "prompt": "某月平均温度为 21.2 °C，基准期同月平均值为 20.0 °C。温度距平是多少？",
      "options": [
        [
          "a",
          "−1.2 °C"
        ],
        [
          "b",
          "0 °C"
        ],
        [
          "c",
          "+1.2 °C"
        ],
        [
          "d",
          "+41.2 °C"
        ]
      ],
      "answerId": "c",
      "explanation": "距平=观测值−基准期平均值=21.2−20.0=+1.2 °C。"
    },
    {
      "questionId": "climate-core-04",
      "level": "analyze",
      "prompt": "比较两个气候数据产品的长期趋势前，首先应确认什么？",
      "options": [
        [
          "a",
          "只比较图表颜色"
        ],
        [
          "b",
          "基准期、变量定义、时间范围、空间覆盖和质量控制是否可比"
        ],
        [
          "c",
          "把缺测值全部填成零"
        ],
        [
          "d",
          "只取变化最大的年份"
        ]
      ],
      "answerId": "b",
      "explanation": "数据产品口径和观测覆盖不同会影响趋势比较；必须先统一定义和质量控制。"
    }
  ],
  "remote": [
    {
      "questionId": "remote-core-02",
      "level": "understand",
      "prompt": "10 m 空间分辨率相较于 30 m，通常代表什么？",
      "options": [
        [
          "a",
          "像元地面尺度更细"
        ],
        [
          "b",
          "重访周期必然更短"
        ],
        [
          "c",
          "光谱波段必然更多"
        ],
        [
          "d",
          "云量必然更少"
        ]
      ],
      "answerId": "a",
      "explanation": "空间分辨率描述像元对应的地面尺度，10 m 像元通常比 30 m 像元表达更细的空间信息。"
    },
    {
      "questionId": "remote-core-03",
      "level": "apply",
      "prompt": "近红外反射率 NIR=0.7，红光反射率 Red=0.3。NDVI 约为多少？",
      "options": [
        [
          "a",
          "0.1"
        ],
        [
          "b",
          "0.25"
        ],
        [
          "c",
          "0.4"
        ],
        [
          "d",
          "1.0"
        ]
      ],
      "answerId": "c",
      "explanation": "NDVI=(0.7−0.3)/(0.7+0.3)=0.4/1.0=0.4。"
    },
    {
      "questionId": "remote-core-04",
      "level": "analyze",
      "prompt": "比较两个日期的卫星影像时，其中一景云量较大。最合适的处理是什么？",
      "options": [
        [
          "a",
          "直接把云像元当作地面变化"
        ],
        [
          "b",
          "忽略观测日期"
        ],
        [
          "c",
          "使用质量/云掩膜并说明有效观测范围"
        ],
        [
          "d",
          "把所有云像元反射率设为地表零值"
        ]
      ],
      "answerId": "c",
      "explanation": "云和阴影会污染地表信号，需使用质量掩膜或选择更合适影像，并报告有效覆盖。"
    }
  ],
  "materials": [
    {
      "questionId": "materials-core-02",
      "level": "understand",
      "prompt": "工程应变 ε = ΔL/L₀ 的量纲是什么？",
      "options": [
        [
          "a",
          "牛顿"
        ],
        [
          "b",
          "帕斯卡"
        ],
        [
          "c",
          "无量纲"
        ],
        [
          "d",
          "焦耳"
        ]
      ],
      "answerId": "c",
      "explanation": "长度变化与初始长度相除，单位相消，因此工程应变无量纲。"
    },
    {
      "questionId": "materials-core-03",
      "level": "apply",
      "prompt": "拉伸试样承受 500 N 拉力，初始截面积为 5 mm²。工程应力是多少？",
      "options": [
        [
          "a",
          "10 MPa"
        ],
        [
          "b",
          "100 MPa"
        ],
        [
          "c",
          "500 MPa"
        ],
        [
          "d",
          "2500 MPa"
        ]
      ],
      "answerId": "b",
      "explanation": "σ=F/A₀=500/5=100 N/mm²=100 MPa。"
    },
    {
      "questionId": "materials-core-04",
      "level": "analyze",
      "prompt": "某材料强度很高，但断裂前塑性变形很小。选材时最需要补充关注什么？",
      "options": [
        [
          "a",
          "只看颜色"
        ],
        [
          "b",
          "韧性、延性、缺口敏感性和实际载荷工况"
        ],
        [
          "c",
          "只看材料名称"
        ],
        [
          "d",
          "不需要失效分析"
        ]
      ],
      "answerId": "b",
      "explanation": "高强度不等于高韧性；结构安全还取决于延性、断裂韧性、疲劳和缺陷敏感性。"
    }
  ],
  "systems": [
    {
      "questionId": "systems-core-02",
      "level": "understand",
      "prompt": "理想一阶阶跃响应在一个时间常数 τ 后，约完成最终变化量的多少？",
      "options": [
        [
          "a",
          "10%"
        ],
        [
          "b",
          "37%"
        ],
        [
          "c",
          "63.2%"
        ],
        [
          "d",
          "100%"
        ]
      ],
      "answerId": "c",
      "explanation": "一阶响应在 t=τ 时为 1−e⁻¹≈0.632，即约 63.2%。"
    },
    {
      "questionId": "systems-core-03",
      "level": "apply",
      "prompt": "某温度控制器的设定值为 60 °C，测量值为 55 °C。若误差定义为设定值减测量值，误差是多少？",
      "options": [
        [
          "a",
          "−5 °C"
        ],
        [
          "b",
          "0 °C"
        ],
        [
          "c",
          "5 °C"
        ],
        [
          "d",
          "115 °C"
        ]
      ],
      "answerId": "c",
      "explanation": "e=r−y=60−55=5 °C。正误差表示测量温度低于设定值。"
    },
    {
      "questionId": "systems-core-04",
      "level": "analyze",
      "prompt": "温度传感器存在明显延迟，控制器仍按即时测量值快速调节。可能出现什么风险？",
      "options": [
        [
          "a",
          "超调或振荡，因为反馈信息滞后于真实系统状态"
        ],
        [
          "b",
          "系统必然没有误差"
        ],
        [
          "c",
          "时间常数自动为零"
        ],
        [
          "d",
          "传感器延迟会提高测量准确度"
        ]
      ],
      "answerId": "a",
      "explanation": "反馈延迟会降低相位裕度，使过快的控制动作导致超调、振荡或稳定性变差。"
    }
  ],
  "solar": [
    {
      "questionId": "solar-core-02",
      "level": "understand",
      "prompt": "开普勒第二定律“相等时间扫过相等面积”意味着什么？",
      "options": [
        [
          "a",
          "行星沿轨道速度始终恒定"
        ],
        [
          "b",
          "行星靠近太阳时通常运动更快"
        ],
        [
          "c",
          "所有行星周期相同"
        ],
        [
          "d",
          "轨道一定是正圆"
        ]
      ],
      "answerId": "b",
      "explanation": "轨道近日点速度较快、远日点速度较慢，以保持相等时间扫过相等面积。"
    },
    {
      "questionId": "solar-core-03",
      "level": "apply",
      "prompt": "对绕类太阳恒星运行的行星，若半长轴 a=4 AU，使用 P²=a³（P 为年）估算周期是多少？",
      "options": [
        [
          "a",
          "4 年"
        ],
        [
          "b",
          "6 年"
        ],
        [
          "c",
          "8 年"
        ],
        [
          "d",
          "16 年"
        ]
      ],
      "answerId": "c",
      "explanation": "P²=4³=64，因此 P=8 年。该近似假设中心恒星质量接近太阳质量。"
    },
    {
      "questionId": "solar-core-04",
      "level": "analyze",
      "prompt": "系外行星档案中某个参数没有数值。最恰当的处理是什么？",
      "options": [
        [
          "a",
          "把缺失值替换为 0"
        ],
        [
          "b",
          "复制相邻行的数值"
        ],
        [
          "c",
          "保留缺失状态并核对字段发布和来源说明"
        ],
        [
          "d",
          "删除来源信息"
        ]
      ],
      "answerId": "c",
      "explanation": "未发布或未知参数不等于零。需保留缺失状态并记录数据表、查询日期和字段定义。"
    }
  ],
  "stars": [
    {
      "questionId": "stars-core-02",
      "level": "understand",
      "prompt": "赫罗图的横轴常表示什么物理量？",
      "options": [
        [
          "a",
          "恒星表面温度或颜色指标"
        ],
        [
          "b",
          "地球上的经度"
        ],
        [
          "c",
          "恒星内部压力的直接测量值"
        ],
        [
          "d",
          "轨道倾角"
        ]
      ],
      "answerId": "a",
      "explanation": "赫罗图常用光谱型/颜色或表面温度作横轴；常见画法温度从左向右递减。"
    },
    {
      "questionId": "stars-core-03",
      "level": "apply",
      "prompt": "两颗恒星表面温度相近，A 的光度是 B 的 4 倍。按 L∝R²T⁴ 估算，A 的半径约为 B 的几倍？",
      "options": [
        [
          "a",
          "0.5 倍"
        ],
        [
          "b",
          "2 倍"
        ],
        [
          "c",
          "4 倍"
        ],
        [
          "d",
          "8 倍"
        ]
      ],
      "answerId": "b",
      "explanation": "温度近似相同，L∝R²。半径比为 √4=2。"
    },
    {
      "questionId": "stars-core-04",
      "level": "analyze",
      "prompt": "质量更大的主序恒星通常为什么寿命更短？",
      "options": [
        [
          "a",
          "它们没有核燃料"
        ],
        [
          "b",
          "核心条件更高，核反应速率通常更快，燃料消耗也更快"
        ],
        [
          "c",
          "它们不受引力作用"
        ],
        [
          "d",
          "它们不会产生光"
        ]
      ],
      "answerId": "b",
      "explanation": "大质量恒星的核心温度和压力更高，核反应速率通常更大，尽管燃料更多，消耗速率增长更快。"
    }
  ],
  "calculus": [
    {questionId:"calculus-core-02",level:"understand",prompt:"函数在某点的导数在几何上表示什么？",options:[["a","曲线与 x 轴围成的面积"],["b","该点切线的斜率"],["c","函数在所有区间的平均值"],["d","曲线的最大高度"]],answerId:"b",explanation:"导数是差商极限，几何意义为曲线在该点处切线的斜率。"},
    {questionId:"calculus-core-03",level:"apply",prompt:"位置模型 s(t)=t²+2t（m），t 以秒计。t=2 s 时的瞬时速度是多少？",options:[["a","2 m/s"],["b","4 m/s"],["c","6 m/s"],["d","8 m/s"]],answerId:"c",explanation:"v(t)=s′(t)=2t+2，代入 t=2 得 6 m/s。"},
    {questionId:"calculus-core-04",level:"analyze",prompt:"用相邻测量点估算导数时，时间间隔缩得很小，估算结果反而波动增大。最合理的解释是什么？",options:[["a","导数一定不存在"],["b","小间隔会放大测量噪声的影响"],["c","切线斜率与单位无关"],["d","函数必须是常数"]],answerId:"b",explanation:"有限差分会把测量误差除以较小间隔，导致噪声放大；需考虑采样与滤波。"}
  ],
  "circuits": [
    {questionId:"circuits-core-02",level:"understand",prompt:"在理想串联电阻回路中，各电阻的哪一个量相同？",options:[["a","电流"],["b","电压降"],["c","电阻值"],["d","耗散功率"]],answerId:"a",explanation:"串联支路只有一条电流路径，因此同一电流流过各元件。"},
    {questionId:"circuits-core-03",level:"apply",prompt:"12 V 理想电源连接 3 Ω 电阻，电流为多少？",options:[["a","0.25 A"],["b","3 A"],["c","4 A"],["d","36 A"]],answerId:"c",explanation:"由 I=V/R=12/3=4 A。"},
    {questionId:"circuits-core-04",level:"analyze",prompt:"测量一个负载电压时，电压表应如何接入，才能尽量不改变支路电流？",options:[["a","与负载串联，且内阻很小"],["b","与负载并联，且输入电阻很高"],["c","短接电源两端"],["d","串联接在地线上"]],answerId:"b",explanation:"电压表并联测量，输入电阻应足够高以减小对被测回路的负载效应。"}
  ],
  "kinetics": [
    {questionId:"kinetics-core-02",level:"understand",prompt:"反应物浓度随时间下降时，消耗速率通常怎样定义为正值？",options:[["a","Δ[A]/Δt"],["b","−Δ[A]/Δt"],["c","Δt/Δ[A]"],["d","[A]×t"]],answerId:"b",explanation:"反应物浓度下降导致斜率为负，消耗速率前取负号报告为正值。"},
    {questionId:"kinetics-core-03",level:"apply",prompt:"反应物浓度在 2 min 内从 0.50 mol/L 降到 0.30 mol/L，平均消耗速率是多少？",options:[["a","0.10 mol·L⁻¹·min⁻¹"],["b","0.20 mol·L⁻¹·min⁻¹"],["c","0.40 mol·L⁻¹·min⁻¹"],["d","0.80 mol·L⁻¹·min⁻¹"]],answerId:"a",explanation:"−Δ[A]/Δt=−(0.30−0.50)/2=0.10 mol·L⁻¹·min⁻¹。"},
    {questionId:"kinetics-core-04",level:"analyze",prompt:"研究者提高温度后观察到反应速率增加。要判断温度的影响，哪项设计最重要？",options:[["a","同时改变温度、浓度和搅拌速度"],["b","保持其他主要条件一致并重复测量"],["c","只记录最终产物颜色"],["d","删除偏离预期的测量点"]],answerId:"b",explanation:"控制其他变量并重复实验，才能减少混杂因素并评估测量波动。"}
  ],
  "evolution": [
    {questionId:"evolution-core-02",level:"understand",prompt:"生物学演化主要描述哪个层面的遗传变化？",options:[["a","单一个体一生中的学习变化"],["b","种群在世代间的遗传组成变化"],["c","个体主动改变基因以适应环境"],["d","所有个体必然变得更复杂"]],answerId:"b",explanation:"演化是种群遗传特征在世代间变化，不是个体有目的地改变基因。"},
    {questionId:"evolution-core-03",level:"apply",prompt:"某等位基因频率从 0.25 增至 0.31，频率增加了多少个百分点？",options:[["a","0.06 个百分点"],["b","6 个百分点"],["c","31 个百分点"],["d","56 个百分点"]],answerId:"b",explanation:"频率变化为 0.31−0.25=0.06，即 6 个百分点。"},
    {questionId:"evolution-core-04",level:"analyze",prompt:"一个很小的种群在没有明显环境差异的情况下，等位基因频率连续数代大幅波动。哪种机制应优先考虑？",options:[["a","遗传漂变"],["b","所有个体都发生定向突变"],["c","自然选择必然是唯一原因"],["d","基因频率不可能随机变化"]],answerId:"a",explanation:"有限种群中的随机抽样效应可能引起显著遗传漂变；仍需结合迁移和选择等机制分析。"}
  ],
  "data-structures": [
    {questionId:"data-structures-core-02",level:"understand",prompt:"队列（queue）的典型操作遵循哪种顺序？",options:[["a","后进先出"],["b","先进先出"],["c","随机访问"],["d","按键排序"]],answerId:"b",explanation:"队列按进入顺序处理元素，典型行为是先进先出。"},
    {questionId:"data-structures-core-03",level:"apply",prompt:"若需要频繁按整数索引读取第 i 个元素，哪种结构通常更合适？",options:[["a","数组"],["b","单链表"],["c","栈"],["d","优先队列"]],answerId:"a",explanation:"数组支持按索引常数时间访问；链表通常需要从头遍历。"},
    {questionId:"data-structures-core-04",level:"analyze",prompt:"一个系统需要按优先级快速取出当前最大任务，且不要求对全部任务有序遍历。哪种结构通常更合适？",options:[["a","普通栈"],["b","队列"],["c","最大堆"],["d","无序链表并每次全量排序"]],answerId:"c",explanation:"最大堆可在较低维护成本下快速读取并移除最大优先级元素；具体仍需比较更新频率与实现约束。"}
  ],
  "hydrology": [
    {questionId:"hydrology-core-02",level:"understand",prompt:"水文循环中的“通量”最接近哪种含义？",options:[["a","某储库中静止不变的水量"],["b","水在储库之间迁移的速率"],["c","流域边界的地名"],["d","水的化学元素组成"]],answerId:"b",explanation:"通量描述单位时间内跨越边界或在储库间转移的水量。"},
    {questionId:"hydrology-core-03",level:"apply",prompt:"简化年水量平衡中，降水 800 mm、蒸散 500 mm、储量增加 50 mm，估算径流深是多少？",options:[["a","250 mm"],["b","300 mm"],["c","350 mm"],["d","450 mm"]],answerId:"a",explanation:"Q=P−ET−ΔS=800−500−50=250 mm。"},
    {questionId:"hydrology-core-04",level:"analyze",prompt:"比较两个流域的径流深之前，哪项最重要？",options:[["a","确保流量、水深、面积与时间尺度定义一致"],["b","把缺测值全部设为零"],["c","忽略流域边界差异"],["d","只比较单日最大值"]],answerId:"a",explanation:"水文比较需要统一边界、单位、时间范围和缺测处理方式。"}
  ],
  "fuelcell": [
    {questionId:"fuelcell-core-02",level:"understand",prompt:"在 PEM 燃料电池中，质子主要通过哪一部分到达阴极？",options:[["a","外部负载导线"],["b","质子交换膜"],["c","双极板的电子回路"],["d","空气压缩机"]],answerId:"b",explanation:"质子交换膜传导质子并隔离电子，电子经外部电路输出。"},
    {questionId:"fuelcell-core-03",level:"apply",prompt:"一个电堆工作点电压 60 V、电流 20 A，直流输出功率是多少？",options:[["a","3 W"],["b","80 W"],["c","1200 W"],["d","3000 W"]],answerId:"c",explanation:"P=VI=60×20=1200 W，即 1.2 kW。"},
    {questionId:"fuelcell-core-04",level:"analyze",prompt:"极化曲线高电流密度区域电压快速下降，最可能需要重点检查哪类因素？",options:[["a","传质受限与反应物供给"],["b","显示器亮度"],["c","电堆外壳颜色"],["d","数据文件名"]],answerId:"a",explanation:"高电流区常更容易受气体传输、液态水管理和局部反应物浓度影响；需结合压差、流量和水热数据验证。"}
  ],
  "exoplanets": [
    {questionId:"exoplanets-core-02",level:"understand",prompt:"凌日法最直接观测到的信号是什么？",options:[["a","恒星亮度随时间的微弱下降"],["b","行星表面照片"],["c","行星内部温度"],["d","恒星化学组成的直接变化"]],answerId:"a",explanation:"行星经过恒星前方会遮挡部分星光，形成周期性亮度下降。"},
    {questionId:"exoplanets-core-03",level:"apply",prompt:"若理想化凌日深度 δ=0.01，按 δ≈(Rₚ/R★)² 估算半径比约为多少？",options:[["a","0.001"],["b","0.01"],["c","0.1"],["d","1.0"]],answerId:"c",explanation:"Rₚ/R★≈√0.01=0.1；真实分析需纳入轨道几何与恒星活动等因素。"},
    {questionId:"exoplanets-core-04",level:"analyze",prompt:"目录中一个行星参数字段为空值（null），最严谨的处理方式是什么？",options:[["a","将其改为零"],["b","用同类行星平均值直接替代"],["c","保留缺失状态并检查该字段的发布和测量说明"],["d","删除整个数据库来源"]],answerId:"c",explanation:"空值可能表示未发布、未测量或不适用，不能直接解释为零；应查字段定义和来源文献。"}
  ]
};
  const LEVELS = new Set(['recall','understand','apply','analyze']);
  const items = [
    {topicId:'calculus',questionId:'calculus-core-01',prompt:'导数 f′(a) 在函数图像上表示什么？',options:[['a','函数在全定义域的平均值'],['b','函数在 a 点处切线的斜率'],['c','函数图像与 x 轴围成的面积'],['d','函数在 a 点的纵坐标']],answerId:'b',explanation:'导数在该点存在时，表示函数在该点的瞬时变化率，其几何意义是切线斜率。'},
    {topicId:'circuits',questionId:'circuits-core-01',prompt:'理想电阻两端电压为 10 V，电阻为 5 Ω，电流是多少？',options:[['a','0.5 A'],['b','2 A'],['c','5 A'],['d','50 A']],answerId:'b',explanation:'由欧姆定律 I=V/R=10/5=2 A。'},
    {topicId:'kinetics',questionId:'kinetics-core-01',prompt:'化学反应速率通常表示什么？',options:[['a','反应物或产物数量随时间的变化率'],['b','反应容器的颜色'],['c','反应物的总质量必然增加'],['d','反应完成后的最终温度']],answerId:'a',explanation:'反应速率通过反应物消耗或产物生成随时间的变化来定义。'},
    {topicId:'evolution',questionId:'evolution-core-01',prompt:'自然选择要产生可遗传的演化响应，最关键的前提是什么？',options:[['a','种群中存在可遗传变异且繁殖成功率有差异'],['b','所有个体都想改变自身基因'],['c','环境永远不变化'],['d','每个个体都必须存活到老年']],answerId:'a',explanation:'自然选择依赖可遗传变异与繁殖成功差异，使相关遗传变异在后代中的比例发生变化。'},
    {topicId:'data-structures',questionId:'data-structures-core-01',prompt:'栈（stack）的典型操作顺序是什么？',options:[['a','先进先出'],['b','后进先出'],['c','随机排序'],['d','按数值自动排序']],answerId:'b',explanation:'栈遵循后进先出，最近压入的元素最先弹出。'},
    {topicId:'hydrology',questionId:'hydrology-core-01',prompt:'在简化流域水量平衡中，降水量通常需要分配到哪些主要项？',options:[['a','蒸散、径流和储量变化'],['b','只分配到河流长度'],['c','只分配到空气温度'],['d','只能变成地下水']],answerId:'a',explanation:'在明确边界和时间尺度后，简化水量平衡可写为 P=ET+Q+ΔS。'},
    {topicId:'fuelcell',questionId:'fuelcell-core-01',prompt:'PEM 燃料电池放电时，电子从阳极到阴极主要经过哪里？',options:[['a','质子交换膜'],['b','外部电路和负载'],['c','冷却液通道'],['d','空气入口管道']],answerId:'b',explanation:'质子通过质子交换膜迁移，电子则经外部电路输出电能后到达阴极。'},
    {topicId:'exoplanets',questionId:'exoplanets-core-01',prompt:'视向速度法主要通过什么信号探测行星对恒星的引力作用？',options:[['a','恒星光谱线的周期性多普勒位移'],['b','行星地表颜色'],['c','太阳风速度'],['d','恒星表面照片中的行星阴影']],answerId:'a',explanation:'行星使恒星围绕共同质心运动，观测到的视向速度变化会反映在光谱多普勒位移中。'},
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
  ].map(item => {
    const questions = [{
      topicId:item.topicId,
      questionId:item.questionId,
      prompt:item.prompt,
      options:item.options.map(option=>({id:option[0],label:option[1]})),
      answerId:item.answerId,
      explanation:item.explanation,
      level:'recall',
      sourceTopicId:item.topicId,
      reviewStatus:'review-needed',
      questionVersion:BANK_VERSION
    }].concat((SUPPLEMENTAL_QUESTIONS[item.topicId]||[]).map(question=>Object.assign({
      topicId:item.topicId,
      sourceTopicId:item.topicId,
      reviewStatus:'review-needed',
      questionVersion:BANK_VERSION
    },question,{options:question.options.map(option=>({id:option[0],label:option[1]}))})));
    return Object.freeze({
    topicId:item.topicId,
    questions:Object.freeze(questions.map(question=>Object.freeze({
      ...question,
      options:Object.freeze(question.options.map(option=>Object.freeze(option)))
    }))),
    questionCount:questions.length,
    questionId:item.questionId,
    prompt:item.prompt,
    options:Object.freeze(item.options.map(option=>Object.freeze({id:option[0],label:option[1]}))),
    answerId:item.answerId,
    explanation:item.explanation,
    sourceTopicId:item.topicId,
    reviewStatus:'review-needed',
    questionVersion:BANK_VERSION
  });
  });
  const byTopic = new Map(items.map(item=>[item.topicId,item]));
  function getQuestion(topicId,questionId) {
    const topic=byTopic.get(topicId);
    return topic?(topic.questions||[]).find(question=>question.questionId===questionId)||null:null;
  }
  function validate(records) {
    const values=records===undefined?items:records;
    if(!Array.isArray(values))return {valid:false,errors:['items-not-array']};
    const errors=[];
    const ids=new Set();
    const topicIds=new Set();
    let questionCount=0;
    values.forEach((item,index)=>{
      const prefix='item-'+index+':';
      if(!item||typeof item!=='object'){errors.push(prefix+'not-object');return;}
      if(typeof item.topicId!=='string'||!/^[a-z0-9-]{2,40}$/.test(item.topicId))errors.push(prefix+'topic-id-invalid');
      else if(topicIds.has(item.topicId))errors.push(prefix+'topic-id-duplicate');
      else topicIds.add(item.topicId);
      if(typeof item.questionId!=='string'||!/^[a-z0-9-]{2,60}$/.test(item.questionId))errors.push(prefix+'question-id-invalid');
      // Global uniqueness is checked against each question object below.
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
      if(!Array.isArray(item.questions)||item.questions.length!==4)errors.push(prefix+'exactly-four-levelled-questions-required');
      else {
        const levels=new Set();
        item.questions.forEach((question,questionIndex)=>{
          questionCount++;
          const qPrefix=prefix+'question-'+questionIndex+':';
          if(!question||typeof question!=='object'){errors.push(qPrefix+'not-object');return;}
          if(question.topicId!==item.topicId)errors.push(qPrefix+'topic-id-mismatch');
          if(typeof question.questionId!=='string'||!/^[a-z0-9-]{2,60}$/.test(question.questionId))errors.push(qPrefix+'question-id-invalid');
          else if(ids.has(question.questionId))errors.push(qPrefix+'question-id-duplicate');
          else ids.add(question.questionId);
          if(!question.prompt||typeof question.prompt!=='string'||!question.prompt.trim())errors.push(qPrefix+'prompt-missing');
          if(!question.explanation||typeof question.explanation!=='string'||!question.explanation.trim())errors.push(qPrefix+'explanation-missing');
          if(!LEVELS.has(question.level))errors.push(qPrefix+'cognitive-level-invalid');
          else if(levels.has(question.level))errors.push(qPrefix+'cognitive-level-duplicate');
          else levels.add(question.level);
          if(question.reviewStatus!=='review-needed')errors.push(qPrefix+'review-status-must-remain-pending');
          if(question.sourceTopicId!==item.topicId)errors.push(qPrefix+'source-topic-mismatch');
          if(!Array.isArray(question.options)||question.options.length!==4)errors.push(qPrefix+'exactly-four-options-required');
          else {
            const optionIds=question.options.map(option=>option&&option.id);
            if(optionIds.some(id=>typeof id!=='string'||!/^[a-d]$/.test(id))||new Set(optionIds).size!==4)errors.push(qPrefix+'option-ids-invalid');
            if(question.options.some(option=>!option||typeof option.label!=='string'||!option.label.trim()))errors.push(qPrefix+'option-label-missing');
            if(!optionIds.includes(question.answerId))errors.push(qPrefix+'answer-not-in-options');
          }
        });
        if(levels.size!==4)errors.push(prefix+'all-four-cognitive-levels-required');
      }
    });
    const evidence=root.PennyScienceEvidence;
    if(evidence&&typeof evidence.get==='function'){
      values.forEach((item,index)=>{
        if(item&&typeof item.topicId==='string'&&!evidence.get(item.sourceTopicId))errors.push('item-'+index+':source-evidence-missing');
      });
    }
    return {valid:errors.length===0,errors,count:values.length,questionCount};
  }
  root.PennySciencePractice=Object.freeze({
    version:BANK_VERSION,
    items:Object.freeze(items),
    get:topicId=>byTopic.get(topicId)||null,
    getQuestion,
    validate
  });
})(typeof window!=='undefined'?window:globalThis);
