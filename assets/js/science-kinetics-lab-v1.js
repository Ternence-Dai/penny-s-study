/* Penny Science · Reaction kinetics investigation
 * Deterministic teaching model: integrated rate laws for orders 0, 1 and 2.
 * Clearly labeled as simulated, never represented as measured chemistry data.
 */
(function () {
  'use strict';
  const R = 8.314462618;
  function render() {
    return '<section class="penny-kinetics" data-penny-kinetics aria-labelledby="kinetics-title">' +
      '<header><span class="pk-eyebrow">CHEMISTRY LAB / KINETICS-02</span><h4 id="kinetics-title">反应动力学 · 浓度如何随时间变化？</h4><p>切换反应级数并调整初始浓度、速率常数，观察浓度曲线、半衰期与反应进程。所有曲线均为理想模型模拟，不是实验测量。</p></header>' +
      '<div class="pk-toolbar"><label>速率模型<select data-pk-order><option value="0">零级 · [A] = [A]₀ − kt</option><option value="1" selected>一级 · [A] = [A]₀e⁻ᵏᵗ</option><option value="2">二级 · 1/[A] = 1/[A]₀ + kt</option></select></label><span class="pk-model-tag">IDEALIZED MODEL / LOCAL COMPUTATION</span></div>' +
      '<div class="pk-grid"><div class="pk-chart"><div class="pk-chart-head"><b>浓度—时间响应</b><span data-pk-equation>一级反应 · 指数衰减</span></div><svg viewBox="0 0 520 280" role="img" aria-label="反应物浓度随时间变化的模拟曲线"><g data-pk-grid></g><path class="pk-axis" d="M48 18V232H500"/><path class="pk-area" data-pk-area d=""/><path class="pk-curve" data-pk-curve d=""/><line class="pk-half-line" data-pk-half-line x1="48" x2="500" y1="116" y2="116"/><text x="14" y="22">[A]</text><text x="493" y="255">t</text><text x="46" y="254">0</text><text x="480" y="254">t max</text></svg><div class="pk-legend"><span><i></i>反应物浓度 [A]</span><span><i></i>初始浓度 50% 参考线</span></div></div>' +
      '<aside class="pk-controls"><label>初始浓度 [A]₀ <output data-pk-a0-label>1.00 mol/L</output><input data-pk-a0 type="range" min="0.2" max="2" step="0.05" value="1"></label><label>速率常数 k <output data-pk-k-label>0.20</output><input data-pk-k type="range" min="0.02" max="1" step="0.01" value="0.2"></label><label>观察时间 <output data-pk-time-label>10.0</output><input data-pk-time type="range" min="2" max="30" step="1" value="10"></label><div class="pk-readouts"><article><span>末端浓度</span><b data-pk-final>0.135 mol/L</b></article><article><span>模型半衰期</span><b data-pk-half>3.47</b></article><article><span>消耗比例</span><b data-pk-used>86.5%</b></article></div></aside></div>' +
      '<div class="pk-table-wrap"><b>关键时刻采样</b><table><thead><tr><th>时间</th><th>0</th><th>t/4</th><th>t/2</th><th>3t/4</th><th>t</th></tr></thead><tbody><tr><th>[A] mol/L</th><td data-pk-sample="0">1.000</td><td data-pk-sample="1">0.607</td><td data-pk-sample="2">0.368</td><td data-pk-sample="3">0.223</td><td data-pk-sample="4">0.135</td></tr></tbody></table></div>' +
      '<p class="pk-insight" data-pk-insight role="status" aria-live="polite">一级反应的半衰期与初始浓度无关；改变 k 会改变衰减快慢。</p><small class="pk-boundary">模型边界：单一反应物、恒定体积与温度、单步理想速率式；真实反应级数必须由实验数据拟合确定。单位约定：浓度 mol/L，时间按所选速率常数的倒数单位。</small></section>';
  }
  function concentration(order,a0,k,t) {
    if (![a0,k,t].every(Number.isFinite) || a0<=0 || k<0 || t<0) return NaN;
    if (order===0) return Math.max(0,a0-k*t);
    if (order===1) return a0*Math.exp(-k*t);
    return a0/(1+k*a0*t);
  }
  function halfLife(order,a0,k) {
    if (k<=0) return Infinity;
    if (order===0) return a0/(2*k);
    if (order===1) return Math.log(2)/k;
    return 1/(k*a0);
  }
  function mount(root) {
    const labs=root.matches?.('[data-penny-kinetics]')?[root]:Array.from(root.querySelectorAll('[data-penny-kinetics]'));
    labs.forEach(lab=>{
      if(lab.dataset.pkMounted==='true') return;
      const order=lab.querySelector('[data-pk-order]'),a=lab.querySelector('[data-pk-a0]'),k=lab.querySelector('[data-pk-k]'),time=lab.querySelector('[data-pk-time]');
      if(!order||!a||!k||!time) return;
      lab.dataset.pkMounted='true';
      const fmt=n=>Number.isFinite(n)?n.toFixed(3):'∞';
      const update=()=>{
        const n=Number(order.value),a0=Number(a.value),rate=Number(k.value),duration=Number(time.value);
        const pts=[];
        for(let i=0;i<=100;i++){const t=duration*i/100,c=concentration(n,a0,rate,t);pts.push((i?'L':'M')+(48+i*4.52).toFixed(1)+' '+(232-(c/a0)*200).toFixed(1));}
        const path=pts.join(' ');lab.querySelector('[data-pk-curve]').setAttribute('d',path);
        lab.querySelector('[data-pk-area]').setAttribute('d',path+' L500 232 L48 232 Z');
        const halfLine=lab.querySelector('[data-pk-half-line]');
        halfLine.setAttribute('y1',132);
        halfLine.setAttribute('y2',132);
        const end=concentration(n,a0,rate,duration),half=halfLife(n,a0,rate),used=(1-end/a0)*100;
        lab.querySelector('[data-pk-a0-label]').textContent=a0.toFixed(2)+' mol/L';
        lab.querySelector('[data-pk-k-label]').textContent=rate.toFixed(2);
        lab.querySelector('[data-pk-time-label]').textContent=duration.toFixed(1);
        lab.querySelector('[data-pk-final]').textContent=fmt(end)+' mol/L';
        lab.querySelector('[data-pk-half]').textContent=fmt(half);
        lab.querySelector('[data-pk-used]').textContent=fmt(used)+'%';
        [0,1,2,3,4].forEach(i=>lab.querySelector('[data-pk-sample="'+i+'"]').textContent=fmt(concentration(n,a0,rate,duration*i/4)));
        const names=['零级反应 · 线性下降','一级反应 · 指数衰减','二级反应 · 双曲线衰减'];
        lab.querySelector('[data-pk-equation]').textContent=names[n];
        lab.querySelector('[data-pk-insight]').textContent=n===0?'零级反应：浓度按固定绝对速率下降；半衰期随初始浓度增加而增加。':n===1?'一级反应：半衰期 ln(2)/k 与初始浓度无关。':'二级反应：半衰期 1/(k[A]₀)；初始浓度越高，模型半衰期越短。';
      };
      [order,a,k,time].forEach(el=>el.addEventListener('input',update));
      update();
    });
  }
  window.PennyKineticsLab=Object.freeze({version:'1.0.0',render,mount,concentration,halfLife});
})();