/* Penny Science USGS Water Data adapter v1.
 * Uses the modern USGS Water Data OGC API v1, never the legacy WaterServices host.
 * Public observations are mapped without inventing values; provisional status is retained.
 */
(function(root){
  'use strict';
  const API_ROOT='https://api.waterdata.usgs.gov/ogcapi/v1/collections';
  const DOCS='https://api.waterdata.usgs.gov/docs/ogcapi/';
  const PARAMETERS=Object.freeze({
    '00060':Object.freeze({code:'00060',label:'Stream discharge',unitHint:'ft³/s'}),
    '00065':Object.freeze({code:'00065',label:'Gage height',unitHint:'ft'}),
    '00010':Object.freeze({code:'00010',label:'Water temperature',unitHint:'°C'})
  });
  const COLLECTIONS=Object.freeze({
    daily:Object.freeze({id:'daily',label:'Daily values'}),
    continuous:Object.freeze({id:'continuous',label:'Continuous values'})
  });
  const PERIODS=Object.freeze({
    P1D:Object.freeze({value:'P1D',label:'最近 24 小时'}),
    P7D:Object.freeze({value:'P7D',label:'最近 7 天'}),
    P30D:Object.freeze({value:'P30D',label:'最近 30 天'}),
    P90D:Object.freeze({value:'P90D',label:'最近 90 天'})
  });
  function normalizeSiteId(value){
    const raw=String(value==null?'':value).trim().toUpperCase();
    const match=raw.match(/^(?:USGS-)?(\d{1,15})$/);
    if(!match)throw new TypeError('USGS 站点编号应为数字，例如 01491000；也可输入 USGS-01491000。');
    return 'USGS-'+match[1];
  }
  function buildRequest(input){
    const value=input&&typeof input==='object'?input:{};
    const siteId=normalizeSiteId(value.siteId||value.site);
    const collection=COLLECTIONS[value.collection]||null;
    const parameter=PARAMETERS[String(value.parameterCode||'00060')];
    const period=PERIODS[String(value.period|| (value.collection==='continuous'?'P1D':'P90D'))];
    if(!collection)throw new TypeError('USGS 数据频率无效。');
    if(!parameter)throw new TypeError('USGS 参数代码不在允许列表中。');
    if(!period)throw new TypeError('USGS 时间范围无效。');
    if(collection.id==='continuous'&&period.value!=='P1D'&&period.value!=='P7D'){
      throw new RangeError('连续观测仅允许查询最近 1 天或 7 天，避免请求量过大。');
    }
    const url=new URL(API_ROOT+'/'+collection.id+'/items');
    url.searchParams.set('f','json');
    url.searchParams.set('limit','300');
    url.searchParams.set('monitoring_location_id',siteId);
    url.searchParams.set('parameter_code',parameter.code);
    url.searchParams.set(collection.id==='continuous'?'time':'datetime',period.value);
    if(collection.id==='daily')url.searchParams.set('statistic_id','00003');
    return Object.freeze({
      source:'usgs',
      sourceName:'USGS Water Data API v1',
      docs:DOCS,
      endpoint:url.href,
      siteId,
      collection:collection.id,
      collectionLabel:collection.label,
      parameterCode:parameter.code,
      parameterLabel:parameter.label,
      unitHint:parameter.unitHint,
      period:period.value,
      periodLabel:period.label,
      limit:300,
      displayTerm:siteId+' · '+parameter.label+' · '+collection.label+' · '+period.label,
      cacheKey:[siteId,collection.id,parameter.code,period.value].join(':')
    });
  }
  function normalize(payload,request){
    if(!request||request.source!=='usgs')throw new TypeError('缺少经过校验的 USGS 查询配置。');
    if(!payload||payload.type!=='FeatureCollection'||!Array.isArray(payload.features)){
      throw new TypeError('USGS 响应不是 GeoJSON FeatureCollection。');
    }
    if(payload.features.length>request.limit)throw new RangeError('USGS 返回的记录数超过本次查询上限。');
    const rows=[];
    payload.features.forEach((feature,index)=>{
      const props=feature&&feature.properties;
      if(!props||typeof props!=='object')return;
      if(props.monitoring_location_id&&props.monitoring_location_id!==request.siteId)return;
      if(props.parameter_code&&props.parameter_code!==request.parameterCode)return;
      const rawValue=props.value;
      const numericValue=rawValue===null||rawValue===undefined||String(rawValue).trim()===''?null:Number(rawValue);
      if(numericValue!==null&&!Number.isFinite(numericValue))return;
      const geometry=feature.geometry&&feature.geometry.coordinates;
      const longitude=Array.isArray(geometry)&&Number.isFinite(Number(geometry[0]))?Number(geometry[0]):null;
      const latitude=Array.isArray(geometry)&&Number.isFinite(Number(geometry[1]))?Number(geometry[1]):null;
      rows.push({
        'Observation time (API source)':String(props.time||''),
        'Value':numericValue,
        'Unit':String(props.unit_of_measure||request.unitHint),
        'Parameter code':String(props.parameter_code||request.parameterCode),
        'Statistic ID':String(props.statistic_id||''),
        'USGS monitoring location':String(props.monitoring_location_id||request.siteId),
        'Approval status':Array.isArray(props.approval_status||props.approvals_status)
          ?(props.approval_status||props.approvals_status).join(', ')
          :String(props.approval_status||props.approvals_status||'Not supplied'),
        'Qualifier':String(props.qualifier||''),
        'Last modified (UTC)':String(props.last_modified||''),
        'Longitude':longitude,
        'Latitude':latitude
      });
    });
    const matched=Number(payload.numberMatched);
    const returned=Number(payload.numberReturned);
    return Object.freeze({
      rows:Object.freeze(rows),
      recordCount:Number.isFinite(matched)&&matched>=rows.length?matched:
        Number.isFinite(returned)&&returned>=rows.length?returned:rows.length,
      hasMore:Number.isFinite(matched)&&matched>rows.length,
      timeSemantics:request.collection==='continuous'
        ?'ISO 8601 time strings in UTC with timezone information'
        :'Calendar dates as supplied by USGS'
    });
  }
  root.PennyScienceUsgsWaterData=Object.freeze({
    version:'1.0.0',apiRoot:API_ROOT,docs:DOCS,parameters:PARAMETERS,
    collections:COLLECTIONS,periods:PERIODS,normalizeSiteId,buildRequest,normalize
  });
})(typeof window!=='undefined'?window:globalThis);
