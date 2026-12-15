/* Penny Science portable ZIP backup writer v1.
 * UTF-8, ZIP method STORE (no compression), CRC-32 and bounded entry sizes.
 */
(function(root){
  'use strict';
  const encoder = new root.TextEncoder();
  const MAX_ENTRIES = 1000;
  const MAX_TOTAL_BYTES = 512 * 1024 * 1024;
  const CRC_TABLE = new root.Uint32Array(256);
  for(let n=0;n<256;n++){
    let c=n;
    for(let k=0;k<8;k++) c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);
    CRC_TABLE[n]=c>>>0;
  }

  function crc32(bytes){
    let crc=0xffffffff;
    for(let i=0;i<bytes.length;i++) crc=CRC_TABLE[(crc^bytes[i])&0xff]^(crc>>>8);
    return (crc^0xffffffff)>>>0;
  }

  function safePath(value){
    const raw=String(value||'').replace(/\\/g,'/');
    if(!raw || raw.startsWith('/') || /^[a-z]:/i.test(raw) || raw.includes('\u0000')) {
      throw new Error('ZIP 路径必须是非空的相对路径。');
    }
    const parts=raw.split('/');
    if(parts.some(part=>!part || part==='.' || part==='..')) {
      throw new Error('ZIP 路径包含空段或目录穿越片段。');
    }
    const normalized=parts.join('/');
    const encoded=encoder.encode(normalized);
    if(encoded.length>240) throw new Error('ZIP 文件路径超过 240 字节。');
    return {name:normalized,bytes:encoded};
  }

  async function toBytes(value){
    if(typeof value==='string') return encoder.encode(value);
    if(value instanceof root.Blob) return new root.Uint8Array(await value.arrayBuffer());
    if(value instanceof root.ArrayBuffer) return new root.Uint8Array(value);
    if(root.ArrayBuffer.isView(value)) return new root.Uint8Array(value.buffer,value.byteOffset,value.byteLength);
    throw new Error('ZIP 条目数据必须是字符串、Blob 或二进制数组。');
  }

  function dosDateTime(value){
    const date=value instanceof Date?value:new Date(value||Date.now());
    const valid=Number.isFinite(date.getTime())?date:new Date();
    const year=Math.min(2107,Math.max(1980,valid.getFullYear()));
    const time=((valid.getHours()&31)<<11)|((valid.getMinutes()&63)<<5)|((Math.floor(valid.getSeconds()/2))&31);
    const day=((year-1980)<<9)|((valid.getMonth()+1)<<5)|(valid.getDate()&31);
    return {time,date:day};
  }

  async function create(entries){
    if(!Array.isArray(entries)||!entries.length) throw new Error('ZIP 至少需要一个文件条目。');
    if(entries.length>MAX_ENTRIES) throw new Error('ZIP 文件数量超过 1000 项上限。');
    const names=new Set();
    const prepared=[];
    let total=0;
    for(const entry of entries){
      if(!entry||typeof entry!=='object') throw new Error('ZIP 文件条目格式无效。');
      const path=safePath(entry.name);
      if(names.has(path.name)) throw new Error('ZIP 内存在重名路径：'+path.name);
      names.add(path.name);
      const bytes=await toBytes(entry.data);
      if(bytes.byteLength>0xffffffff) throw new Error('单个 ZIP 文件超过经典 ZIP 格式上限。');
      total+=bytes.byteLength;
      if(total>MAX_TOTAL_BYTES) throw new Error('ZIP 总数据量超过 512 MiB 上限。');
      prepared.push({
        name:path.name,
        nameBytes:path.bytes,
        data:bytes,
        crc:crc32(bytes),
        date:dosDateTime(entry.lastModified)
      });
    }

    const localParts=[];
    const centralParts=[];
    let offset=0;
    for(const item of prepared){
      const header=new root.Uint8Array(30);
      const view=new root.DataView(header.buffer);
      view.setUint32(0,0x04034b50,true);
      view.setUint16(4,20,true);
      view.setUint16(6,0x0800,true);
      view.setUint16(8,0,true);
      view.setUint16(10,item.date.time,true);
      view.setUint16(12,item.date.date,true);
      view.setUint32(14,item.crc,true);
      view.setUint32(18,item.data.length,true);
      view.setUint32(22,item.data.length,true);
      view.setUint16(26,item.nameBytes.length,true);
      view.setUint16(28,0,true);
      localParts.push(header,item.nameBytes,item.data);

      const central=new root.Uint8Array(46);
      const cv=new root.DataView(central.buffer);
      cv.setUint32(0,0x02014b50,true);
      cv.setUint16(4,20,true);
      cv.setUint16(6,20,true);
      cv.setUint16(8,0x0800,true);
      cv.setUint16(10,0,true);
      cv.setUint16(12,item.date.time,true);
      cv.setUint16(14,item.date.date,true);
      cv.setUint32(16,item.crc,true);
      cv.setUint32(20,item.data.length,true);
      cv.setUint32(24,item.data.length,true);
      cv.setUint16(28,item.nameBytes.length,true);
      cv.setUint16(30,0,true);
      cv.setUint16(32,0,true);
      cv.setUint16(34,0,true);
      cv.setUint16(36,0,true);
      cv.setUint32(38,0,true);
      cv.setUint32(42,offset,true);
      centralParts.push(central,item.nameBytes);
      offset+=header.length+item.nameBytes.length+item.data.length;
    }
    const centralSize=centralParts.reduce((sum,part)=>sum+part.length,0);
    if(offset>0xffffffff||centralSize>0xffffffff) throw new Error('ZIP 包超过经典 ZIP 偏移量上限。');
    const end=new root.Uint8Array(22);
    const ev=new root.DataView(end.buffer);
    ev.setUint32(0,0x06054b50,true);
    ev.setUint16(4,0,true);
    ev.setUint16(6,0,true);
    ev.setUint16(8,prepared.length,true);
    ev.setUint16(10,prepared.length,true);
    ev.setUint32(12,centralSize,true);
    ev.setUint32(16,offset,true);
    ev.setUint16(20,0,true);
    return new root.Blob([...localParts,...centralParts,end],{type:'application/zip'});
  }

  root.PennyScienceZipArchive=Object.freeze({
    version:'1.0.0',
    limits:Object.freeze({maxEntries:MAX_ENTRIES,maxTotalBytes:MAX_TOTAL_BYTES,maxPathBytes:240}),
    crc32,
    create,
    safePath
  });
})(window);
