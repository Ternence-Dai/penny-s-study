/* Penny Science Global Source Atlas v1
 * A searchable, license-aware directory of open learning, research and data infrastructure.
 * It discovers sources; it does not mirror copyrighted content or claim every record is open.
 */
(function(root){
  'use strict';
  const CATEGORIES=[
    {id:'all',label:'全部资源'},
    {id:'learn',label:'教材与课程'},
    {id:'simulate',label:'交互仿真'},
    {id:'media',label:'图片与多媒体'},
    {id:'research',label:'科研文献'},
    {id:'data',label:'科学数据'},
    {id:'code',label:'开源代码'}
  ];
  const SOURCES=[
    {id:'openstax',name:'OpenStax',category:'learn',scope:'数学 · 物理 · 化学 · 生物',kind:'开放教材',description:'大学与基础科学教材，适合建立系统课程、章节阅读和练习路径。',url:'https://openstax.org/',api:'https://openstax.org/apps/archive',access:'教材网页 / 下载',license:'逐本核对教材许可与署名要求。'},
    {id:'oercommons',name:'OER Commons',category:'learn',scope:'跨学科',kind:'开放教育资源',description:'发现、筛选和组织全球开放课程、教学活动与学习材料。',url:'https://www.oercommons.org/',api:'https://www.oercommons.org/',access:'资源检索',license:'每项资源独立标注许可，不能将平台收录等同于统一授权。'},
    {id:'ck12',name:'CK-12',category:'learn',scope:'K–12 STEM',kind:'自适应教材',description:'模块化 STEM 学习材料、概念解释和交互练习。',url:'https://www.ck12.org/',api:'https://www.ck12.org/',access:'网页学习',license:'遵循 CK-12 当前内容使用条款。'},
    {id:'phet',name:'PhET',category:'simulate',scope:'物理 · 化学 · 数学 · 生物',kind:'交互式仿真',description:'通过操纵变量、观察现象和提出假设学习科学概念。',url:'https://phet.colorado.edu/',api:'https://phet.colorado.edu/en/simulations',access:'HTML5 仿真 / 离线应用',license:'当前模拟内容多采用 CC BY-NC；商业用途须核对授权。'},
    {id:'geogebra',name:'GeoGebra',category:'simulate',scope:'数学 · 几何 · 统计',kind:'动态数学工具',description:'几何构造、函数图像、统计探索与动态数学模型。',url:'https://www.geogebra.org/',api:'https://www.geogebra.org/materials',access:'交互工具 / 资源库',license:'遵循 GeoGebra 平台与具体资源许可。'},
    {id:'molview',name:'MolView',category:'simulate',scope:'化学 · 分子结构',kind:'分子可视化',description:'在浏览器中构建和查看二维结构、三维分子与化学信息。',url:'https://molview.org/',api:'https://molview.org/',access:'浏览器工具',license:'核对软件许可及所引用化学数据来源。'},
    {id:'nasa-images',name:'NASA Image and Video Library',category:'media',scope:'航天 · 行星 · 地球观测 · 科学摄影',kind:'NASA 图像与多媒体',description:'检索 NASA 图片、视频与音频；通过媒体记录查看任务背景、说明文字和原始资源链接。',url:'https://images.nasa.gov/',api:'https://images-api.nasa.gov/search',access:'REST API / 媒体元数据 / 原始资源链接',license:'NASA 资源通常可按 NASA 媒体使用指南使用；具体条目可能包含第三方版权，使用前须核对媒体页面说明，不得暗示 NASA 背书或滥用标识。'},
    {id:'wikimedia-commons',name:'Wikimedia Commons',category:'media',scope:'科学图解 · 生物 · 地球 · 天文',kind:'开放媒体与可复用图像',description:'发现科学照片、示意图和教学媒体；文件页提供创作者、来源和许可信息，适合建立逐图来源卡片。',url:'https://commons.wikimedia.org/',api:'https://commons.wikimedia.org/w/api.php',access:'MediaWiki Action API / 文件元数据',license:'逐文件核对许可、作者、原始来源与署名要求；Commons 平台并不意味着所有文件采用同一 CC 许可。'},
    {id:'openalex',name:'OpenAlex',category:'research',scope:'全学科',kind:'开放科研图谱',description:'检索论文、作者、机构、主题与引用关系，支持研究脉络探索。',url:'https://openalex.org/',api:'https://api.openalex.org/works',access:'REST API / CC0 元数据',license:'元数据 CC0；论文全文版权仍归各权利人。'},
    {id:'crossref',name:'Crossref',category:'research',scope:'全学科',kind:'学术出版元数据',description:'通过 DOI、标题和作者发现出版物及其可追溯元数据。',url:'https://www.crossref.org/',api:'https://api.crossref.org/works',access:'REST API',license:'元数据按 Crossref 公开政策使用；全文许可另行判断。'},
    {id:'europepmc',name:'Europe PMC',category:'research',scope:'医学 · 生命科学',kind:'生物医学文献',description:'检索生物医学文献、摘要、开放全文和相关数据链接。',url:'https://europepmc.org/',api:'https://www.ebi.ac.uk/europepmc/webservices/rest/search',access:'REST API',license:'逐篇核对全文开放状态及许可。'},
    {id:'nasa-exoplanet',name:'NASA Exoplanet Archive',category:'data',scope:'天文学',kind:'天体参数数据库',description:'系外行星与宿主恒星参数、观测证据及 TAP 查询。',url:'https://exoplanetarchive.ipac.caltech.edu/',api:'https://exoplanetarchive.ipac.caltech.edu/TAP/sync',access:'TAP / CSV / JSON',license:'保留 NASA/IPAC 数据集引用与字段来源。'},
    {id:'nasa-earthdata',name:'NASA Earthdata',category:'data',scope:'地球科学 · 遥感',kind:'地球观测数据',description:'发现卫星、气候、大气、海洋和陆地观测数据产品。',url:'https://www.earthdata.nasa.gov/',api:'https://search.earthdata.nasa.gov/',access:'数据目录 / API',license:'逐个数据产品检查使用与归属条款。'},
    {id:'pubchem',name:'PubChem',category:'data',scope:'化学 · 生物活性',kind:'化学数据库',description:'化合物标识、结构、理化性质、生物测定和文献关联。',url:'https://pubchem.ncbi.nlm.nih.gov/',api:'https://pubchem.ncbi.nlm.nih.gov/rest/pug/',access:'PUG REST API',license:'记录级来源和第三方贡献许可需分别核对。'},
    {id:'gbif',name:'GBIF',category:'data',scope:'生物多样性 · 生态',kind:'全球物种观测',description:'物种分类、分布和观测记录，可用于生态与生物地理分析。',url:'https://www.gbif.org/',api:'https://api.gbif.org/v1/occurrence/search',access:'REST API / DOI 引用',license:'逐条遵循记录的 CC0、CC BY 或 CC BY-NC 许可。'},
    {id:'noaa',name:'NOAA NCEI',category:'data',scope:'气候 · 海洋 · 天气',kind:'环境观测档案',description:'全球气象、海洋、气候历史观测及长期数据产品。',url:'https://www.ncei.noaa.gov/',api:'https://www.ncei.noaa.gov/cdo-web/api/v2/',access:'REST API / 数据下载',license:'遵循具体数据集的引用、使用与归属说明。'},
    {id:'usgs',name:'USGS Water Data',category:'data',scope:'水文 · 地球科学',kind:'水文观测',description:'河流流量、水位和水温等日统计与连续观测数据。',url:'https://waterdata.usgs.gov/',api:'https://api.waterdata.usgs.gov/ogcapi/v0/',access:'OGC API Features',license:'保留站点、参数、单位、时间和批准状态。'},
    {id:'worldbank',name:'World Bank Open Data',category:'data',scope:'人口 · 经济 · 能源',kind:'全球发展指标',description:'国家和地区层面的发展、能源、人口与经济指标。',url:'https://data.worldbank.org/',api:'https://api.worldbank.org/v2/',access:'REST API / CSV',license:'遵循世界银行数据集的具体许可与归属。'},
    {id:'owid',name:'Our World in Data',category:'data',scope:'健康 · 能源 · 环境',kind:'全球数据与图表',description:'将全球长期数据集、研究证据和可复用图表联系起来。',url:'https://ourworldindata.org/',api:'https://ourworldindata.org/grapher',access:'CSV / 图表数据',license:'多数图表内容 CC BY；第三方数据需单独核验。'},
    {id:'uci',name:'UCI Machine Learning Repository',category:'data',scope:'AI · 统计 · 工程',kind:'机器学习数据集',description:'具有数据集说明、变量定义和引用信息的建模基准资源。',url:'https://archive.ics.uci.edu/',api:'https://archive.ics.uci.edu/api/dataset',access:'数据下载 / API',license:'逐数据集核对许可、引用和使用条件。'},
    {id:'materials-project',name:'Materials Project',category:'data',scope:'材料 · 化学 · 能源',kind:'计算材料数据库',description:'晶体结构、计算材料性质和材料发现研究数据。',url:'https://materialsproject.org/',api:'https://api.materialsproject.org/',access:'REST API（需 API key）',license:'需遵循服务条款、引用要求与密钥安全规范。'},
    {id:'github',name:'GitHub Open Source',category:'code',scope:'全学科 · 软件工程',kind:'开源代码与项目',description:'发现可复现分析、科学软件、教学交互和数据处理工具。',url:'https://github.com/topics/science-education',api:'https://api.github.com/search/repositories',access:'GitHub REST API / Git 仓库',license:'按仓库 LICENSE 文件逐项判断；无许可证不代表可自由复用。'}
  ];
  function escapeHtml(value){return String(value==null?'':value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
  function filterSources({category='all',query=''}={}){
    const q=String(query).trim().toLocaleLowerCase();
    return SOURCES.filter(item=>(category==='all'||item.category===category)&&(!q||[item.name,item.scope,item.kind,item.description].join(' ').toLocaleLowerCase().includes(q)));
  }

  const NASA_SEARCH_ENDPOINT='https://images-api.nasa.gov/search';
  const WIKIMEDIA_API_ENDPOINT='https://commons.wikimedia.org/w/api.php';
  const MEDIA_IMAGE_HOSTS=new Set(['images-assets.nasa.gov','upload.wikimedia.org']);
  function safeHttpsUrl(value){
    if(typeof value!=='string'||!value.trim())return '';
    try{
      const url=new root.URL(value.trim());
      if(url.protocol!=='https:')return '';
      return url.href;
    }catch{return '';}
  }
  function safeMediaImageUrl(value){
    if(typeof value!=='string'||!value.trim())return '';
    try{
      const url=new root.URL(value.trim());
      if(url.protocol==='http:'&&MEDIA_IMAGE_HOSTS.has(url.hostname))url.protocol='https:';
      if(url.protocol!=='https:'||!MEDIA_IMAGE_HOSTS.has(url.hostname))return '';
      return url.href;
    }catch{return '';}
  }
  function safeWikimediaPageUrl(value){
    const url=safeHttpsUrl(value);
    if(!url)return '';
    try{return new root.URL(url).hostname==='commons.wikimedia.org'?url:'';}catch{return '';}
  }
  function plainMetadata(value){
    return String(value==null?'':value)
      .replace(/<[^>]*>/g,' ')
      .replace(/&nbsp;/gi,' ')
      .replace(/&amp;/gi,'&')
      .replace(/&quot;/gi,'"')
      .replace(/&#39;|&apos;/gi,"'")
      .replace(/&lt;/gi,'<')
      .replace(/&gt;/gi,'>')
      .replace(/\s+/g,' ')
      .trim()
      .slice(0,360);
  }
  function nasaItems(payload){
    const items=payload&&payload.collection&&Array.isArray(payload.collection.items)?payload.collection.items:[];
    return items.map(item=>{
      const data=Array.isArray(item.data)?item.data[0]:null;
      if(!data||typeof data.nasa_id!=='string'||! /^[A-Za-z0-9_-]{1,80}$/.test(data.nasa_id))return null;
      const links=Array.isArray(item.links)?item.links:[];
      const preview=links.find(link=>link&&link.rel==='preview'&&safeMediaImageUrl(link.href));
      if(!preview)return null;
      const id=data.nasa_id;
      const creator=plainMetadata(data.photographer||data.secondary_creator||data.center||'NASA');
      return {
        id:'nasa:'+id,
        provider:'NASA',
        title:plainMetadata(data.title||id)||id,
        description:plainMetadata(data.description||''),
        imageUrl:safeMediaImageUrl(preview.href),
        sourceUrl:'https://images.nasa.gov/details/'+encodeURIComponent(id),
        attribution:creator||'NASA',
        license:'核对 NASA 媒体页面及第三方权利说明',
        licenseUrl:'https://www.nasa.gov/nasa-brand-center/images-and-media/',
        date:plainMetadata(data.date_created||'')
      };
    }).filter(Boolean);
  }
  function commonsItems(payload){
    const pages=payload&&payload.query&&payload.query.pages;
    if(!pages||typeof pages!=='object')return [];
    return Object.values(pages).map(page=>{
      const info=Array.isArray(page.imageinfo)?page.imageinfo[0]:null;
      if(!info)return null;
      const imageUrl=safeMediaImageUrl(info.thumburl||info.url);
      const sourceUrl=safeWikimediaPageUrl(info.descriptionurl);
      if(!imageUrl||!sourceUrl)return null;
      const metadata=info.extmetadata&&typeof info.extmetadata==='object'?info.extmetadata:{};
      const read=value=>value&&typeof value.value==='string'?plainMetadata(value.value):'';
      const license=read(metadata.LicenseShortName)||'许可信息未提供，请勿据此复用';
      const licenseUrl=safeHttpsUrl(metadata.LicenseUrl&&metadata.LicenseUrl.value);
      return {
        id:'commons:'+String(page.pageid||page.title||sourceUrl),
        provider:'Wikimedia Commons',
        title:plainMetadata(String(page.title||'').replace(/^File:/i,''))||'Untitled image',
        description:read(metadata.ImageDescription),
        imageUrl,
        sourceUrl,
        attribution:read(metadata.Artist)||read(metadata.Credit)||plainMetadata(info.user||'作者信息未提供'),
        license,
        licenseUrl,
        date:plainMetadata(info.timestamp||'')
      };
    }).filter(Boolean);
  }
  async function fetchJson(url){
    if(typeof root.fetch!=='function')throw new Error('当前环境不支持在线媒体检索。');
    const response=await root.fetch(url,{headers:{Accept:'application/json'}});
    if(!response||!response.ok)throw new Error('媒体服务返回 HTTP '+String(response&&response.status||'error'));
    return response.json();
  }
  async function searchNasa(query){
    const url=new root.URL(NASA_SEARCH_ENDPOINT);
    url.searchParams.set('q',query);
    url.searchParams.set('media_type','image');
    url.searchParams.set('page_size','12');
    return nasaItems(await fetchJson(url.href));
  }
  async function searchWikimedia(query){
    const url=new root.URL(WIKIMEDIA_API_ENDPOINT);
    const params={
      action:'query',
      format:'json',
      origin:'*',
      generator:'search',
      gsrsearch:query,
      gsrnamespace:'6',
      gsrlimit:'12',
      prop:'imageinfo',
      iiprop:'url|extmetadata',
      iiurlwidth:'480'
    };
    Object.entries(params).forEach(([key,value])=>url.searchParams.set(key,value));
    return commonsItems(await fetchJson(url.href));
  }
  async function searchMedia(query,provider='all'){
    const term=String(query==null?'':query).trim();
    if(term.length<2)throw new Error('请输入至少两个字符的图片搜索词。');
    if(term.length>100)throw new Error('图片搜索词不能超过 100 个字符。');
    if(!['all','nasa','wikimedia'].includes(provider))throw new Error('图片来源筛选值无效。');
    const selected=provider==='all'
      ? [['NASA',searchNasa],['Wikimedia Commons',searchWikimedia]]
      : provider==='nasa'?[['NASA',searchNasa]]:[['Wikimedia Commons',searchWikimedia]];
    const settled=await Promise.allSettled(selected.map(([,search])=>search(term)));
    const items=[],errors=[];
    settled.forEach((result,index)=>{
      if(result.status==='fulfilled')items.push(...result.value);
      else errors.push(selected[index][0]+': '+String(result.reason&&result.reason.message||result.reason||'检索失败'));
    });
    return {items,errors};
  }

  function renderMediaCards(items){
    if(!items.length)return '<div class="psa-media-empty">没有找到可显示的图片。可以换一个关键词，或检查来源服务是否可用。</div>';
    return items.map(item=>{
      const imageUrl=safeMediaImageUrl(item.imageUrl);
      const sourceUrl=safeHttpsUrl(item.sourceUrl);
      const licenseUrl=safeHttpsUrl(item.licenseUrl);
      if(!imageUrl||!sourceUrl)return '';
      return '<article class="psa-media-card">'+
        '<a class="psa-media-image" href="'+escapeHtml(sourceUrl)+'" target="_blank" rel="noopener noreferrer">'+
          '<img src="'+escapeHtml(imageUrl)+'" alt="'+escapeHtml(item.title)+'" loading="lazy" decoding="async" referrerpolicy="no-referrer">'+
        '</a>'+
        '<div class="psa-media-copy">'+
          '<div class="psa-media-meta"><span>'+escapeHtml(item.provider)+'</span>'+(item.date?'<span>'+escapeHtml(item.date.slice(0,10))+'</span>':'')+'</div>'+
          '<h4>'+escapeHtml(item.title)+'</h4>'+
          (item.description?'<p>'+escapeHtml(item.description)+'</p>':'')+
          '<dl><div><dt>作者 / 摄影</dt><dd>'+escapeHtml(item.attribution||'来源未注明')+'</dd></div>'+
          '<div><dt>许可</dt><dd>'+escapeHtml(item.license||'许可未核验')+(licenseUrl?' · <a href="'+escapeHtml(licenseUrl)+'" target="_blank" rel="noopener noreferrer">许可说明 ↗</a>':'')+'</dd></div></dl>'+
          '<a class="psa-media-source" href="'+escapeHtml(sourceUrl)+'" target="_blank" rel="noopener noreferrer">查看原始来源与完整说明 ↗</a>'+
        '</div></article>';
    }).join('');
  }

  function renderCards(items){
    if(!items.length)return '<div class="psa-empty">没有找到匹配资源。试试其他关键词或切换学科范围。</div>';
    return items.map(item=>'<article class="psa-card" data-source-id="'+escapeHtml(item.id)+'"><div class="psa-card-top"><span>'+escapeHtml(item.kind)+'</span><span>'+escapeHtml(item.scope)+'</span></div><h4>'+escapeHtml(item.name)+'</h4><p>'+escapeHtml(item.description)+'</p><div class="psa-endpoint"><small>'+(item.category==='media'?'媒体检索 / 元数据入口':'数据 / API 入口')+'</small><code>'+escapeHtml(item.api)+'</code></div><div class="psa-meta"><span>'+escapeHtml(item.access)+'</span><span>'+escapeHtml(item.license)+'</span></div><a href="'+escapeHtml(item.url)+'" target="_blank" rel="noopener noreferrer">打开官方资源 ↗</a></article>').join('');
  }
  function mount(container){
    if(!container||container.dataset.psaMounted==='true')return false;
    const grid=container.querySelector('.skp-source-grid');
    if(!grid)return false;
    const section=grid.closest('.skp-section');
    if(!section)return false;
    section.classList.add('psa-section');
    const total=SOURCES.length;
    section.querySelector('.skp-section-heading p')?.replaceChildren(document.createTextNode('跨学科发现开放教材、交互仿真、图片与多媒体、科研文献、全球数据和开源代码；每项资源分别标注检索入口与许可核验边界。'));
    const toolbar=document.createElement('div');
    toolbar.className='psa-toolbar';
    toolbar.innerHTML='<label class="psa-search"><span>检索全球资源</span><input type="search" maxlength="100" placeholder="输入学科、数据库、数据类型或关键词" aria-label="检索全球开放资源"></label><div class="psa-filters" role="group" aria-label="按资源类型筛选">'+CATEGORIES.map((c,i)=>'<button type="button" data-psa-filter="'+c.id+'" aria-pressed="'+(i===0?'true':'false')+'">'+c.label+'</button>').join('')+'</div><div class="psa-count" aria-live="polite"><strong>'+total+'</strong> 个资源目录 · 许可逐项核验</div>';
    const mediaPanel=document.createElement('section');
    mediaPanel.className='psa-media-panel';
    mediaPanel.hidden=true;
    mediaPanel.innerHTML='<div class="psa-media-heading"><div><span>LIVE IMAGE DISCOVERY / NASA + COMMONS</span><h4>为课程寻找真实科学图像</h4><p>直接检索 NASA 与 Wikimedia Commons。每张图都保留来源、作者和许可信息；请在复用前打开原始页面核对权利。</p></div></div>'+
      '<form class="psa-media-form"><label for="psa-media-query">图片关键词</label><div class="psa-media-controls"><input id="psa-media-query" type="search" maxlength="100" minlength="2" required placeholder="例如：Mars rover、cell membrane、fuel cell stack"><select aria-label="图片来源"><option value="all">NASA + Wikimedia</option><option value="nasa">仅 NASA</option><option value="wikimedia">仅 Wikimedia Commons</option></select><button type="submit">搜索图片 ↗</button></div></form>'+
      '<p class="psa-media-status" role="status" aria-live="polite">输入关键词，搜索公开科学图片。</p><div class="psa-media-results" aria-live="polite"></div>';
    const results=document.createElement('div');
    results.className='psa-grid';
    results.setAttribute('aria-live','polite');
    results.innerHTML=renderCards(SOURCES);
    grid.replaceWith(toolbar,mediaPanel,results);
    let category='all';
    let mediaRequestId=0;
    const input=toolbar.querySelector('input');
    const mediaForm=mediaPanel.querySelector('form');
    const mediaQuery=mediaPanel.querySelector('#psa-media-query');
    const mediaProvider=mediaPanel.querySelector('select');
    const mediaStatus=mediaPanel.querySelector('.psa-media-status');
    const mediaResults=mediaPanel.querySelector('.psa-media-results');
    const mediaSubmit=mediaForm.querySelector('button[type="submit"]');
    function update(){
      const rows=filterSources({category,query:input.value});
      results.innerHTML=renderCards(rows);
      toolbar.querySelector('.psa-count').innerHTML='<strong>'+rows.length+'</strong> / '+total+' 个资源';
      mediaPanel.hidden=category!=='media';
    }
    toolbar.addEventListener('click',event=>{
      const button=event.target.closest('[data-psa-filter]');
      if(!button)return;
      category=button.dataset.psaFilter;
      toolbar.querySelectorAll('[data-psa-filter]').forEach(node=>node.setAttribute('aria-pressed',String(node===button)));
      update();
    });
    input.addEventListener('input',update);
    mediaForm.addEventListener('submit',async event=>{
      event.preventDefault();
      if(!mediaForm.reportValidity())return;
      const requestId=++mediaRequestId;
      mediaSubmit.disabled=true;
      mediaForm.setAttribute('aria-busy','true');
      mediaStatus.textContent='正在检索公开媒体目录…';
      mediaResults.innerHTML='';
      try{
        const response=await searchMedia(mediaQuery.value,mediaProvider.value);
        if(requestId!==mediaRequestId)return;
        mediaResults.innerHTML=renderMediaCards(response.items);
        const errorText=response.errors.length?' 部分来源暂不可用：'+response.errors.join('；'):'';
        mediaStatus.textContent='找到 '+response.items.length+' 张可显示的图片。'+errorText;
      }catch(error){
        if(requestId!==mediaRequestId)return;
        mediaStatus.textContent=String(error&&error.message||'图片检索失败，请稍后重试。');
      }finally{
        if(requestId===mediaRequestId){
          mediaSubmit.disabled=false;
          mediaForm.removeAttribute('aria-busy');
        }
      }
    });
    container.dataset.psaMounted='true';
    return true;
  }

  root.PennyScienceSourceAtlas=Object.freeze({version:'1.2.0',categories:CATEGORIES,sources:SOURCES,filterSources,searchMedia,mount});
})(window);
