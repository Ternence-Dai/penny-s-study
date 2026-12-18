/* Penny Science Interactive Knowledge Network v1.
 * Deterministic SVG network for 24 topics / typed learning relationships.
 * Uses the existing graph and lesson-progress domain APIs; no CDN or service.
 */
(function(root){
  'use strict';
  const FILTERS=Object.freeze([
    {id:'all',label:'全部关系'},
    {id:'prerequisite',label:'学习先修'},
    {id:'connection',label:'跨学科'},
    {id:'application',label:'工程应用'}
  ]);
  const PALETTE=['#8e9fec','#61cbd4','#e0b46d','#78c99e','#6caedb','#62c8bd','#e7a778','#b29be9'];
  const SUBJECT_ORDER=['math','physics','chemistry','biology','computer','earth','engineering','space'];
  const EDGE_LABEL={prerequisite:'先修',connection:'跨学科',application:'工程应用'};
  const EDGE_COLOR={prerequisite:'#70e0ce',connection:'#9eaff4',application:'#f0bd75'};
  const EDGE_DASH={prerequisite:'',connection:'7 5',application:'2 5'};

  function escapeHtml(value){
    return String(value==null?'':value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }
  function mobileMode(width){return Number(width)<=760;}
  function createLayout(nodes,mobile){
    const topics=Array.isArray(nodes)?nodes:[];
    const subjectIds=SUBJECT_ORDER.filter(id=>topics.some(node=>node.subjectId===id))
      .concat([...new Set(topics.map(node=>node.subjectId))].filter(id=>!SUBJECT_ORDER.includes(id)));
    const groupsPerRow=mobile?2:4;
    const width=mobile?360:1110;
    const groupWidth=mobile?168:255;
    const groupHeight=mobile?225:270;
    const stepX=mobile?176:275;
    const stepY=mobile?245:300;
    const nodeX=mobile?8:12;
    const nodeWidth=mobile?152:231;
    const nodeHeight=mobile?37:39;
    const nodeGap=mobile?48:55;
    const groupMap=new Map();
    const positions=new Map();
    const groups=subjectIds.map((subjectId,index)=>{
      const items=topics.filter(node=>node.subjectId===subjectId);
      const col=index%groupsPerRow,row=Math.floor(index/groupsPerRow);
      const x=(mobile?8:18)+col*stepX;
      const y=(mobile?12:18)+row*stepY;
      const group={subjectId,name:items[0]?.subjectName||subjectId,x,y,width:groupWidth,height:groupHeight,color:PALETTE[index%PALETTE.length],count:items.length,items};
      groupMap.set(subjectId,group);
      items.forEach((node,itemIndex)=>{
        const nodeY=y+(mobile?58:68)+itemIndex*nodeGap;
        positions.set(node.id,{
          id:node.id,x:x+nodeX,y:nodeY,width:nodeWidth,height:nodeHeight,
          cx:x+nodeX+nodeWidth/2,cy:nodeY+nodeHeight/2,
          color:group.color,group:subjectId,index:itemIndex
        });
      });
      return group;
    });
    const rows=Math.ceil(groups.length/groupsPerRow);
    const height=(mobile?12:18)+rows*groupHeight+(rows-1)*(mobile?20:30)+(mobile?12:18);
    return {width,height,mobile,groups,positions,subjectIds};
  }

  function makeEdgePath(a,b,mobile){
    const dx=b.cx-a.cx,dy=b.cy-a.cy;
    const spread=mobile?0.16:0.12;
    const c1x=a.cx+dx*spread,c2x=b.cx-dx*spread;
    const curve=dx===0?Math.min(44,Math.abs(dy)*.16):0;
    const direction=dy>=0?1:-1;
    const c1y=a.cy+dy*.38+curve*direction;
    const c2y=b.cy-dy*.38+curve*direction;
    return 'M'+a.cx.toFixed(1)+' '+a.cy.toFixed(1)+' C'+c1x.toFixed(1)+' '+c1y.toFixed(1)+' '+c2x.toFixed(1)+' '+c2y.toFixed(1)+' '+b.cx.toFixed(1)+' '+b.cy.toFixed(1);
  }

  function svgMarkup(nodes,edges,state,mobile){
    const layout=createLayout(nodes,mobile);
    const byId=new Map(nodes.map(node=>[node.id,node]));
    const query=state.query.trim().toLocaleLowerCase();
    const matches=node=>{
      if(!query)return true;
      return [node.name,node.subjectName,node.id,node.question].some(value=>String(value||'').toLocaleLowerCase().includes(query));
    };
    const visibleNodes=new Set(nodes.filter(matches).map(node=>node.id));
    const connected=new Set();
    edges.forEach(edge=>{
      if(state.selected===edge.from)connected.add(edge.to);
      if(state.selected===edge.to)connected.add(edge.from);
    });
    const pathIds=state.pathIds;
    const groupMarkup=layout.groups.map(group=>
      '<g class="skn-group" data-skn-group="'+escapeHtml(group.subjectId)+'">'+
      '<rect x="'+group.x+'" y="'+group.y+'" width="'+group.width+'" height="'+group.height+'" rx="'+(mobile?13:16)+'" fill="#0c2235" fill-opacity=".76" stroke="'+group.color+'" stroke-opacity=".35"/>'+
      '<rect x="'+(group.x+12)+'" y="'+(group.y+13)+'" width="3" height="23" rx="2" fill="'+group.color+'"/>'+
      '<text class="skn-group-title" x="'+(group.x+23)+'" y="'+(group.y+29)+'">'+escapeHtml(group.name)+'</text>'+
      '<text class="skn-group-count" x="'+(group.x+group.width-12)+'" y="'+(group.y+29)+'" text-anchor="end">'+String(group.count).padStart(2,'0')+' NODES</text>'+
      '</g>'
    ).join('');
    const edgesMarkup=edges.map((edge,index)=>{
      const a=layout.positions.get(edge.from),b=layout.positions.get(edge.to);
      if(!a||!b)return '';
      const filtered=state.filter!=='all'&&state.filter!==edge.type;
      const searched=!visibleNodes.has(edge.from)||!visibleNodes.has(edge.to);
      const pathEdge=pathIds.has(edge.from)&&pathIds.has(edge.to)&&edge.type==='prerequisite';
      const related=state.selected===edge.from||state.selected===edge.to;
      const strong=pathEdge||related;
      const classes=['skn-edge-line',pathEdge?'is-path':'',related?'is-related':'',filtered||searched?'is-muted':''].filter(Boolean).join(' ');
      const opacity=filtered||searched?'.035':strong?'1':'.38';
      return '<path class="'+classes+'" data-skn-edge="'+index+'" data-skn-edge-type="'+edge.type+'" d="'+makeEdgePath(a,b,mobile)+'" stroke="'+EDGE_COLOR[edge.type]+'" stroke-dasharray="'+EDGE_DASH[edge.type]+'" opacity="'+opacity+'" marker-end="url(#skn-arrow-'+edge.type+')"><title>'+escapeHtml(byId.get(edge.from)?.name)+' → '+escapeHtml(byId.get(edge.to)?.name)+'：'+escapeHtml(edge.label)+'</title></path>';
    }).join('');
    const nodeMarkup=nodes.map(node=>{
      const point=layout.positions.get(node.id);
      if(!point)return '';
      const selected=state.selected===node.id;
      const inPath=pathIds.has(node.id);
      const related=connected.has(node.id);
      const isVisible=visibleNodes.has(node.id);
      const progress=root.PennyScienceLessonProgress?.get(node.id,3);
      const completed=progress?.completedSections?.length||0;
      const hasMatchingEdge=state.filter==='all'||edges.some(e=>e.type===state.filter&&(e.from===node.id||e.to===node.id));
      const muted=!isVisible||!hasMatchingEdge;
      const badge=progress?.complete?'✓':completed?completed+'/3':'';
      const labelSize=mobile?10.5:12;
      const textX=point.x+(mobile?29:34);
      const nodeClasses=['skn-node',selected?'is-selected':'',inPath?'is-path':'',related?'is-related':'',muted?'is-muted':''].filter(Boolean).join(' ');
      return '<g class="'+nodeClasses+'" data-skn-node="'+escapeHtml(node.id)+'" role="button" tabindex="'+(isVisible?'0':'-1')+'" aria-label="'+escapeHtml(node.subjectName+'：'+node.name)+'，'+completed+' / 3 章已标记完成" aria-pressed="'+String(selected)+'">'+
        '<rect class="skn-node-card" x="'+point.x+'" y="'+point.y+'" width="'+point.width+'" height="'+point.height+'" rx="'+(mobile?9:10)+'" stroke="'+point.color+'"/>'+
        '<circle cx="'+(point.x+(mobile?14:17))+'" cy="'+point.cy+'" r="'+(mobile?4:5)+'" fill="'+point.color+'"/>'+
        '<text x="'+textX+'" y="'+(point.cy+4)+'" font-size="'+labelSize+'">'+escapeHtml(node.name)+'</text>'+
        (badge?'<text class="skn-node-progress" x="'+(point.x+point.width-8)+'" y="'+(point.cy+3)+'" text-anchor="end">'+escapeHtml(badge)+'</text>':'')+
        (selected?'<rect class="skn-node-focus" x="'+(point.x-4)+'" y="'+(point.y-4)+'" width="'+(point.width+8)+'" height="'+(point.height+8)+'" rx="'+(mobile?11:12)+'"/>':'')+
        '</g>';
    }).join('');
    const defs='<defs>'+
      '<marker id="skn-arrow-prerequisite" markerWidth="7" markerHeight="7" refX="5.6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#70e0ce"/></marker>'+
      '<marker id="skn-arrow-connection" markerWidth="7" markerHeight="7" refX="5.6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#9eaff4"/></marker>'+
      '<marker id="skn-arrow-application" markerWidth="7" markerHeight="7" refX="5.6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#f0bd75"/></marker>'+
      '</defs>';
    return '<svg class="skn-network-svg" viewBox="0 0 '+layout.width+' '+layout.height+'" role="group" aria-label="24 个科学知识主题和 25 条类型化关系构成的可交互知识网络">'+
      '<title>科学知识网络</title><desc>选择任意节点查看课程、学习进度和连接关系。颜色区分先修关系、跨学科关联与工程应用。</desc>'+
      '<rect width="'+layout.width+'" height="'+layout.height+'" rx="18" fill="#071725"/>'+
      '<g class="skn-grid" aria-hidden="true">'+Array.from({length:Math.ceil(layout.width/48)},(_,i)=>'<path d="M'+(i*48)+' 0V'+layout.height+'"/>').join('')+Array.from({length:Math.ceil(layout.height/48)},(_,i)=>'<path d="M0 '+(i*48)+'H'+layout.width+'"/>').join('')+'</g>'+
      defs+groupMarkup+'<g class="skn-edges">'+edgesMarkup+'</g><g class="skn-nodes">'+nodeMarkup+'</g></svg>';
  }

  function mount(section,nodes,edges){
    if(!section||section.dataset.sknMounted==='true')return false;
    const stage=section.querySelector('[data-skn-stage]');
    const inspector=section.querySelector('[data-skn-inspector]');
    const status=section.querySelector('[data-skn-status]');
    if(!stage||!inspector||!status)return false;
    section.dataset.sknMounted='true';
    const state={filter:'all',query:'',selected:nodes.some(n=>n.id==='mechanics')?'mechanics':nodes[0]?.id||'',pathIds:new Set(),path:null};
    const layoutViewport=section.querySelector('.skn-workspace')||stage;
    function currentStageWidth(){
      const measured=Number(layoutViewport.clientWidth)||Number(layoutViewport.getBoundingClientRect?.().width)||0;
      return measured>0?measured:(root.innerWidth||1024);
    }
    let lastMobile=mobileMode(currentStageWidth());
    let resizeFrame=0;
    const nodeById=new Map(nodes.map(node=>[node.id,node]));
    function progressFor(id){
      const progress=root.PennyScienceLessonProgress?.get(id,3);
      return progress||{completedSections:[],complete:false,locked:false};
    }
    function renderInspector(){
      const node=nodeById.get(state.selected);
      if(!node){inspector.innerHTML='<p class="skn-empty-path">选择网络中的节点，查看课程详情。</p>';return;}
      const rel=edges.filter(edge=>edge.from===node.id||edge.to===node.id);
      const prereq=rel.filter(edge=>edge.to===node.id&&edge.type==='prerequisite');
      const progress=progressFor(node.id);
      const completed=progress.completedSections.length;
      const pct=Math.round(completed/3*100);
      const related=rel.map(edge=>{
        const otherId=edge.from===node.id?edge.to:edge.from,other=nodeById.get(otherId);
        if(!other)return '';
        return '<button type="button" class="skn-related-node" data-skn-select="'+escapeHtml(otherId)+'"><span>'+escapeHtml(EDGE_LABEL[edge.type])+'</span><b>'+escapeHtml(other.name)+'</b><small>'+escapeHtml(edge.label)+'</small></button>';
      }).join('');
      inspector.innerHTML='<div class="skn-inspector-top"><span>SELECTED KNOWLEDGE NODE / 当前节点</span><span class="skn-domain-dot" style="--skn-accent:'+escapeHtml(PALETTE[SUBJECT_ORDER.indexOf(node.subjectId)]||'#78d4ce')+'"></span></div>'+
        '<div class="skn-selected-subject">'+escapeHtml(node.subjectName)+' · '+escapeHtml(node.level||'主题课程')+'</div>'+
        '<h4>'+escapeHtml(node.name)+'</h4>'+
        '<p class="skn-node-question">'+escapeHtml(node.question||'从课程中探索这个主题。')+'</p>'+
        '<div class="skn-progress-block"><div class="skn-progress-ring" style="--skn-progress:'+pct+'%"><strong>'+completed+'/3</strong></div><div><b>章节学习进度</b><span>'+(progress.locked?'本机进度处于保护锁定状态':progress.complete?'全部章节已标记完成':'按完成的章节标记显示；不代表通过考核')+'</span></div></div>'+
        '<div class="skn-node-metrics"><span><b>'+rel.length+'</b> 直接连接</span><span><b>'+prereq.length+'</b> 个先修输入</span></div>'+
        '<div class="skn-inspector-actions"><button type="button" data-skp-topic="'+escapeHtml(node.id)+'">进入课程与实验 ↗</button><button type="button" data-skn-build-path="'+escapeHtml(node.id)+'">高亮先修路径</button></div>'+
        '<div class="skn-related-heading"><b>连接到的知识点</b><span>'+rel.length+' RELATIONS</span></div>'+
        '<div class="skn-related-list">'+(related||'<p class="skn-empty-path">该节点尚无登记的连接关系。</p>')+'</div>';
    }
    function render(){
      const mobile=mobileMode(currentStageWidth());
      stage.innerHTML=svgMarkup(nodes,edges,state,mobile);
      renderInspector();
      section.querySelectorAll('[data-skn-filter]').forEach(button=>{
        const active=button.dataset.sknFilter===state.filter;
        button.classList.toggle('is-active',active);
        button.setAttribute('aria-pressed',String(active));
      });
      const pathTarget=section.querySelector('#skp-path-target');
      if(pathTarget&&state.path?.targetId)pathTarget.value=state.path.targetId;
      status.textContent=state.path
        ? '先修路径已高亮 · '+state.path.steps.length+' 个节点'
        : (state.query?'搜索结果 · '+nodes.filter(n=>[n.name,n.subjectName,n.id,n.question].some(v=>String(v||'').toLocaleLowerCase().includes(state.query))).length+' 个匹配节点':'正在显示 '+nodes.length+' 个主题与 '+edges.length+' 条关系');
    }
    function selectNode(id,clearPath){
      if(!nodeById.has(id))return;
      state.selected=id;
      if(clearPath!==false){state.path=null;state.pathIds=new Set();}
      render();
    }
    function applyPath(path){
      if(!path||!path.valid)return false;
      state.path=path;
      state.selected=path.targetId;
      state.pathIds=new Set(path.steps.map(step=>step.id));
      render();
      return true;
    }
    section.addEventListener('click',event=>{
      const filter=event.target.closest('[data-skn-filter]');
      if(filter){state.filter=filter.dataset.sknFilter;render();return;}
      const node=event.target.closest('[data-skn-node]');
      if(node){selectNode(node.dataset.sknNode);return;}
      const related=event.target.closest('[data-skn-select]');
      if(related){selectNode(related.dataset.sknSelect);return;}
      const pathButton=event.target.closest('[data-skn-build-path]');
      if(pathButton){
        const targetId=pathButton.dataset.sknBuildPath;
        const path=root.PennyScienceDomain?.buildPath(targetId,nodes,edges);
        if(path&&applyPath(path))return;
      }
    });
    section.addEventListener('keydown',event=>{
      const node=event.target.closest('[data-skn-node]');
      if(node&&(event.key==='Enter'||event.key===' ')){
        event.preventDefault();selectNode(node.dataset.sknNode);
      }
    });
    section.addEventListener('skn-path-ready',event=>{
      if(event.detail&&event.detail.valid)applyPath(event.detail);
    });
    section.addEventListener('input',event=>{
      if(event.target.matches('[data-skn-search]')){
        state.query=event.target.value.trim();
        render();
        const search=section.querySelector('[data-skn-search]');
        if(search){search.focus();search.setSelectionRange(state.query.length,state.query.length);}
      }
    });
    const pathSelect=section.querySelector('#skp-path-target');
    if(pathSelect)pathSelect.addEventListener('change',()=>selectNode(pathSelect.value));
    const resize=()=>{
      if(!section.isConnected){
        root.removeEventListener('resize',resize);
        layoutObserver?.disconnect();
        return;
      }
      if(resizeFrame)return;
      // Defer DOM writes until after ResizeObserver delivery. Replacing the SVG
      // changes stage height; doing that synchronously inside the observer causes
      // Chromium's "ResizeObserver loop completed" console warning.
      const requestFrame=typeof root.requestAnimationFrame==='function'
        ? root.requestAnimationFrame.bind(root) : callback=>root.setTimeout(callback,16);
      resizeFrame=requestFrame(()=>{
        resizeFrame=0;
        if(!section.isConnected){
          root.removeEventListener('resize',resize);
          layoutObserver?.disconnect();
          return;
        }
        const mobile=mobileMode(currentStageWidth());
        if(mobile!==lastMobile){lastMobile=mobile;render();}
      });
    };
    // Observe the full-width layout container, not the SVG stage whose height
    // changes when the graph switches between landscape and portrait layouts.
    const layoutObserver=typeof root.ResizeObserver==='function'
      ? new root.ResizeObserver(resize) : null;
    if(layoutObserver)layoutObserver.observe(layoutViewport);
    root.addEventListener('resize',resize);
    render();
    return true;
  }

  root.PennyScienceKnowledgeNetwork=Object.freeze({
    version:'1.0.1',
    topicIds:Object.freeze(['functions','statistics','calculus','mechanics','energy','circuits','reactions','electrochem','kinetics','cell','ecosystem','evolution','algorithms','ml','data-structures','climate','remote','hydrology','materials','systems','fuelcell','solar','stars','exoplanets']),
    createLayout,
    svgMarkup,
    mount
  });
})(window);
