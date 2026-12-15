import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../assets/js/science-zip-archive-v1.js',import.meta.url),'utf8');
const sandbox={window:{Blob,TextEncoder,Uint8Array,Uint32Array,DataView,ArrayBuffer,Date,Promise}};
vm.runInNewContext(source,sandbox,{filename:'science-zip-archive-v1.js'});
const api=sandbox.window.PennyScienceZipArchive;

function readEntryMap(buffer){
  const view=new DataView(buffer);
  let end=-1;
  for(let i=Math.max(0,buffer.byteLength-65557);i<=buffer.byteLength-22;i++){
    if(view.getUint32(i,true)===0x06054b50)end=i;
  }
  assert.ok(end>=0,'ZIP end-of-central-directory must exist');
  const count=view.getUint16(end+10,true);
  let offset=view.getUint32(end+16,true);
  const result=new Map();
  for(let i=0;i<count;i++){
    assert.equal(view.getUint32(offset,true),0x02014b50);
    const crc=view.getUint32(offset+16,true);
    const size=view.getUint32(offset+24,true);
    const nameLength=view.getUint16(offset+28,true);
    const extraLength=view.getUint16(offset+30,true);
    const commentLength=view.getUint16(offset+32,true);
    const localOffset=view.getUint32(offset+42,true);
    const name=new TextDecoder().decode(new Uint8Array(buffer,offset+46,nameLength));
    assert.equal(view.getUint32(localOffset,true),0x04034b50);
    const localNameLength=view.getUint16(localOffset+26,true);
    const localExtraLength=view.getUint16(localOffset+28,true);
    const dataStart=localOffset+30+localNameLength+localExtraLength;
    const bytes=new Uint8Array(buffer,dataStart,size);
    assert.equal(api.crc32(bytes),crc,'CRC32 must match archive directory entry');
    result.set(name,new TextDecoder().decode(bytes));
    offset+=46+nameLength+extraLength+commentLength;
  }
  return result;
}

test('ZIP writer creates portable UTF-8 archives with valid CRC32 and stored file data', async()=>{
  assert.equal(api.version,'1.0.0');
  assert.equal(api.crc32(new TextEncoder().encode('123456789')),0xcbf43926);
  const archive=await api.create([
    {name:'portfolio.json',data:'{"format":"penny-science-learning-backup","count":1}'},
    {name:'attachments/mechanics/位置数据.csv',data:'time_s,position_m\n0,0\n1,0.42\n'}
  ]);
  assert.equal(archive.type,'application/zip');
  const entries=readEntryMap(await archive.arrayBuffer());
  assert.deepEqual(Array.from(entries.keys()),['portfolio.json','attachments/mechanics/位置数据.csv']);
  assert.match(entries.get('portfolio.json'),/penny-science-learning-backup/);
  assert.match(entries.get('attachments/mechanics/位置数据.csv'),/0\.42/);
});

test('ZIP writer rejects duplicate paths, traversal, invalid entries and entry-count overflow', async()=>{
  await assert.rejects(api.create([
    {name:'same.txt',data:'a'},
    {name:'same.txt',data:'b'}
  ]),/重名路径/);
  await assert.rejects(api.create([{name:'../outside.txt',data:'x'}]),/目录穿越/);
  await assert.rejects(api.create([{name:'/absolute.txt',data:'x'}]),/相对路径/);
  await assert.rejects(api.create([{name:'bad.txt',data:null}]),/条目数据/);
  const tooMany=Array.from({length:api.limits.maxEntries+1},(_,index)=>({name:'entries/'+index+'.txt',data:''}));
  await assert.rejects(api.create(tooMany),/1000 项上限/);
  assert.throws(()=>api.safePath('nested/../escape.txt'),/目录穿越/);
  assert.throws(()=>api.safePath('a'.repeat(api.limits.maxPathBytes+1)),/240 字节/);
});
