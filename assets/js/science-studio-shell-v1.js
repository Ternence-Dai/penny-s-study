/* Penny Science Studio — independent visual shell for the cross-disciplinary learning workspace.
 * Keeps the existing astronomy competition routes separate and preserves science lesson actions.
 */
(function () {
  'use strict';
  const ART = {
    math: '<svg viewBox="0 0 520 250" role="img" aria-label="函数曲线与坐标系"><defs><linearGradient id="mathg" x2="1" y2="1"><stop stop-color="#8b7cff"/><stop offset="1" stop-color="#4ed7c8"/></linearGradient></defs><path d="M35 210H490M70 230V20" stroke="#9bb4d2" stroke-width="2" opacity=".65"/><path d="M70 178 C130 175 145 35 245 60 S350 225 470 40" fill="none" stroke="url(#mathg)" stroke-width="6" stroke-linecap="round"/><path d="M70 125L470 125M270 20V230" stroke="#7894b5" stroke-dasharray="5 8" opacity=".5"/><circle cx="245" cy="60" r="8" fill="#fff"/><circle cx="350" cy="158" r="8" fill="#74e0d3"/></svg>',
    physics: '<svg viewBox="0 0 520 250" role="img" aria-label="运动轨迹和受力示意"><path d="M28 210H492" stroke="#a5bdd8" stroke-width="2"/><path d="M50 195 Q180 -10 450 190" fill="none" stroke="#70d8e5" stroke-width="5" stroke-dasharray="10 8"/><circle cx="250" cy="76" r="19" fill="#d8f7ff"/><path d="M250 76V18M250 76L310 110M250 76L205 126" stroke="#f6c66b" stroke-width="4" stroke-linecap="round"/><path d="M242 28L250 15L258 28M300 104L316 113L300 119" fill="none" stroke="#f6c66b" stroke-width="3"/></svg>',
    chemistry: '<svg viewBox="0 0 520 250" role="img" aria-label="分子结构示意"><g stroke="#f4c66e" stroke-width="5" opacity=".9"><path d="M130 120L220 65L315 120L400 65M220 65L220 175L315 205L315 120"/></g><g fill="#f5fbff" stroke="#edb85d" stroke-width="4"><circle cx="130" cy="120" r="20"/><circle cx="220" cy="65" r="20"/><circle cx="315" cy="120" r="20"/><circle cx="400" cy="65" r="20"/><circle cx="220" cy="175" r="20"/><circle cx="315" cy="205" r="20"/></g></svg>',
    biology: '<svg viewBox="0 0 520 250" role="img" aria-label="DNA 双螺旋示意"><path d="M160 18C390 65 130 185 360 232M360 18C130 65 390 185 160 232" fill="none" stroke="#7ce0b3" stroke-width="7" stroke-linecap="round"/><g stroke="#b8d5ff" stroke-width="4"><path d="M210 37L310 37M185 75L335 75M180 115L340 115M185 155L335 155M210 195L310 195"/></g><g fill="#f6fbff"><circle cx="160" cy="18" r="8"/><circle cx="360" cy="232" r="8"/><circle cx="360" cy="18" r="8"/><circle cx="160" cy="232" r="8"/></g></svg>',
    computing: '<svg viewBox="0 0 520 250" role="img" aria-label="算法节点与数据流"><g fill="#192d4a" stroke="#9c9bff" stroke-width="3"><rect x="40" y="92" width="105" height="62" rx="12"/><rect x="205" y="25" width="110" height="62" rx="12"/><rect x="205" y="160" width="110" height="62" rx="12"/><rect x="375" y="92" width="105" height="62" rx="12"/></g><g stroke="#78ded4" stroke-width="4" fill="none"><path d="M145 122H175V56H205M175 122V191H205M315 56H345V122H375M315 191H345V122"/></g><g fill="#eaf5ff" font-size="16" text-anchor="middle"><text x="92" y="129">INPUT</text><text x="260" y="62">MODEL</text><text x="260" y="197">TEST</text><text x="427" y="129">OUTPUT</text></g></svg>',
    earth: '<svg viewBox="0 0 520 250" role="img" aria-label="地球与气候系统示意"><circle cx="260" cy="125" r="95" fill="#1d7690" stroke="#8ce2d1" stroke-width="4"/><path d="M195 65L235 47L260 66L250 95L214 108L180 95ZM280 110L325 92L360 125L340 165L305 184L280 155ZM220 145L250 160L244 198L210 182Z" fill="#91c88f"/><path d="M75 48Q260 -20 445 48M75 202Q260 270 445 202" fill="none" stroke="#f5c66b" stroke-width="3" stroke-dasharray="7 8"/></svg>',
    engineering: '<svg viewBox="0 0 520 250" role="img" aria-label="工程结构与材料晶格"><g stroke="#f4b17a" stroke-width="3" fill="none"><path d="M80 195L180 55L280 195L380 55L460 195M80 195H460M180 55H380M180 55L280 195L380 55"/></g><g fill="#f7d2a7"><circle cx="80" cy="195" r="10"/><circle cx="180" cy="55" r="10"/><circle cx="280" cy="195" r="10"/><circle cx="380" cy="55" r="10"/><circle cx="460" cy="195" r="10"/></g></svg>',
    astronomy: '<svg viewBox="0 0 520 250" role="img" aria-label="行星轨道示意"><circle cx="260" cy="125" r="25" fill="#f5cb76"/><ellipse cx="260" cy="125" rx="175" ry="65" fill="none" stroke="#8ea9ff" stroke-width="3" transform="rotate(-22 260 125)"/><ellipse cx="260" cy="125" rx="125" ry="100" fill="none" stroke="#70d9d0" stroke-width="2" transform="rotate(35 260 125)"/><circle cx="98" cy="73" r="10" fill="#c2d8ff"/><circle cx="364" cy="185" r="12" fill="#8bded4"/><circle cx="327" cy="41" r="7" fill="#f3b5d1"/></svg>'
  };
  const descriptions = {
    math:'从函数、概率到统计推断：用模型解释变化与不确定性。',
    physics:'从运动、能量到电磁与波：建立模型，再用实验检验。',
    chemistry:'从原子结构到反应计量：看见微观结构如何决定宏观性质。',
    biology:'从细胞、遗传到生态：理解生命系统的结构、信息与演化。',
    computer:'从算法、数据结构到人工智能：把问题转化为可执行模型。',
    earth:'从地质、海洋到气候：用地球观测数据理解复杂系统。',
    engineering:'从材料、机械到能源系统：把科学原理转化为工程方案。',
    space:'从太阳系到系外行星：保留原有天文竞赛课程与观测探索。'
  };
  function addStyles() {
    if (document.getElementById('science-studio-runtime-style')) return;
    const link=document.createElement('link');
    link.id='science-studio-runtime-style';
    link.rel='stylesheet';
    link.href='./assets/css/science-studio-shell-v1.css?v=20261216-studio-rebuild-v1';
    document.head.appendChild(link);
  }
  function decorate() {
    const root=document.querySelector('#view .science-knowledge-platform');
    if(!root || root.dataset.studioShell==='v1') return;
    root.dataset.studioShell='v1';
    addStyles();
    const hero=root.querySelector('.skp-hero');
    if(hero){
      hero.classList.add('studio-hero');
      const copy=hero.querySelector('.skp-hero-copy');
      const orbit=hero.querySelector('.skp-orbit');
      if(orbit){
        orbit.innerHTML='<div class="studio-visual-orbit"><span class="orbit-label">SCIENCE</span><i class="orbit-planet p1"></i><i class="orbit-planet p2"></i><i class="orbit-planet p3"></i><b>探索<br>世界</b></div><div class="studio-visual-caption">OBSERVE · MODEL · EXPERIMENT</div>';
        orbit.setAttribute('aria-label','科学探索主题视觉');
      }
      if(copy){
        const kicker=copy.querySelector('.skp-eyebrow');
        if(kicker) kicker.textContent='PENNY SCIENCE STUDIO  /  LEARN BY EXPLORING';
        const p=copy.querySelector('p');
        if(p) p.textContent='一座面向真实学习的数字科学博物馆：从图解课程进入知识，从交互实验验证原理，用开放数据连接现实世界。';
      }
    }
    const subjects=root.querySelector('#skp-subjects');
    if(subjects){
      const heading=subjects.querySelector('.skp-section-heading');
      if(heading){
        const eyebrow=heading.querySelector('.skp-eyebrow'); if(eyebrow)eyebrow.textContent='EXPLORE / EIGHT SCIENCE WORLDS';
        const h=heading.querySelector('h3'); if(h)h.textContent='选择一座科学探索馆';
        const p=heading.querySelector('p'); if(p)p.textContent='每个领域都从核心问题出发，进入系统课程、图解知识、实验与真实数据。';
      }
      subjects.querySelectorAll('.skp-subject').forEach(card=>{
        const id=(card.className.match(/skp-(violet|cyan|amber|green|blue|teal|orange|purple)/)||[])[1];
        const name=card.querySelector('h4')?.textContent||'科学主题';
        const subjectId=card.querySelector('[data-skp-subject]')?.dataset.skpSubject||'';
        const svg=ART[subjectId]||ART.astronomy;
        const visual=document.createElement('div');
        visual.className='studio-subject-art studio-art-'+subjectId;
        visual.innerHTML=svg;
        visual.setAttribute('aria-hidden','true');
        card.prepend(visual);
        card.classList.add('studio-subject-card');
        const summary=card.querySelector('p');
        if(summary)summary.textContent=descriptions[subjectId]||summary.textContent;
        const top=card.querySelector('.skp-subject-top');
        if(top){const badge=top.querySelector('span:last-child');if(badge)badge.textContent='SCIENCE DOMAIN';}
        const count=card.querySelector('.skp-subject-bottom span');
        if(count)count.textContent='进入课程与实验';
        const button=card.querySelector('[data-skp-subject]');
        if(button)button.textContent='探索本学科 →';
      });
    }
    const sections=Array.from(root.querySelectorAll(':scope > .skp-section'));
    const daily=root.querySelector('#skp-daily-plan');
    if(daily){daily.classList.add('studio-daily-plan');const title=daily.querySelector('h3');if(title)title.textContent='继续你的学习旅程';}
    const path=root.querySelector('.skp-learning-path');
    if(path){const h=path.querySelector('h3');if(h)h.textContent='从好奇到掌握：六步科学学习法';}
    const research=root.querySelector('#skp-research');
    if(research){research.classList.add('studio-research');}
    const data=root.querySelector('#skp-open-data-lab');
    if(data){data.classList.add('studio-data-lab');}
    const labs=root.querySelector('#skp-experiment-lab');
    if(labs){labs.classList.add('studio-experiment-lab');}
    const nav=document.createElement('nav');
    nav.className='studio-local-nav';
    nav.setAttribute('aria-label','科学工作室页面导航');
    nav.innerHTML='<a href="#skp-daily-plan">我的学习</a><a href="#skp-subjects">探索学科</a><a href="#skp-visual-atlas">图解课程</a><a href="#skp-knowledge-graph">知识关联</a><a href="#skp-research">科研发现</a><a href="#skp-open-data-lab">数据实验</a><a href="#skp-experiment-lab">实验档案</a>';
    hero?.after(nav);
    const footer=root.querySelector('.skp-footer');
    if(footer)footer.textContent='PENNY SCIENCE STUDIO · 图解课程 · 科学实验 · 开放研究 · 本地学习档案';
    root.classList.add('science-studio-v1');
  }
  function observe() {
    const target=document.getElementById('view');
    if(!target)return;
    const observer=new MutationObserver(()=>{if(target.querySelector('.science-knowledge-platform'))decorate();});
    observer.observe(target,{childList:true,subtree:true});
    if(target.querySelector('.science-knowledge-platform'))decorate();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',observe,{once:true});else observe();
  window.PennyScienceStudio={version:'1.0.0',decorate};
})();