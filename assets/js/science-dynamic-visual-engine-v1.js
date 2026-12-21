/* Penny Science Dynamic Visual Engine v1.
 * Twenty-four topic-specific, offline-first SVG models.
 * These are explicit teaching models, not fabricated measured datasets.
 */
(function (root) {
  'use strict';

  const TOPICS = Object.freeze([
    'functions','statistics','calculus','mechanics','energy','circuits',
    'reactions','electrochem','kinetics','cell','ecosystem','evolution',
    'algorithms','ml','data-structures','climate','remote','hydrology',
    'materials','systems','fuelcell','solar','stars','exoplanets'
  ]);

  const DEFINITIONS = {
    functions:{title:'函数变化观察台',family:'MATHEMATICS / FUNCTION LAB',subtitle:'拖动 x，观察函数值与斜率如何同步变化。',controls:[['x','自变量 x',-4,4,0.1,1,'']],kind:'curve'},
    statistics:{title:'抽样分布实验台',family:'MATHEMATICS / STATISTICAL INFERENCE',subtitle:'改变样本量与置信水平，观察标准误和区间宽度。',controls:[['n','样本量 n',10,500,10,100,'个'],['confidence','置信水平',90,99,1,95,'%']],kind:'statistics'},
    calculus:{title:'瞬时变化率实验台',family:'MATHEMATICS / CALCULUS',subtitle:'移动切点，比较割线与切线，实时读取导数。',controls:[['x','切点 x',-3,3,0.05,1,'']],kind:'calculus'},
    mechanics:{title:'抛体运动实验台',family:'PHYSICS / MOTION SIMULATOR',subtitle:'改变初速度和发射角，轨迹、射程与最高点即时更新。',controls:[['speed','初速度',8,40,1,24,'m/s'],['angle','发射角',15,75,1,45,'°']],kind:'mechanics'},
    energy:{title:'热力学能量流实验台',family:'PHYSICS / ENERGY BALANCE',subtitle:'改变热量输入与系统做功，观察内能变化方向。',controls:[['heat','传入热量 Q',0,1200,10,600,'kJ'],['work','系统做功 W',0,1000,10,350,'kJ']],kind:'energy'},
    circuits:{title:'串联电路实验台',family:'PHYSICS / CIRCUIT ANALYZER',subtitle:'调整电压与电阻，实时显示电流和各电阻压降。',controls:[['voltage','电源电压',3,24,0.5,12,'V'],['r1','电阻 R₁',10,120,1,30,'Ω'],['r2','电阻 R₂',10,120,1,60,'Ω']],kind:'circuits'},
    reactions:{title:'反应速率实验台',family:'CHEMISTRY / REACTION KINETICS',subtitle:'升高温度或改变初始浓度，观察浓度—时间曲线。',controls:[['temperature','反应温度',280,380,1,298,'K'],['concentration','初始浓度',0.1,2,0.05,1,'mol/L']],kind:'kinetics'},
    electrochem:{title:'电化学电池分析台',family:'CHEMISTRY / ELECTROCHEMISTRY',subtitle:'改变离子反应商，观察能斯特电势与电子流向。',controls:[['ratio','反应商 Q',0.01,10,0.01,1,''],['temperature','电池温度',273,333,1,298,'K']],kind:'electrochem'},
    kinetics:{title:'活化能与温度响应',family:'CHEMISTRY / ARRHENIUS MODEL',subtitle:'调整活化能和温度，比较反应速率常数的数量级。',controls:[['temperature','反应温度',280,380,1,310,'K'],['activation','活化能',20,90,1,50,'kJ/mol']],kind:'arrhenius'},
    cell:{title:'基因表达动态观察台',family:'BIOLOGY / MOLECULAR BIOLOGY',subtitle:'调节转录效率与核糖体数量，观察信息流和相对产出。',controls:[['expression','转录效率',10,100,1,70,'%'],['ribosomes','核糖体数量',1,12,1,5,'个']],kind:'cell'},
    ecosystem:{title:'生态能量金字塔',family:'BIOLOGY / ECOSYSTEM MODEL',subtitle:'调节初级生产能量与营养级传递效率。',controls:[['energy','生产者能量',100,10000,100,1000,'kJ'],['efficiency','传递效率',5,30,1,10,'%']],kind:'ecosystem'},
    evolution:{title:'自然选择频率模拟器',family:'BIOLOGY / POPULATION GENETICS',subtitle:'改变初始等位基因频率和选择系数，观察多代变化。',controls:[['frequency','初始频率 p₀',0.05,0.95,0.01,0.3,''],['selection','选择系数 s',0,0.5,0.01,0.15,'']],kind:'evolution'},
    algorithms:{title:'二分查找可视化调试器',family:'COMPUTER SCIENCE / ALGORITHM TRACE',subtitle:'改变目标值，逐步追踪 low、mid、high 如何收缩。',controls:[['target','目标值',0,90,1,17,'']],kind:'algorithms'},
    ml:{title:'机器学习泛化曲线',family:'COMPUTER SCIENCE / MODEL DIAGNOSTICS',subtitle:'调节模型复杂度和训练数据比例，观察欠拟合与过拟合示意。',controls:[['complexity','模型复杂度',1,10,0.1,5,''],['training','训练数据占比',50,90,1,70,'%']],kind:'ml'},
    'data-structures':{title:'数据结构操作沙盘',family:'COMPUTER SCIENCE / DATA STRUCTURES',subtitle:'切换栈与队列，改变操作次数，观察数据进出顺序。',controls:[['mode','结构类型',0,1,1,0,''],['operations','操作次数',1,8,1,5,'次']],kind:'structures'},
    climate:{title:'地球能量收支分析台',family:'EARTH SCIENCE / CLIMATE SYSTEM',subtitle:'改变反照率和辐射强迫，实时核算吸收与出射能量。',controls:[['albedo','行星反照率',0.1,0.6,0.01,0.3,''],['forcing','辐射强迫',-2,6,0.1,0,'W/m²']],kind:'climate'},
    remote:{title:'卫星遥感指数分析台',family:'EARTH SCIENCE / REMOTE SENSING',subtitle:'调节红光与近红外反射率，观察 NDVI 和像元响应。',controls:[['red','红光反射率',0.02,0.6,0.01,0.15,''],['nir','近红外反射率',0.1,0.9,0.01,0.65,'']],kind:'remote'},
    hydrology:{title:'流域水量平衡模拟器',family:'EARTH SCIENCE / HYDROLOGY',subtitle:'调节降水、蒸散与径流，实时得到储量变化。',controls:[['precipitation','降水量 P',0,300,5,120,'mm'],['evaporation','蒸散 ET',0,200,5,60,'mm'],['runoff','径流 R',0,150,5,40,'mm']],kind:'hydrology'},
    materials:{title:'多孔材料微结构实验台',family:'ENGINEERING / MATERIALS SCIENCE',subtitle:'调节孔隙率与颗粒尺度，观察孔隙网络和相对渗透趋势。',controls:[['porosity','孔隙率',5,60,1,28,'%'],['grain','颗粒尺度',10,500,5,100,'μm']],kind:'materials'},
    systems:{title:'反馈控制响应实验台',family:'ENGINEERING / CONTROL SYSTEMS',subtitle:'调整比例增益，比较系统响应速度和稳态误差。',controls:[['gain','比例增益 Kp',0.1,5,0.1,1.5,''],['setpoint','目标设定值',10,100,1,60,'%']],kind:'systems'},
    fuelcell:{title:'PEM 燃料电池极化分析台',family:'ENGINEERING / PEM FUEL CELL',subtitle:'调整电流密度与工作温度，观察单电池电压和功率密度。',controls:[['current','电流密度',0.1,2.5,0.05,1,'A/cm²'],['temperature','电池温度',50,90,1,70,'°C']],kind:'fuelcell'},
    solar:{title:'开普勒轨道动力学',family:'SPACE SCIENCE / ORBITAL MECHANICS',subtitle:'改变轨道半长轴与恒星质量，观察轨道尺度和周期。',controls:[['axis','半长轴 a',0.3,8,0.1,1,'AU'],['mass','恒星质量',0.2,2.5,0.05,1,'M☉']],kind:'solar'},
    stars:{title:'恒星光谱与光度分析台',family:'SPACE SCIENCE / STELLAR PHYSICS',subtitle:'调节有效温度和半径，观察峰值波长与相对光度。',controls:[['temperature','有效温度',3000,12000,100,5772,'K'],['radius','恒星半径',0.3,3,0.05,1,'R☉']],kind:'stars'},
    exoplanets:{title:'系外行星凌日观测台',family:'SPACE SCIENCE / EXOPLANET TRANSIT',subtitle:'改变行星与恒星半径，观察光变曲线和凌日深度。',controls:[['planet','行星半径',0.5,15,0.1,3,'R⊕'],['star','恒星半径',0.4,2,0.05,1,'R☉']],kind:'exoplanets'}
  };

  function clamp(v,lo,hi){return Math.min(hi,Math.max(lo,Number.isFinite(Number(v))?Number(v):lo));}
  function fmt(v,d){return Number(v).toFixed(d===undefined?2:d);}
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function readValues(root,def){
    const values={};
    def.controls.forEach(c=>{
      const field=root.querySelector('[data-dv-field="'+c[0]+'"]');
      values[c[0]]=field?(field.type==='select-one'?Number(field.value):Number(field.value)):c[5];
    });
    return values;
  }
  function controlMarkup(c){
    const key=c[0],label=c[1],min=c[2],max=c[3],step=c[4],value=c[5],unit=c[6];
    if(key==='mode'){
      return '<label class="dv-control dv-control--select"><span>'+esc(label)+'</span><select data-dv-field="'+key+'"><option value="0" '+(value===0?'selected':'')+'>栈 · 后进先出</option><option value="1" '+(value===1?'selected':'')+'>队列 · 先进先出</option></select></label>';
    }
    return '<label class="dv-control"><span class="dv-control-heading"><b>'+esc(label)+'</b><output data-dv-value="'+key+'">'+fmt(value,step<1?2:0)+' '+esc(unit)+'</output></span><input type="range" data-dv-field="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"><span class="dv-control-scale"><i>'+min+'</i><i>'+max+' '+esc(unit)+'</i></span></label>';
  }
  function svgBase(title,body){
    return '<svg class="dv-svg" viewBox="0 0 760 330" role="img" aria-label="'+esc(title)+'"><defs>'+
      '<linearGradient id="dv-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#62ead5" stop-opacity=".34"/><stop offset="1" stop-color="#62ead5" stop-opacity="0"/></linearGradient>'+
      '<linearGradient id="dv-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe29a"/><stop offset="1" stop-color="#f7a94d"/></linearGradient>'+
      '<radialGradient id="dv-glow"><stop offset="0" stop-color="#70f3dd" stop-opacity=".8"/><stop offset="1" stop-color="#70f3dd" stop-opacity="0"/></radialGradient>'+
      '</defs><rect x="0" y="0" width="760" height="330" rx="18" fill="#071827"/>'+
      '<g class="dv-grid">'+Array.from({length:8},(_,i)=>'<path d="M'+(60+i*90)+' 24V290"/>').join('')+
      Array.from({length:5},(_,i)=>'<path d="M36 '+(55+i*54)+'H730"/>').join('')+'</g>'+body+'</svg>';
  }
  function plotPath(points){
    return points.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
  }
  function plotScene(title,path,point,extra,labels){
    return svgBase(title,
      '<path class="dv-axis" d="M54 275H726 M60 284V34"/>'+
      '<path class="dv-curve" d="'+path+'"/>'+
      (extra||'')+
      (point?'<circle class="dv-point dv-pulse" cx="'+point[0]+'" cy="'+point[1]+'" r="7"/><circle cx="'+point[0]+'" cy="'+point[1]+'" r="18" fill="url(#dv-glow)"/>':'')+
      '<g class="dv-label">'+(labels||'')+'</g>');
  }
  function pathFromFunction(fn,x0,x1,mapX,mapY,count){
    const points=[];
    for(let i=0;i<=count;i++){const x=x0+(x1-x0)*i/count;points.push([mapX(x),mapY(fn(x))]);}
    return plotPath(points);
  }
  function sceneCurve(topic,v,kind){
    const cubic=kind==='calculus';
    const min=cubic?-3:-4,max=cubic?3:4;
    const fn=x=>cubic?0.25*x*x*x-x:0.5*x*x;
    const derivative=x=>cubic?0.75*x*x-1:x;
    const x=clamp(v.x,min,max),y=fn(x),s=derivative(x);
    const mapX=t=>80+(t-min)/(max-min)*600;
    const mapY=z=>235-z*(cubic?36:26);
    const path=pathFromFunction(fn,min,max,mapX,mapY,96);
    const px=mapX(x),py=mapY(y);
    const tangentY=z=>y+s*(z-x);
    const tangent='M'+mapX(min)+' '+mapY(tangentY(min))+'L'+mapX(max)+' '+mapY(tangentY(max));
    const labels='<text x="85" y="26">'+(cubic?'f(x)=0.25x³−x':'f(x)=0.5x²')+'</text><text x="680" y="306">x</text><text x="38" y="42">f(x)</text><text x="500" y="48">切线斜率 '+fmt(s,2)+'</text><text x="'+(px+14)+'" y="'+(py-14)+'">P('+fmt(x,2)+', '+fmt(y,2)+')</text>';
    return {svg:plotScene('函数曲线与切线',path,[px,py],'<path class="dv-tangent" d="'+tangent+'"/><path class="dv-guide" d="M'+px+' '+py+'V275 M60 '+py+'H'+px+'"/>',labels),
      metrics:[['函数值 f(x)',fmt(y,3)],['导数 f′(x)',fmt(s,3)],['切线方向',s>0?'递增':s<0?'递减':'水平']],
      insight:'当前位置的斜率为 '+fmt(s,3)+'；切线越陡，函数在该点的瞬时变化率绝对值越大。'};
  }
  function sceneStatistics(v){
    const n=clamp(v.n,10,500);
    const c=Math.round(clamp(v.confidence,90,99));
    // Two-sided central normal quantiles for the selectable 90%–99% levels.
    // The model assumes a known population standard deviation sigma = 15.
    const zScores=[
      1.6448536269514722,1.6953977102721358,1.7506860712521692,
      1.8119106729525973,1.8807936081512509,1.959963984540054,
      2.053748910631823,2.17009037758456,2.3263478740408408,
      2.5758293035489004
    ];
    const z=zScores[c-90];
    const se=15/Math.sqrt(n),margin=z*se;
    const bell=[];
    for(let i=0;i<=100;i++){const x=-3.5+i*7/100;bell.push([80+i*6,245-145*Math.exp(-x*x/2)]);}
    const band=clamp(margin/15,0.2,1.8)*77;
    const extra='<path d="'+plotPath([[380-band,245],[380-band,245],[380+band,245],[380+band,245]])+'" fill="none"/>'+
      '<path class="dv-band" d="M'+(380-band)+' 245 '+bell.filter(p=>p[0]>=380-band&&p[0]<=380+band).map(p=>'L'+p[0]+' '+p[1]).join(' ')+' L'+(380+band)+' 245Z"/>'+
      '<path class="dv-guide" d="M380 72V253 M'+(380-band)+' 205V260 M'+(380+band)+' 205V260"/>';
    const body='<path class="dv-axis" d="M54 245H726"/><path class="dv-curve" d="'+plotPath(bell)+'"/>'+extra+
      '<g class="dv-label"><text x="80" y="26">重复抽样的均值分布（示意）</text><text x="380" y="294" text-anchor="middle">估计值 ± '+fmt(margin,2)+'（'+c+'% 置信区间）</text><text x="90" y="270">低</text><text x="675" y="270">高</text></g>';
    return {svg:svgBase('抽样分布与置信区间',body),
      metrics:[['样本量',String(n)],['标准误',fmt(se,2)],['区间半宽',fmt(margin,2)]],
      insight:'本模型假设总体标准差 σ = 15 已知；样本量 n = '+n+' 时，标准误按 σ/√n 计算，当前区间采用 '+c+'% 双侧置信水平。'};
  }
  function sceneMechanics(v){
    const speed=clamp(v.speed,8,40),angle=clamp(v.angle,15,75),g=9.81,rad=angle*Math.PI/180;
    const vx=speed*Math.cos(rad),vy=speed*Math.sin(rad),flight=2*vy/g,range=vx*flight,height=vy*vy/(2*g);
    const scaleX=600/Math.max(15,range),scaleY=190/Math.max(6,height);
    const pts=[];
    for(let i=0;i<=80;i++){const t=flight*i/80,x=vx*t,y=vy*t-.5*g*t*t;pts.push([80+x*scaleX,255-y*scaleY]);}
    const position=v.play===undefined?0.5:v.play;
    const t=flight*position,x=vx*t,y=vy*t-.5*g*t*t;
    const px=80+x*scaleX,py=255-y*scaleY;
    const body='<path class="dv-axis" d="M54 255H725 M80 280V35"/><path class="dv-ground" d="M55 256H725"/>'+
      '<path class="dv-curve" d="'+plotPath(pts)+'"/><path class="dv-guide" d="M80 255L'+(80+vx*8)+' '+(255-vy*8)+'"/>'+
      '<path class="dv-vector" d="M'+px+' '+py+'L'+(px+vx*2.7)+' '+(py-vy*2.7)+'"/>'+
      '<circle class="dv-point dv-pulse" cx="'+px+'" cy="'+py+'" r="8"/>'+
      '<circle cx="80" cy="255" r="6" fill="#f6c56b"/>'+
      '<g class="dv-label"><text x="85" y="28">y(t)=v₀sinθ·t−½gt²</text><text x="'+(px+14)+'" y="'+(py-14)+'">t='+fmt(t,2)+' s</text><text x="660" y="290">x (m)</text><text x="32" y="44">y</text><text x="520" y="235">R = '+fmt(range,1)+' m</text></g>';
    return {svg:svgBase('抛体轨迹实时模型',body),
      metrics:[['水平射程',fmt(range,2)+' m'],['最高点',fmt(height,2)+' m'],['飞行时间',fmt(flight,2)+' s']],
      insight:'发射角 '+angle+'°、初速度 '+speed+' m/s；忽略空气阻力，水平速度保持不变，竖直方向受重力加速度影响。'};
  }
  function sceneEnergy(v){
    const q=clamp(v.heat,0,1200),w=clamp(v.work,0,1000),du=q-w;
    const body='<rect class="dv-system" x="265" y="84" width="230" height="150" rx="22"/>'+
      '<path class="dv-flow dv-flow--heat" d="M52 158H255" stroke-width="'+(3+q/120)+'"/>'+
      '<path class="dv-flow dv-flow--work" d="M505 158H710" stroke-width="'+(3+w/110)+'"/>'+
      '<path class="dv-guide" d="M260 60V255 M500 60V255"/>'+
      '<g class="dv-label"><text x="150" y="118" text-anchor="middle">Q = '+fmt(q,0)+' kJ</text><text x="150" y="205" text-anchor="middle">热量输入</text><text x="380" y="142" text-anchor="middle">系统</text><text x="380" y="171" text-anchor="middle">ΔU = Q − W</text><text x="380" y="207" text-anchor="middle">'+fmt(du,0)+' kJ</text><text x="610" y="118" text-anchor="middle">W = '+fmt(w,0)+' kJ</text><text x="610" y="205" text-anchor="middle">对外做功</text></g>';
    return {svg:svgBase('热量与功的能量流',body),
      metrics:[['热量输入 Q',fmt(q,0)+' kJ'],['系统做功 W',fmt(w,0)+' kJ'],['内能变化 ΔU',(du>=0?'+':'')+fmt(du,0)+' kJ']],
      insight:du>=0?'输入热量大于系统做功，系统内能增加。':'系统对外做功大于热量输入，系统内能减少。'};
  }
  function sceneCircuits(v){
    const voltage=clamp(v.voltage,3,24),r1=clamp(v.r1,10,120),r2=clamp(v.r2,10,120);
    const current=voltage/(r1+r2),v1=current*r1,v2=current*r2,power=voltage*current;
    const body='<rect class="dv-resistor" x="250" y="83" width="95" height="44" rx="8"/><rect class="dv-resistor" x="455" y="83" width="95" height="44" rx="8"/>'+
      '<path class="dv-wire" d="M110 105H250 M345 105H455 M550 105H650V255H110V105"/>'+
      '<path class="dv-flow" d="M130 105H225 M365 105H430 M565 105H635" />'+
      '<circle class="dv-source" cx="110" cy="180" r="32"/><path class="dv-wire" d="M110 105V148 M110 212V255"/>'+
      '<g class="dv-label"><text x="110" y="185" text-anchor="middle">'+fmt(voltage,1)+' V</text><text x="297" y="111" text-anchor="middle">R₁ '+fmt(r1,0)+' Ω</text><text x="502" y="111" text-anchor="middle">R₂ '+fmt(r2,0)+' Ω</text><text x="400" y="225" text-anchor="middle">I = '+fmt(current,3)+' A</text><text x="400" y="287" text-anchor="middle">串联电路：I 相同，电压分配</text></g>';
    return {svg:svgBase('串联电路与电子流动',body),
      metrics:[['电流 I',fmt(current,3)+' A'],['R₁ 压降',fmt(v1,2)+' V'],['总功率',fmt(power,2)+' W']],
      insight:'串联总电阻为 '+fmt(r1+r2,0)+' Ω；电流处处相同，电压降与各电阻成正比。'};
  }
  function sceneKinetics(v,kind){
    const temp=clamp(v.temperature,280,380),c0=clamp(v.concentration||1,0.1,2);
    const ea=kind==='arrhenius'?clamp(v.activation,20,90)*1000:40000;
    const R=8.314,T0=298.15,k0=0.005,k=k0*Math.exp(ea/R*(1/T0-1/temp));
    const pts=[];
    for(let i=0;i<=90;i++){const t=i/90*180,c=c0*Math.exp(-k*t);pts.push([75+i*6.7,255-c/c0*205]);}
    const half=Math.log(2)/k;
    const body='<path class="dv-axis" d="M55 255H725 M75 270V38"/><path class="dv-band" d="M75 255L'+pts.map(p=>p[0]+' '+p[1]).join(' L')+'L678 255Z"/>'+
      '<path class="dv-curve" d="'+plotPath(pts)+'"/><path class="dv-guide" d="M75 '+(255-102.5)+'H'+(75+Math.min(90,half/180*90)*6.7)+'V255"/>'+
      '<g class="dv-label"><text x="82" y="28">C(t) = C₀ · e⁻ᵏᵗ</text><text x="82" y="289">0 s</text><text x="660" y="289">180 s</text><text x="700" y="45">C/C₀</text><text x="445" y="66">k = '+fmt(k,4)+' s⁻¹</text></g>';
    return {svg:svgBase('浓度随时间衰减',body),
      metrics:[['速率常数 k',fmt(k,4)+' s⁻¹'],['半衰期',fmt(half,1)+' s'],['初始浓度',fmt(c0,2)+' mol/L']],
      insight:'温度 '+temp+' K、活化能 '+fmt(ea/1000,0)+' kJ/mol；升温会提高 Arrhenius 速率常数。曲线为一级反应教学模型。'};
  }
  function sceneElectrochem(v){
    const temp=clamp(v.temperature,273,333),q=clamp(v.ratio,0.01,10),E=1.10-(8.314*temp/(2*96485))*Math.log(q);
    const width=clamp(E/1.25,0.3,1.1)*150;
    const body='<path class="dv-wire" d="M165 95V55H595V95"/><path class="dv-flow" d="M210 55H540"/>'+
      '<path class="dv-membrane" d="M372 95V265"/><rect class="dv-chamber" x="82" y="105" width="245" height="160" rx="16"/><rect class="dv-chamber" x="435" y="105" width="245" height="160" rx="16"/>'+
      '<rect class="dv-electrode" x="145" y="125" width="32" height="115" rx="6"/><rect class="dv-electrode dv-electrode--cathode" x="585" y="125" width="32" height="115" rx="6"/>'+
      '<g class="dv-label"><text x="160" y="89" text-anchor="middle">Zn 阳极</text><text x="600" y="89" text-anchor="middle">Cu 阴极</text><text x="160" y="157">Zn → Zn²⁺ + 2e⁻</text><text x="160" y="190">氧化 · 释放电子</text><text x="555" y="157">Cu²⁺ + 2e⁻ → Cu</text><text x="555" y="190">还原 · 接收电子</text><text x="380" y="285" text-anchor="middle">E = '+fmt(E,3)+' V · 温度 '+fmt(temp,0)+' K</text><text x="380" y="29" text-anchor="middle">e⁻ 外电路：Zn → Cu</text></g>';
    return {svg:svgBase('原电池电极与离子迁移',body),
      metrics:[['电池电势 E',fmt(E,3)+' V'],['反应商 Q',fmt(q,2)],['温度 T',fmt(temp,0)+' K']],
      insight:'能斯特方程显示，电势取决于温度与反应商；本模型以 Zn/Cu 电池标准电势 1.10 V 作教学基准。'};
  }
  function sceneCell(v){
    const expression=clamp(v.expression,10,100),ribosomes=clamp(v.ribosomes,1,12),protein=expression/100*ribosomes*12;
    const nodes=Array.from({length:ribosomes},(_,i)=>'<circle class="dv-protein dv-pulse" cx="'+(455+(i%6)*31)+'" cy="'+(188+Math.floor(i/6)*35)+'" r="9"/>').join('');
    const body='<path class="dv-dna" d="M80 80C180 110 75 185 175 220 M175 80C75 110 180 185 80 220 M93 94H163 M85 130H172 M88 170H166 M100 205H155"/>'+
      '<path class="dv-flow" d="M195 150H290 M385 150H440"/><path class="dv-rna" d="M305 150C325 105 350 195 370 150"/>'+
      '<ellipse class="dv-ribosome" cx="500" cy="150" rx="70" ry="40"/>'+nodes+
      '<g class="dv-label"><text x="125" y="48" text-anchor="middle">DNA</text><text x="340" y="92" text-anchor="middle">mRNA 转录</text><text x="500" y="90" text-anchor="middle">核糖体翻译</text><text x="590" y="275" text-anchor="middle">蛋白质相对产出 '+fmt(protein,1)+'</text></g>';
    return {svg:svgBase('DNA 转录与翻译的信息流',body),
      metrics:[['转录效率',fmt(expression,0)+'%'],['核糖体数量',String(ribosomes)],['相对蛋白产出',fmt(protein,1)+' 单位']],
      insight:'DNA 信息经转录形成 mRNA，再由核糖体翻译为多肽；产出指标是控制变量的相对示意，不是细胞实测值。'};
  }
  function sceneEcosystem(v){
    const energy=clamp(v.energy,100,10000),eff=clamp(v.efficiency,5,30),levels=[energy,energy*eff/100,energy*(eff/100)**2,energy*(eff/100)**3];
    const maxW=430;
    const bars=levels.map((x,i)=>{const w=maxW*x/energy,x0=380-w/2,y=52+i*62;return '<rect class="dv-energy-bar dv-energy-bar--'+i+'" x="'+x0+'" y="'+y+'" width="'+w+'" height="34" rx="8"/><text class="dv-label-text" x="380" y="'+(y+22)+'" text-anchor="middle">'+fmt(x,1)+' kJ</text>';}).join('');
    const names=['生产者','初级消费者','次级消费者','三级消费者'];
    const labels=names.map((n,i)=>'<text class="dv-label-text" x="70" y="'+(74+i*62)+'">'+n+'</text>').join('');
    const body=bars+labels+'<text class="dv-label-text" x="600" y="300">传递效率 '+fmt(eff,0)+'%</text>';
    return {svg:svgBase('营养级能量递减',body),
      metrics:[['生产者能量',fmt(levels[0],0)+' kJ'],['次级消费者',fmt(levels[2],1)+' kJ'],['三级消费者',fmt(levels[3],2)+' kJ']],
      insight:'本模型每级采用同一传递效率 '+eff+'%；实际传递效率随生态系统、物种和环境变化，不是固定 10%。'};
  }
  function sceneEvolution(v){
    let p=clamp(v.frequency,0.05,0.95),s=clamp(v.selection,0,0.5);const p0=p,points=[];
    for(let g=0;g<=50;g++){points.push([75+g*12.5,255-p*205]);const wA=1+s;p=(p*wA)/(p*wA+(1-p));}
    const end=p,body='<path class="dv-axis" d="M55 255H725 M75 270V40"/><path class="dv-curve" d="'+plotPath(points)+'"/><path class="dv-guide" d="M75 '+(255-p0*205)+'H725"/><g class="dv-label"><text x="80" y="28">等位基因 A 频率</text><text x="685" y="288">代数</text><text x="90" y="290">0</text><text x="680" y="290">50</text><text x="520" y="56">终值 '+fmt(end,3)+'</text></g>';
    return {svg:svgBase('等位基因频率随世代变化',body),
      metrics:[['初始频率 p₀',fmt(p0,2)],['选择系数 s',fmt(s,2)],['第 50 代频率',fmt(end,3)]],
      insight:'此模型仅演示有利等位基因在确定性选择下的变化；未加入遗传漂变、突变、迁移和群体结构。'};
  }
  const SEARCH=[2,4,7,10,13,17,21,25,29,34,40,48,53,61,72,85];
  function sceneAlgorithms(v){
    const target=clamp(v.target,0,90),trace=[];let lo=0,hi=SEARCH.length-1,found=-1;
    while(lo<=hi){const mid=Math.floor((lo+hi)/2),value=SEARCH[mid];trace.push({lo,hi,mid,value});if(value===target){found=mid;break;}if(target<value)hi=mid-1;else lo=mid+1;}
    const boxes=SEARCH.map((n,i)=>{const active=trace.some(t=>t.mid===i);return '<rect class="'+(active?'dv-search-hit':'dv-search-box')+'" x="'+(26+i*44.5)+'" y="105" width="38" height="58" rx="7"/><text class="dv-label-text" x="'+(45+i*44.5)+'" y="140" text-anchor="middle">'+n+'</text>';}).join('');
    const rows=trace.map((t,i)=>'<text class="dv-label-text" x="85" y="'+(210+i*25)+'">第 '+(i+1)+' 次：['+t.lo+', '+t.hi+'] → mid '+t.mid+' = '+t.value+'</text>').join('');
    const body=boxes+'<text class="dv-label-text" x="28" y="76">有序数组 · 目标 '+target+'</text>'+rows+'<text class="dv-label-text" x="625" y="286">'+(found>=0?'命中索引 '+found:'未命中')+'</text>';
    return {svg:svgBase('二分查找逐步缩小区间',body),
      metrics:[['比较次数',String(trace.length)],['数组长度',String(SEARCH.length)],['结果',found>=0?'找到 '+target:'未找到']],
      insight:found>=0?'二分查找在第 '+trace.length+' 次比较找到目标，前提是数组已按同一规则排序。':'目标值不存在于数组中；算法通过每次排除半区间终止。'};
  }
  function sceneML(v){
    const complexity=clamp(v.complexity,1,10),training=clamp(v.training,50,90),train=[],valid=[];
    for(let x=1;x<=10;x++){train.push([70+(x-1)*65,250-(0.8/(x+0.4))*150]);valid.push([70+(x-1)*65,250-((x-5.2)**2*0.018+0.1)*210]);}
    const px=70+(complexity-1)*65,ty=250-(0.8/(complexity+0.4))*150,vy=250-((complexity-5.2)**2*0.018+0.1)*210;
    const body='<path class="dv-axis" d="M55 255H725 M70 275V35"/><path class="dv-curve" d="'+plotPath(train)+'"/><path class="dv-curve dv-curve--gold" d="'+plotPath(valid)+'"/><path class="dv-guide" d="M'+px+' 35V255"/><circle class="dv-point" cx="'+px+'" cy="'+ty+'" r="7"/><circle class="dv-point dv-point--gold" cx="'+px+'" cy="'+vy+'" r="7"/><g class="dv-label"><text x="78" y="28">误差（示意）</text><text x="690" y="290">模型复杂度</text><text x="90" y="80">训练误差</text><text x="90" y="103">验证误差</text><text x="510" y="45">复杂度 '+fmt(complexity,1)+'</text><text x="520" y="290">训练集 '+fmt(training,0)+'%</text></g>';
    const trainErr=0.8/(complexity+0.4),validErr=(complexity-5.2)**2*0.018+0.1;
    return {svg:svgBase('训练误差与验证误差对比',body),
      metrics:[['训练误差',fmt(trainErr,3)],['验证误差',fmt(validErr,3)],['数据划分',fmt(training,0)+' / '+fmt(100-training,0)]],
      insight:complexity<4?'复杂度偏低，模型可能欠拟合。':complexity>7?'复杂度较高，训练误差降低但验证误差回升，需警惕过拟合。':'当前处于示意的折中区间；应以独立验证和测试数据判断泛化能力。'};
  }
  function sceneStructures(v){
    const mode=Math.round(clamp(v.mode,0,1)),ops=Math.round(clamp(v.operations,1,8));
    const values=Array.from({length:ops},(_,i)=>'N'+(i+1));
    const displayed=mode?values:values.slice().reverse();
    const nodes=displayed.map((n,i)=>{const x=mode?95+i*75:330,y=mode?190:225-i*33;return '<rect class="dv-node" x="'+x+'" y="'+y+'" width="58" height="30" rx="7"/><text class="dv-label-text" x="'+(x+29)+'" y="'+(y+20)+'" text-anchor="middle">'+n+'</text>';}).join('');
    const body=nodes+'<text class="dv-label-text" x="80" y="62">'+(mode?'队列 · FIFO':'栈 · LIFO')+'</text><text class="dv-label-text" x="80" y="88">'+(mode?'队头在左，队尾在右':'栈顶在最上方')+'</text><path class="dv-flow" d="'+(mode?'M90 240H690':'M410 265V45')+'"/>';
    return {svg:svgBase('栈与队列的操作顺序',body),
      metrics:[['结构类型',mode?'队列 FIFO':'栈 LIFO'],['当前元素',String(ops)],['移除规则',mode?'最早进入先移出':'最后进入先移出']],
      insight:mode?'队列按先进先出顺序处理；新元素从队尾进入，从队头离开。':'栈按后进先出顺序处理；新元素压入栈顶，移除也从栈顶开始。'};
  }
  function sceneClimate(v){
    const albedo=clamp(v.albedo,.1,.6),forcing=clamp(v.forcing,-2,6),solar=1361;
    const absorbed=solar/4*(1-albedo),outgoing=absorbed+forcing,temp=Math.pow(Math.max(1,outgoing)/5.670374419e-8,.25);
    const widthIn=3+solar/4/340*8,widthAbs=3+absorbed/340*8,widthOut=3+outgoing/340*8;
    const body='<path class="dv-flow dv-flow--solar" d="M85 75H280" stroke-width="'+widthIn+'"/><path class="dv-flow dv-flow--heat" d="M282 145H500" stroke-width="'+widthAbs+'"/><path class="dv-flow dv-flow--work" d="M500 230H685" stroke-width="'+widthOut+'"/><rect class="dv-planet" x="285" y="98" width="215" height="120" rx="18"/><g class="dv-label"><text x="180" y="54" text-anchor="middle">平均入射 340.3 W/m²</text><text x="390" y="137" text-anchor="middle">吸收 '+fmt(absorbed,1)+'</text><text x="590" y="216" text-anchor="middle">出射 '+fmt(outgoing,1)+'</text><text x="390" y="181" text-anchor="middle">TOA 收支模型</text><text x="390" y="290" text-anchor="middle">有效辐射温度 '+fmt(temp,1)+' K</text></g>';
    return {svg:svgBase('行星顶层大气能量收支',body),
      metrics:[['吸收短波',fmt(absorbed,1)+' W/m²'],['净强迫',fmt(forcing,1)+' W/m²'],['有效辐射温度',fmt(temp,1)+' K']],
      insight:'这是单层有效辐射平衡模型，不是地表温度预报；实际气候还包含大气垂直结构、反馈与海洋热惯性。'};
  }
  function sceneRemote(v){
    const red=clamp(v.red,.02,.6),nir=clamp(v.nir,.1,.9),ndvi=(nir-red)/(nir+red);
    const hue=clamp((ndvi+1)*120,0,240);
    const cells=Array.from({length:64},(_,i)=>{const variation=((i*17)%11-5)*.012;const val=clamp(ndvi+variation,-1,1);const c=val>.35?'#58d5a2':val>0?'#b5cb72':val>-.2?'#b18e61':'#7398c4';return '<rect x="'+(235+(i%8)*38)+'" y="'+(74+Math.floor(i/8)*25)+'" width="33" height="21" rx="3" fill="'+c+'" opacity=".88"/>';}).join('');
    const body='<rect class="dv-map-frame" x="220" y="58" width="320" height="222" rx="12"/>'+cells+'<rect x="585" y="80" width="115" height="150" rx="12" fill="#102d40" stroke="#38687a"/><path d="M600 195H685" stroke="#78e4cf" stroke-width="8" stroke-linecap="round" opacity="'+clamp(Math.abs(ndvi),.1,1)+'"/><g class="dv-label"><text x="380" y="34" text-anchor="middle">像元网格 · NDVI</text><text x="640" y="112" text-anchor="middle">NDVI</text><text x="640" y="165" text-anchor="middle">'+fmt(ndvi,3)+'</text><text x="640" y="210" text-anchor="middle">'+(ndvi>.4?'植被信号强':ndvi>0?'植被信号中等':'植被信号弱')+'</text></g>';
    return {svg:svgBase('多光谱像元与植被指数',body),
      metrics:[['NDVI',fmt(ndvi,3)],['红光反射率',fmt(red,2)],['近红外反射率',fmt(nir,2)]],
      insight:'NDVI = (NIR − Red) / (NIR + Red)。该指数是光谱特征，不会单独给出植物种类或健康诊断。'};
  }
  function sceneHydrology(v){
    const p=clamp(v.precipitation,0,300),et=clamp(v.evaporation,0,200),r=clamp(v.runoff,0,150),delta=p-et-r;
    const scale=clamp(p/300,.05,1)*180;
    const body='<rect class="dv-reservoir" x="270" y="100" width="220" height="145" rx="18"/><path class="dv-flow dv-flow--solar" d="M80 160H255" stroke-width="'+(3+scale/15)+'"/><path class="dv-flow dv-flow--heat" d="M380 100V38" stroke-width="'+(2+et/35)+'"/><path class="dv-flow dv-flow--work" d="M495 160H690" stroke-width="'+(2+r/28)+'"/><g class="dv-label"><text x="160" y="122" text-anchor="middle">P '+fmt(p,0)+' mm</text><text x="380" y="156" text-anchor="middle">流域储量</text><text x="380" y="185" text-anchor="middle">ΔS = P − ET − R</text><text x="580" y="122" text-anchor="middle">R '+fmt(r,0)+' mm</text><text x="450" y="48">ET '+fmt(et,0)+'</text><text x="380" y="290" text-anchor="middle">储量变化 '+(delta>=0?'+':'')+fmt(delta,1)+' mm</text></g>';
    return {svg:svgBase('流域水量平衡与通量',body),
      metrics:[['降水 P',fmt(p,0)+' mm'],['蒸散 ET',fmt(et,0)+' mm'],['储量变化 ΔS',(delta>=0?'+':'')+fmt(delta,0)+' mm']],
      insight:delta>=0?'在设定时段内，降水大于蒸散与径流之和，流域储量增加。':'在设定时段内，蒸散与径流之和超过降水，流域储量减少。'};
  }
  function sceneMaterials(v){
    const n=clamp(v.porosity,5,60)/100,d=clamp(v.grain,10,500);
    const relative=(d/100)**2*(n**3/((1-n)**2))/(.28**3/(.72**2));
    const holes=Array.from({length:26},(_,i)=>{const x=100+(i%7)*80+(Math.floor(i/7)%2)*20,y=70+Math.floor(i/7)*63,r=7+n*23+((i*7)%9);return '<circle class="dv-pore" cx="'+x+'" cy="'+y+'" r="'+r+'"/>';}).join('');
    const body='<rect class="dv-map-frame" x="48" y="35" width="560" height="250" rx="15"/>'+holes+'<path class="dv-flow" d="M72 160H610"/><g class="dv-label"><text x="330" y="24" text-anchor="middle">孔隙网络 · 教学示意</text><text x="650" y="103" text-anchor="middle">孔隙率</text><text x="650" y="139" text-anchor="middle">'+fmt(n*100,0)+'%</text><text x="650" y="194" text-anchor="middle">相对渗透</text><text x="650" y="230" text-anchor="middle">'+fmt(relative,2)+'</text></g>';
    return {svg:svgBase('材料孔隙结构与相对渗透',body),
      metrics:[['孔隙率',fmt(n*100,0)+'%'],['颗粒尺度',fmt(d,0)+' μm'],['相对渗透指标',fmt(relative,2)]],
      insight:'采用简化 Kozeny–Carman 趋势关系作比较；相对值不是材料实测渗透率，真实结果还受孔径分布、连通性和曲折度影响。'};
  }
  function sceneSystems(v){
    const kp=clamp(v.gain,.1,5),sp=clamp(v.setpoint,10,100),tau=3/(.3+kp);
    const pts=[];for(let i=0;i<=80;i++){const t=i/80*12,y=sp*(1-Math.exp(-t/tau));pts.push([75+i*8.0,255-y/100*205]);}
    const yss=sp*(1-Math.exp(-12/tau));
    const body='<path class="dv-axis" d="M55 255H725 M75 275V38"/><path class="dv-guide" d="M75 '+(255-sp/100*205)+'H725"/><path class="dv-curve" d="'+plotPath(pts)+'"/><path class="dv-guide" d="M75 '+(255-yss/100*205)+'H725"/><g class="dv-label"><text x="82" y="28">闭环一阶响应（简化）</text><text x="680" y="289">时间</text><text x="90" y="74">设定值 '+fmt(sp,0)+'%</text><text x="510" y="52">Kp = '+fmt(kp,1)+'</text><text x="510" y="74">当前终值 '+fmt(yss,1)+'%</text></g>';
    return {svg:svgBase('控制系统阶跃响应',body),
      metrics:[['比例增益 Kp',fmt(kp,1)],['响应时间常数',fmt(tau,2)],['12 s 输出',fmt(yss,1)+'%']],
      insight:'增益提高会加快该简化一阶模型的响应；真实系统需考虑传感器、执行器、饱和、时滞与稳定性。'};
  }
  function sceneFuelCell(v){
    const j=clamp(v.current,.1,2.5),temp=clamp(v.temperature,50,90);
    const cellV=1.05-.08*Math.log(1+2*j)-.12*j-.02*j*j+.0015*(temp-70),power=j*cellV;
    const pts=[];for(let i=0;i<=60;i++){const x=.1+i*2.4/60,y=1.05-.08*Math.log(1+2*x)-.12*x-.02*x*x+.0015*(temp-70);pts.push([80+x/2.5*600,245-y/1.2*190]);}
    const px=80+j/2.5*600,py=245-cellV/1.2*190;
    const body='<path class="dv-axis" d="M55 255H725 M80 275V38"/><path class="dv-curve" d="'+plotPath(pts)+'"/><path class="dv-guide" d="M'+px+' '+py+'V255H80"/><circle class="dv-point dv-pulse" cx="'+px+'" cy="'+py+'" r="8"/><g class="dv-label"><text x="85" y="26">单电池极化曲线 · 教学模型</text><text x="600" y="290">电流密度 A/cm²</text><text x="85" y="58">电压 V</text><text x="'+(px-5)+'" y="'+(py-17)+'">('+fmt(j,2)+', '+fmt(cellV,3)+')</text></g>';
    return {svg:svgBase('PEM 燃料电池极化曲线',body),
      metrics:[['单电池电压',fmt(cellV,3)+' V'],['功率密度',fmt(power,3)+' W/cm²'],['温度',fmt(temp,0)+' °C']],
      insight:'极化曲线为用于理解活化、欧姆和传质损失趋势的简化模型；并非某个真实电堆的测试数据。'};
  }
  function sceneSolar(v){
    const a=clamp(v.axis,.3,8),mass=clamp(v.mass,.2,2.5),period=Math.sqrt(a*a*a/mass),r=clamp(a/8,0.08,1);
    const rx=75+r*245,ry=45+r*110;
    const body='<ellipse class="dv-orbit" cx="380" cy="162" rx="'+rx+'" ry="'+ry+'"/><circle class="dv-star" cx="380" cy="162" r="27"/><circle class="dv-planet dv-orbit-dot" cx="'+(380+rx*.8)+'" cy="'+(162-ry*.6)+'" r="10"/><path class="dv-guide" d="M380 162H'+(380+rx)+'"/><g class="dv-label"><text x="380" y="28" text-anchor="middle">开普勒第三定律</text><text x="380" y="214" text-anchor="middle">P² = a³ / M★</text><text x="610" y="264">a = '+fmt(a,1)+' AU</text><text x="610" y="286">P = '+fmt(period,2)+' 年</text></g>';
    return {svg:svgBase('行星椭圆轨道示意',body),
      metrics:[['轨道半长轴',fmt(a,2)+' AU'],['恒星质量',fmt(mass,2)+' M☉'],['公转周期',fmt(period,2)+' 年']],
      insight:'采用太阳质量、AU 和地球年单位时，P²=a³/M★；该关系适用于两体近似且轨道质量远小于恒星的情况。'};
  }
  function sceneStars(v){
    const t=clamp(v.temperature,3000,12000),r=clamp(v.radius,.3,3),lum=r*r*(t/5772)**4,peak=2.897771955e6/t;
    const color=t<4000?'#ff9d67':t<6000?'#ffe5ad':t<8000?'#e9f1ff':'#9dbdff',radius=35+r*12;
    const body='<circle cx="380" cy="157" r="'+(radius+32)+'" fill="url(#dv-glow)" opacity=".55"/><circle cx="380" cy="157" r="'+radius+'" fill="'+color+'" class="dv-pulse"/><g class="dv-label"><text x="380" y="32" text-anchor="middle">恒星黑体近似</text><text x="380" y="250" text-anchor="middle">T = '+fmt(t,0)+' K · R = '+fmt(r,2)+' R☉</text><text x="380" y="280" text-anchor="middle">峰值波长 '+fmt(peak,0)+' nm</text></g>';
    return {svg:svgBase('恒星颜色、温度和光度',body),
      metrics:[['相对光度',fmt(lum,2)+' L☉'],['峰值波长',fmt(peak,0)+' nm'],['表面温度',fmt(t,0)+' K']],
      insight:'采用 L/L☉=(R/R☉)²(T/5772 K)⁴ 与维恩位移定律；这是黑体近似，不包含恒星大气谱线。'};
  }
  function sceneExoplanets(v){
    const rp=clamp(v.planet,.5,15),rs=clamp(v.star,.4,2),ratio=rp*.009157/rs,depth=ratio*ratio*1e6;
    const pts=[];for(let i=0;i<=100;i++){const x=i/100*100,baseY=92,dip=clamp(depth/1e6*500,.06,.72),y=Math.abs(x-50)<8?baseY+dip*130:baseY;pts.push([75+i*6.1,y]);}
    const path=pts.map((p,i)=>(i?'L':'M')+p[0]+' '+p[1]).join(' ');
    const body='<circle class="dv-star" cx="380" cy="145" r="57"/><circle class="dv-planet" cx="380" cy="145" r="'+(Math.max(7,ratio*57))+'"/><path class="dv-axis" d="M55 270H725 M75 278V30"/><path class="dv-curve dv-curve--gold" d="'+path+'"/><g class="dv-label"><text x="85" y="26">归一化恒星亮度</text><text x="610" y="291">观测时间</text><text x="380" y="240" text-anchor="middle">凌日遮挡面积 ∝ (Rp/R★)²</text></g>';
    return {svg:svgBase('系外行星凌日与光变曲线',body),
      metrics:[['凌日深度',fmt(depth,1)+' ppm'],['行星半径',fmt(rp,1)+' R⊕'],['恒星半径',fmt(rs,2)+' R☉']],
      insight:'凌日深度用面积比近似估算；真实凌日拟合还需考虑恒星 limb darkening、轨道倾角、噪声与伴星假阳性。'};
  }

  function compute(topic,v){
    const kind=DEFINITIONS[topic].kind;
    if(kind==='curve')return sceneCurve(topic,v,kind);
    if(kind==='calculus')return sceneCurve(topic,v,kind);
    if(kind==='mechanics')return sceneMechanics(v);
    if(kind==='energy')return sceneEnergy(v);
    if(kind==='circuits')return sceneCircuits(v);
    if(kind==='kinetics'||kind==='arrhenius')return sceneKinetics(v,kind);
    if(kind==='electrochem')return sceneElectrochem(v);
    if(kind==='cell')return sceneCell(v);
    if(kind==='ecosystem')return sceneEcosystem(v);
    if(kind==='evolution')return sceneEvolution(v);
    if(kind==='algorithms')return sceneAlgorithms(v);
    if(kind==='ml')return sceneML(v);
    if(kind==='structures')return sceneStructures(v);
    if(kind==='climate')return sceneClimate(v);
    if(kind==='remote')return sceneRemote(v);
    if(kind==='hydrology')return sceneHydrology(v);
    if(kind==='materials')return sceneMaterials(v);
    if(kind==='systems')return sceneSystems(v);
    if(kind==='fuelcell')return sceneFuelCell(v);
    if(kind==='solar')return sceneSolar(v);
    if(kind==='stars')return sceneStars(v);
    if(kind==='exoplanets')return sceneExoplanets(v);
    if(kind==='statistics')return sceneStatistics(v);
    return null;
  }
  function render(topic,options){
    const def=DEFINITIONS[topic];if(!def)return '';
    const compact=!!(options&&options.compact);
    const controls=compact?def.controls.slice(0,1):def.controls;
    const values={};def.controls.forEach(c=>values[c[0]]=c[5]);
    const result=compute(topic,values);
    const controlsHtml=controls.map(controlMarkup).join('');
    const metricsHtml=result.metrics.map(m=>'<article class="dv-metric"><span>'+esc(m[0])+'</span><strong>'+esc(m[1])+'</strong></article>').join('');
    if(compact){
      return '<section class="skp-dynamic-lab skp-dynamic-lab--compact" data-dynamic-lab data-dynamic-topic="'+topic+'" data-playing="true">'+
        '<div class="dv-mini-top"><span>LIVE MODEL / 实时模型</span><button type="button" data-dv-play aria-pressed="true"><span class="dv-live-dot"></span>运行中</button></div>'+
        '<div class="dv-scene" data-dv-scene>'+result.svg+'</div>'+
        '<div class="dv-mini-controls">'+controlsHtml+'<div class="dv-mini-status" data-dv-insight>'+esc(result.insight)+'</div></div>'+
        '<div class="dv-readouts" data-dv-readouts>'+metricsHtml+'</div></section>';
    }
    return '<section class="skp-dynamic-lab" data-dynamic-lab data-dynamic-topic="'+topic+'" data-playing="true">'+
      '<header class="dv-header"><div><span class="dv-eyebrow">'+esc(def.family)+'</span><h5>'+esc(def.title)+'</h5></div>'+
      '<button type="button" class="dv-play" data-dv-play aria-pressed="true"><span class="dv-live-dot"></span>动态演示中</button></header>'+
      '<div class="dv-subtitle">'+esc(def.subtitle)+'</div>'+
      '<div class="dv-workspace"><div class="dv-scene" data-dv-scene>'+result.svg+'</div>'+
      '<aside class="dv-control-panel"><div class="dv-panel-head"><span>CONTROL DECK / 参数控制</span><b>LIVE INPUT</b></div>'+controlsHtml+
      '<p class="dv-control-hint">拖动参数，图形、曲线与读数会即时响应。</p></aside></div>'+
      '<div class="dv-readouts" data-dv-readouts>'+metricsHtml+'</div>'+
      '<p class="dv-insight" data-dv-insight>'+esc(result.insight)+'</p>'+
      '<div class="dv-foot"><span>LOCAL MODEL / 本地计算</span><span>教学模型 · 非实测数据</span></div></section>';
  }
  function update(lab){
    const topic=lab.dataset.dynamicTopic,def=DEFINITIONS[topic];if(!def)return;
    const values=readValues(lab,def),result=compute(topic,values);if(!result)return;
    const scene=lab.querySelector('[data-dv-scene]');
    const readouts=lab.querySelector('[data-dv-readouts]');
    const insight=lab.querySelector('[data-dv-insight]');
    if(scene)scene.innerHTML=result.svg;
    if(readouts)readouts.innerHTML=result.metrics.map(m=>'<article class="dv-metric"><span>'+esc(m[0])+'</span><strong>'+esc(m[1])+'</strong></article>').join('');
    if(insight)insight.textContent=result.insight;
    def.controls.forEach(c=>{
      const output=lab.querySelector('[data-dv-value="'+c[0]+'"]');
      const field=lab.querySelector('[data-dv-field="'+c[0]+'"]');
      if(output&&field)output.textContent=(c[0]==='mode'?(Number(field.value)===0?'栈':'队列'):fmt(Number(field.value),c[4]<1?2:0)+' '+c[6]);
    });
  }
  function mount(container){
    if(!container||!container.querySelectorAll)return 0;
    const labs=container.matches&&container.matches('[data-dynamic-lab]')?[container]:Array.from(container.querySelectorAll('[data-dynamic-lab]'));
    let count=0;
    labs.forEach(lab=>{
      if(lab.dataset.dynamicMounted==='true')return;
      lab.dataset.dynamicMounted='true';count++;
      lab.addEventListener('input',event=>{if(event.target.matches('[data-dv-field]'))update(lab);});
      lab.addEventListener('change',event=>{if(event.target.matches('[data-dv-field]'))update(lab);});
      lab.addEventListener('click',event=>{
        const button=event.target.closest('[data-dv-play]');
        if(!button||!lab.contains(button))return;
        const playing=lab.dataset.playing!=='true';
        lab.dataset.playing=String(playing);
        button.setAttribute('aria-pressed',String(playing));
        button.innerHTML='<span class="dv-live-dot"></span>'+(playing?'动态演示中':'动态已暂停');
      });
      update(lab);
    });
    return count;
  }
  root.PennyScienceDynamicVisuals=Object.freeze({
    version:'1.0.0',topicIds:TOPICS,has:topic=>Object.prototype.hasOwnProperty.call(DEFINITIONS,topic),
    render,compute,mount
  });
})(typeof window!=='undefined'?window:globalThis);
