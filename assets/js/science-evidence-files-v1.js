/* Penny Science local evidence attachment store v1.
 * Binary evidence stays in this browser's IndexedDB; it is never uploaded.
 */
(function (root) {
  'use strict';

  const DB_NAME = 'penny-science-evidence-v1';
  const DB_VERSION = 1;
  const STORE_NAME = 'attachments';
  const MAX_FILE_BYTES = 8 * 1024 * 1024;
  const MAX_FILES_PER_TOPIC = 5;
  const MAX_TOPIC_BYTES = 25 * 1024 * 1024;
  const TOPIC_IDS = [
    'functions','statistics','mechanics','energy','reactions','electrochem',
    'cell','ecosystem','algorithms','ml','climate','remote','materials',
    'systems','solar','stars'
  ];
  const TYPES = {
    '.png':'image/png',
    '.jpg':'image/jpeg',
    '.jpeg':'image/jpeg',
    '.webp':'image/webp',
    '.pdf':'application/pdf',
    '.txt':'text/plain',
    '.csv':'text/csv'
  };
  const MIME_ALIASES = {
    'application/vnd.ms-excel':'text/csv',
    'application/octet-stream':''
  };

  function extensionOf(name) {
    const match = String(name || '').toLowerCase().match(/\.[a-z0-9]{1,8}$/);
    return match ? match[0] : '';
  }

  function sanitizeFilename(name) {
    return String(name || '')
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .replace(/[\\/]/g, '_')
      .trim()
      .slice(0, 120) || 'evidence-file';
  }

  function inspectFile(topicId, file, allowedTopicIds) {
    const topics = Array.isArray(allowedTopicIds) ? allowedTopicIds : TOPIC_IDS;
    if (!topics.includes(topicId)) return {valid:false,error:'主题标识无效，附件未添加。'};
    if (!file || typeof file !== 'object' || typeof file.size !== 'number' || !Number.isFinite(file.size)) {
      return {valid:false,error:'无法读取所选文件。'};
    }
    if (file.size <= 0) return {valid:false,error:'空文件不能作为证据附件。'};
    if (file.size > MAX_FILE_BYTES) return {valid:false,error:'单个附件不得超过 8 MiB。'};
    const name = sanitizeFilename(file.name);
    const extension = extensionOf(name);
    const expectedType = TYPES[extension];
    if (!expectedType) return {valid:false,error:'文件格式不支持；请使用 PNG、JPG、WEBP、PDF、TXT 或 CSV。'};
    let declaredType = String(file.type || '').toLowerCase().split(';')[0].trim();
    declaredType = MIME_ALIASES[declaredType] !== undefined
      ? MIME_ALIASES[declaredType]
      : declaredType;
    if (declaredType && declaredType !== expectedType) {
      return {valid:false,error:'文件扩展名与 MIME 类型不一致，附件未添加。'};
    }
    return {
      valid:true,
      metadata:{
        name,
        type:expectedType,
        size:file.size
      }
    };
  }

  function openDatabase() {
    if (!root.indexedDB) return Promise.reject(new Error('当前浏览器不支持 IndexedDB，无法保存二进制附件。'));
    return new Promise((resolve,reject) => {
      let request;
      try {
        request = root.indexedDB.open(DB_NAME, DB_VERSION);
      } catch (error) {
        reject(error);
        return;
      }
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME,{keyPath:'id'});
          store.createIndex('topicId','topicId',{unique:false});
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('无法打开本机附件数据库。'));
      request.onblocked = () => reject(new Error('附件数据库升级被其他页面占用，请关闭旧页面后重试。'));
    });
  }

  function makeId() {
    if (root.crypto && typeof root.crypto.randomUUID === 'function') return root.crypto.randomUUID();
    return 'evidence-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,12);
  }

  function publicMetadata(record) {
    return {
      id:record.id,
      topicId:record.topicId,
      name:record.name,
      type:record.type,
      size:record.size,
      createdAt:record.createdAt
    };
  }

  function list(topicId) {
    if (!TOPIC_IDS.includes(topicId)) return Promise.reject(new Error('主题标识无效。'));
    return openDatabase().then(db => new Promise((resolve,reject) => {
      let rows = [];
      let tx;
      try {
        tx = db.transaction(STORE_NAME,'readonly');
        const request = tx.objectStore(STORE_NAME).index('topicId').getAll(topicId);
        request.onsuccess = () => { rows = request.result || []; };
        request.onerror = () => reject(request.error || new Error('读取附件清单失败。'));
        tx.oncomplete = () => resolve(rows.map(publicMetadata).sort((a,b) => a.createdAt.localeCompare(b.createdAt)));
        tx.onerror = () => reject(tx.error || new Error('读取附件清单失败。'));
        tx.onabort = () => reject(tx.error || new Error('读取附件清单已中止。'));
      } catch (error) {
        reject(error);
      }
      tx && (tx.oncomplete = () => {
        db.close();
        resolve(rows.map(publicMetadata).sort((a,b) => a.createdAt.localeCompare(b.createdAt)));
      });
      tx && (tx.onerror = () => { db.close(); reject(tx.error || new Error('读取附件清单失败。')); });
      tx && (tx.onabort = () => { db.close(); reject(tx.error || new Error('读取附件清单已中止。')); });
    }));
  }

  function add(topicId, file, allowedTopicIds) {
    const check = inspectFile(topicId,file,allowedTopicIds);
    if (!check.valid) return Promise.reject(new Error(check.error));
    return openDatabase().then(db => new Promise((resolve,reject) => {
      let tx;
      let created = null;
      let failure = null;
      try {
        tx = db.transaction(STORE_NAME,'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const request = store.index('topicId').getAll(topicId);
        request.onsuccess = () => {
          const existing = request.result || [];
          const totalBytes = existing.reduce((sum,row) => sum + Number(row.size || 0),0);
          if (existing.length >= MAX_FILES_PER_TOPIC) {
            failure = new Error('每个学习主题最多保存 5 个附件。');
            tx.abort();
            return;
          }
          if (totalBytes + file.size > MAX_TOPIC_BYTES) {
            failure = new Error('该主题附件总量不得超过 25 MiB。');
            tx.abort();
            return;
          }
          created = {
            id:makeId(),
            topicId,
            ...check.metadata,
            createdAt:new Date().toISOString(),
            blob:file.slice(0,file.size,check.metadata.type)
          };
          store.add(created);
        };
        request.onerror = () => { failure = request.error || new Error('读取主题附件数量失败。'); tx.abort(); };
        tx.oncomplete = () => { db.close(); resolve(publicMetadata(created)); };
        tx.onerror = () => { db.close(); reject(failure || tx.error || new Error('附件保存失败。')); };
        tx.onabort = () => { db.close(); reject(failure || tx.error || new Error('附件保存已中止。')); };
      } catch (error) {
        if (db) db.close();
        reject(error);
      }
    }));
  }

  function get(id) {
    if (typeof id !== 'string' || !id || id.length > 100) return Promise.resolve(null);
    return openDatabase().then(db => new Promise((resolve,reject) => {
      let record = null;
      let tx;
      try {
        tx = db.transaction(STORE_NAME,'readonly');
        const request = tx.objectStore(STORE_NAME).get(id);
        request.onsuccess = () => { record = request.result || null; };
        request.onerror = () => reject(request.error || new Error('读取附件失败。'));
        tx.oncomplete = () => { db.close(); resolve(record); };
        tx.onerror = () => { db.close(); reject(tx.error || new Error('读取附件失败。')); };
        tx.onabort = () => { db.close(); reject(tx.error || new Error('读取附件已中止。')); };
      } catch (error) {
        if (db) db.close();
        reject(error);
      }
    }));
  }

  function remove(id, topicId) {
    if (typeof id !== 'string' || !id || !TOPIC_IDS.includes(topicId)) return Promise.resolve(false);
    return openDatabase().then(db => new Promise((resolve,reject) => {
      let removed = false;
      let failure = null;
      let tx;
      try {
        tx = db.transaction(STORE_NAME,'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const request = store.get(id);
        request.onsuccess = () => {
          const record = request.result;
          if (!record || record.topicId !== topicId) return;
          store.delete(id);
          removed = true;
        };
        request.onerror = () => { failure = request.error || new Error('读取待删除附件失败。'); tx.abort(); };
        tx.oncomplete = () => { db.close(); resolve(removed); };
        tx.onerror = () => { db.close(); reject(failure || tx.error || new Error('删除附件失败。')); };
        tx.onabort = () => { db.close(); reject(failure || tx.error || new Error('删除附件已中止。')); };
      } catch (error) {
        if (db) db.close();
        reject(error);
      }
    }));
  }

  root.PennyScienceEvidenceFiles = Object.freeze({
    version:'1.0.0',
    limits:Object.freeze({
      maxFileBytes:MAX_FILE_BYTES,
      maxFilesPerTopic:MAX_FILES_PER_TOPIC,
      maxTopicBytes:MAX_TOPIC_BYTES
    }),
    allowedTypes:Object.freeze(Object.keys(TYPES)),
    inspectFile,
    sanitizeFilename,
    list,
    add,
    get,
    remove
  });
})(window);
