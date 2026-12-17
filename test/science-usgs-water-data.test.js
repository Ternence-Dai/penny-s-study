import test from 'node:test';
import assert from 'node:assert/strict';
import '../assets/js/science-usgs-water-data-v1.js';

const api=globalThis.PennyScienceUsgsWaterData;

test('USGS station IDs normalize to the canonical agency-prefixed ID',()=>{
  assert.equal(api.normalizeSiteId('01491000'),'USGS-01491000');
  assert.equal(api.normalizeSiteId('usgs-01491000'),'USGS-01491000');
  assert.throws(()=>api.normalizeSiteId('https://evil.example'),/站点编号/);
  assert.throws(()=>api.normalizeSiteId('0149 1000'),/站点编号/);
});

test('request builder uses modern OGC API v1, bounded windows, and allowlisted parameters',()=>{
  const daily=api.buildRequest({siteId:'01491000',collection:'daily',parameterCode:'00060',period:'P90D'});
  const url=new URL(daily.endpoint);
  assert.equal(url.origin,'https://api.waterdata.usgs.gov');
  assert.match(url.pathname,/\/ogcapi\/v1\/collections\/daily\/items$/);
  assert.equal(url.searchParams.get('monitoring_location_id'),'USGS-01491000');
  assert.equal(url.searchParams.get('parameter_code'),'00060');
  assert.equal(url.searchParams.get('statistic_id'),'00003');
  assert.equal(url.searchParams.get('datetime'),'P90D');
  assert.equal(url.searchParams.get('time'),null);
  assert.equal(url.searchParams.get('limit'),'300');
  const live=api.buildRequest({siteId:'USGS-01491000',collection:'continuous',parameterCode:'00065',period:'P1D'});
  assert.equal(new URL(live.endpoint).searchParams.get('statistic_id'),null);
  assert.equal(new URL(live.endpoint).searchParams.get('time'),'P1D');
  assert.equal(new URL(live.endpoint).searchParams.get('datetime'),null);
  assert.throws(()=>api.buildRequest({siteId:'01491000',collection:'continuous',parameterCode:'00060',period:'P90D'}),/最近 1 天或 7 天/);
  assert.throws(()=>api.buildRequest({siteId:'01491000',collection:'daily',parameterCode:'00000',period:'P90D'}),/允许列表/);
});

test('normalizer preserves real value, UTC time, units, coordinates, and approval status',()=>{
  const request=api.buildRequest({siteId:'01491000',collection:'continuous',parameterCode:'00060',period:'P1D'});
  const payload={
    type:'FeatureCollection',numberMatched:1,numberReturned:1,
    features:[{type:'Feature',geometry:{type:'Point',coordinates:[-75.1,40.2]},properties:{
      monitoring_location_id:'USGS-01491000',parameter_code:'00060',time:'2026-12-17T12:00:00Z',
      value:'12.5',unit_of_measure:'ft^3/s',approvals_status:['Provisional'],qualifier:'Ice',
      last_modified:'2026-12-17T12:10:00Z',statistic_id:'00011'
    }}]
  };
  const result=api.normalize(payload,request);
  assert.equal(result.recordCount,1);
  assert.equal(result.rows[0].Value,12.5);
  assert.equal(result.rows[0].Unit,'ft^3/s');
  assert.equal(result.rows[0]['Approval status'],'Provisional');
  assert.equal(result.rows[0]['Observation time (API source)'],'2026-12-17T12:00:00Z');
  assert.match(result.timeSemantics,/UTC/);
  assert.equal(result.rows[0].Longitude,-75.1);
  assert.equal(result.rows[0].Latitude,40.2);
});

test('normalizer does not invent missing readings and rejects wrong response envelopes',()=>{
  const request=api.buildRequest({siteId:'01491000',collection:'daily',parameterCode:'00010',period:'P30D'});
  const result=api.normalize({type:'FeatureCollection',features:[{type:'Feature',properties:{
    monitoring_location_id:'USGS-01491000',parameter_code:'00010',time:'2026-12-17',value:null
  }}]},request);
  assert.equal(result.rows.length,1);
  assert.equal(result.rows[0].Value,null);
  assert.match(result.timeSemantics,/Calendar date/);
  assert.throws(()=>api.normalize({results:[]},request),/FeatureCollection/);
  assert.throws(()=>api.normalize({type:'FeatureCollection',features:Array(301).fill({properties:{}})},request),/超过本次查询上限/);
});

test('pagination metadata distinguishes a complete response from a capped first page',()=>{
  const request=api.buildRequest({siteId:'01491000',collection:'daily',parameterCode:'00060',period:'P30D'});
  const feature={type:'Feature',geometry:null,properties:{
    monitoring_location_id:'USGS-01491000',parameter_code:'00060',statistic_id:'00003',
    time:'2026-12-16',value:'10',unit_of_measure:'ft^3/s',approvals_status:['Approved']
  }};
  const partial=api.normalize({type:'FeatureCollection',numberMatched:301,numberReturned:1,features:[feature]},request);
  assert.equal(partial.hasMore,true);
  assert.equal(partial.recordCount,301);
  assert.equal(partial.rows[0]['Approval status'],'Approved');
});
