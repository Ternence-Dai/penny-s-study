/* Penny Science Federated Research Search v1
 * Search OpenAlex, Crossref and Europe PMC concurrently.
 * Stores metadata only; never downloads article full text or sends learner records.
 */
(function(root){
  'use strict';
  const PROVIDERS=Object.freeze([
    {id:'openalex',name:'OpenAlex',base:'https://api.openalex.org/works',docs:'https://help.openalex.org/api/'},
    {id:'crossref',name:'Crossref',base:'https://api.crossref.org/works',docs:'https://www.crossref.org/documentation/retrieve-metadata/rest-api/'},
    {id:'europepmc',name:'Europe PMC',base:'https://www.ebi.ac.uk/europepmc/webservices/rest/search',docs:'https://europepmc.org/RestfulWebService'}
  ]);
  const MAX_RESULTS_PER_PROVIDER=6;
  const TIMEOUT_MS=15000;

  function cleanQuery(value){
    return String(value==null?'':value).replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,160);
  }
  function safeHttps(value,fallback){
    try{
      const url=new URL(String(value||''));
      return url.protocol==='https:'?url.href:(fallback||'');
    }catch(_){return fallback||'';}
  }
  function normalizeDoi(value){
    const doi=String(value||'').trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i,'').replace(/^doi:\s*/i,'').replace(/[\s.,;]+$/,'').toLowerCase();
    return /^10\.\d{4,9}\/.+/.test(doi)?doi:'';
  }
  function doiUrl(value){return 'https://doi.org/'+String(value||'').split('/').map(part=>encodeURIComponent(part)).join('/');}
  function yearFromDate(value){
    if(Array.isArray(value)&&Array.isArray(value[0]))return Number(value[0][0])||null;
    if(Array.isArray(value)&&value.length)return Number(value[0])||null;
    if(typeof value==='string'){
      const match=value.match(/\b(18|19|20|21)\d{2}\b/);
      return match?Number(match[0]):null;
    }
    return null;
  }
  function compactAuthors(value){
    if(Array.isArray(value)){
      return value.slice(0,5).map(item=>{
        if(typeof item==='string')return item;
        if(item&&item.author&&item.author.display_name)return item.author.display_name;
        if(item&&item.given)return [item.given,item.family].filter(Boolean).join(' ');
        if(item&&item.name)return item.name;
        return '';
      }).filter(Boolean);
    }
    return String(value||'').split(/,\s*/).map(x=>x.trim()).filter(Boolean).slice(0,5);
  }
  function normalizeOpenAlex(item){
    const doi=normalizeDoi(item&&item.doi);
    const authors=compactAuthors(item&&item.authorships);
    const open=!!(item&&item.open_access&&item.open_access.is_oa);
    return {
      source:'openalex',sourceName:'OpenAlex',id:String(item&&item.id||''),doi,
      title:String(item&&item.title||'').trim(),year:Number(item&&item.publication_year)||null,
      type:String(item&&item.type||'work'),authors,
      journal:String(item&&item.primary_location&&item.primary_location.source&&item.primary_location.source.display_name||''),
      citedBy:Number(item&&item.cited_by_count)||0,openAccess:open,
      accessLabel:open?'OpenAlex 标记开放获取':'未标记开放获取',
      url:safeHttps(item&&item.doi, safeHttps(item&&item.primary_location&&item.primary_location.landing_page_url,safeHttps(item&&item.id,'https://openalex.org/'))),
      sourceRecordId:String(item&&item.id||'')
    };
  }
  function normalizeCrossref(item){
    const doi=normalizeDoi(item&&item.DOI);
    const date=yearFromDate(item&&item.published&&item.published['date-parts'])||
      yearFromDate(item&&item['published-print']&&item['published-print']['date-parts'])||
      yearFromDate(item&&item.issued&&item.issued['date-parts']);
    const licenses=Array.isArray(item&&item.license)?item.license.map(x=>x&&x.URL).filter(Boolean):[];
    return {
      source:'crossref',sourceName:'Crossref',id:doi||String(item&&item.URL||''),
      doi,title:String(item&&Array.isArray(item.title)?item.title[0]||'':item&&item.title||'').trim(),
      year:date,type:String(item&&item.type||'work'),authors:compactAuthors(item&&item.author),
      journal:String(item&&Array.isArray(item['container-title'])?item['container-title'][0]||'':''),
      citedBy:Number(item&&item['is-referenced-by-count'])||0,
      openAccess:licenses.some(url=>/creativecommons\.org/i.test(url)),
      accessLabel:licenses.length?'有许可元数据（需核对具体许可）':'未提供许可信息',
      url:doi?doiUrl(doi):safeHttps(item&&item.URL,'https://www.crossref.org/'),
      sourceRecordId:doi||String(item&&item.URL||'')
    };
  }
  function normalizeEuropePmc(item){
    const doi=normalizeDoi(item&&item.doi);
    const pmcid=String(item&&item.pmcid||'').trim();
    const pmid=String(item&&item.pmid||'').trim();
    const url=pmcid?'https://europepmc.org/articles/'+encodeURIComponent(pmcid):
      (pmid?'https://europepmc.org/article/MED/'+encodeURIComponent(pmid):
      (doi?doiUrl(doi):'https://europepmc.org/'));
    const open=String(item&&item.isOpenAccess||'').toUpperCase()==='Y';
    return {
      source:'europepmc',sourceName:'Europe PMC',id:pmcid||pmid||doi,doi,
      title:String(item&&item.title||'').trim(),
      year:Number(item&&item.pubYear)||yearFromDate(item&&item.firstPublicationDate)||null,
      type:String(item&&item.pubType||item&&item.pubTypeList&&item.pubTypeList.pubType&&item.pubTypeList.pubType[0]||'article'),
      authors:compactAuthors(item&&item.authorString),
      journal:String(item&&item.journalTitle||''),
      citedBy:Number(item&&item.citedByCount)||0,openAccess:open,
      accessLabel:open?'Europe PMC 标记开放全文':'未标记开放全文',
      url:safeHttps(url,'https://europepmc.org/'),sourceRecordId:pmcid||pmid||doi
    };
  }
  function buildRequest(providerId,query){
    const term=cleanQuery(query);
    if(!term)throw new TypeError('请输入研究主题或关键词。');
    const params=new URLSearchParams();
    if(providerId==='openalex'){
      params.set('search',term);params.set('per-page',String(MAX_RESULTS_PER_PROVIDER));
      params.set('sort','relevance_score:desc');
      params.set('select','id,doi,title,publication_year,type,authorships,primary_location,open_access,cited_by_count');
      return 'https://api.openalex.org/works?'+params.toString();
    }
    if(providerId==='crossref'){
      params.set('query.bibliographic',term);params.set('rows',String(MAX_RESULTS_PER_PROVIDER));
      params.set('select','DOI,title,published,published-print,issued,type,author,container-title,URL,license,is-referenced-by-count');
      return 'https://api.crossref.org/works?'+params.toString();
    }
    if(providerId==='europepmc'){
      params.set('query',term);params.set('format','json');params.set('pageSize',String(MAX_RESULTS_PER_PROVIDER));
      params.set('resultType','lite');
      return 'https://www.ebi.ac.uk/europepmc/webservices/rest/search?'+params.toString();
    }
    throw new RangeError('未知科研来源：'+providerId);
  }
  function deduplicate(records){
    const output=[];const keys=new Map();
    records.forEach((record,index)=>{
      const titleKey=String(record.title||'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
      const key=record.doi?'doi:'+record.doi:(titleKey&&record.year?'title:'+titleKey+'|'+record.year:'source:'+record.source+':'+record.id);
      if(!keys.has(key)){
        const copy=Object.assign({},record,{sources:[record.sourceName],_order:index});
        keys.set(key,copy);output.push(copy);return;
      }
      const existing=keys.get(key);
      if(!existing.sources.includes(record.sourceName))existing.sources.push(record.sourceName);
      existing.citedBy=Math.max(existing.citedBy||0,record.citedBy||0);
      existing.openAccess=existing.openAccess||record.openAccess;
      if(!existing.journal&&record.journal)existing.journal=record.journal;
      if((!existing.authors||!existing.authors.length)&&record.authors)existing.authors=record.authors;
      if(!existing.url&&record.url)existing.url=record.url;
    });
    return output.sort((a,b)=>b.year-a.year||a._order-b._order).map(({_order,...record})=>record);
  }
  async function requestJson(url,fetcher){
    const controller=typeof AbortController==='function'?new AbortController():null;
    const timer=controller?setTimeout(()=>controller.abort(),TIMEOUT_MS):null;
    try{
      const response=await fetcher(url,{method:'GET',headers:{Accept:'application/json'},credentials:'omit',cache:'no-store',signal:controller&&controller.signal});
      if(!response||!response.ok)throw new Error('HTTP '+(response&&response.status||'network error'));
      return await response.json();
    }finally{if(timer)clearTimeout(timer);}
  }
  async function search(query,providerIds,fetcher){
    const term=cleanQuery(query);
    if(!term)throw new TypeError('请输入研究主题或关键词。');
    const selected=Array.isArray(providerIds)&&providerIds.length?providerIds:['openalex','crossref','europepmc'];
    const unique=[...new Set(selected)].filter(id=>PROVIDERS.some(p=>p.id===id));
    if(!unique.length)throw new TypeError('至少选择一个有效的科研文献来源。');
    const get=fetcher||(root&&root.fetch?root.fetch.bind(root):null);
    if(!get)throw new Error('当前环境不支持网络请求。');
    const fetchedAt=new Date().toISOString();
    const settled=await Promise.all(unique.map(async id=>{
      const provider=PROVIDERS.find(p=>p.id===id);
      const endpoint=buildRequest(id,term);
      try{
        const data=await requestJson(endpoint,get);
        let raw=[];
        if(id==='openalex')raw=Array.isArray(data&&data.results)?data.results:[];
        if(id==='crossref')raw=Array.isArray(data&&data.message&&data.message.items)?data.message.items:[];
        if(id==='europepmc')raw=Array.isArray(data&&data.resultList&&data.resultList.result)?data.resultList.result:[];
        const normalize=id==='openalex'?normalizeOpenAlex:id==='crossref'?normalizeCrossref:normalizeEuropePmc;
        const records=raw.map(normalize).filter(item=>item.title&&item.url);
        return {provider:{id,name:provider.name,ok:true,count:records.length,error:'',endpoint,docs:provider.docs},records};
      }catch(error){
        return {provider:{id,name:provider.name,ok:false,count:0,error:String(error&&error.message||error).slice(0,220),endpoint,docs:provider.docs},records:[]};
      }
    }));
    const records=settled.flatMap(item=>item.records);
    const providers=settled.map(item=>item.provider);
    return {
      query:term,fetchedAt,results:deduplicate(records),providers,
      total:records.length,unique:deduplicate(records).length,
      failed:providers.filter(p=>!p.ok).length
    };
  }
  root.PennyScienceResearchFederation=Object.freeze({
    version:'1.0.0',providers:PROVIDERS,cleanQuery,normalizeDoi,
    normalizeOpenAlex,normalizeCrossref,normalizeEuropePmc,
    buildRequest,deduplicate,search
  });
})(window);
