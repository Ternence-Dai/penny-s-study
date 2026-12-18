/* Human-recorded narration for Penny Science Lab.
 * Audio is captured or supplied by the learner, stored in IndexedDB, and never
 * replaced with synthesized speech. No audio is uploaded to a remote service.
 */
(function (root) {
  'use strict';

  const DB_NAME = 'penny-science-human-audio-v1';
  const STORE_NAME = 'recordings';
  const MAX_FILE_BYTES = 80 * 1024 * 1024;
  const mounted = new WeakSet();
  const mediaStates = new WeakMap();
  const activeRecorders = new Set();
  const objectUrls = new WeakMap();

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function recordingId(topicId, sectionIndex) {
    return String(topicId) + ':' + String(sectionIndex);
  }

  function render(topicId, sectionIndex, heading) {
    const id = recordingId(topicId, sectionIndex);
    const safeId = escapeHtml(id);
    return '<section class="skp-human-audio" data-human-audio-id="' + safeId + '" aria-label="第 ' +
      (Number(sectionIndex) + 1) + ' 节真人讲解音频">' +
      '<div class="skp-human-audio__heading"><div><span class="skp-human-audio__eyebrow">HUMAN VOICE / 真人讲解</span>' +
      '<strong>' + escapeHtml(heading || '本节讲解') + '</strong></div>' +
      '<span class="skp-human-audio__status" data-human-audio-status aria-live="polite">正在检查录音…</span></div>' +
      '<audio controls preload="none" hidden data-human-audio-player aria-label="真人讲解音频播放器"></audio>' +
      '<div class="skp-human-audio__empty" data-human-audio-empty>真人讲解尚未录制。录制或上传授权真人讲解后，即可在这里播放。</div>' +
      '<div class="skp-human-audio__fields"><label>讲解者<input type="text" maxlength="60" autocomplete="name" placeholder="填写真人讲解者姓名" data-human-audio-speaker></label>' +
      '<label class="skp-human-audio__rights"><input type="checkbox" data-human-audio-rights><span>确认这是非 AI 合成的真人录音；本人录制或已获授权，并拥有在本学习平台使用的权利。</span></label></div>' +
      '<div class="skp-human-audio__actions"><button type="button" data-human-audio-start>● 开始真人录制</button>' +
      '<button type="button" data-human-audio-stop hidden disabled>■ 停止并保存</button>' +
      '<label class="skp-human-audio__upload">上传真人录音<input type="file" accept="audio/*" data-human-audio-upload></label>' +
      '<button type="button" class="skp-human-audio__delete" data-human-audio-delete hidden>删除本机录音</button></div>' +
      '<small class="skp-human-audio__privacy">音频仅保存在当前浏览器设备的 IndexedDB 中，不会上传。课程不使用 AI 合成音。</small>' +
      '</section>';
  }

  function renderCourse(topicId, sections) {
    const items = Array.isArray(sections) ? sections : [];
    if (!items.length) return '';
    const options = items.map((section, index) =>
      '<option value="' + index + '">' + escapeHtml('第 ' + (index + 1) + ' 节 · ' + section.heading) + '</option>'
    ).join('');
    return '<section class="skp-human-audio-course" data-human-audio-course data-human-audio-topic="' + escapeHtml(topicId) + '" aria-label="本课统一真人语音工作区">' +
      '<div class="skp-human-audio-course__toolbar"><div><span>COURSE AUDIO / 本课语音工作区</span><strong>一次录制入口，按章节分别保存</strong></div>' +
      '<label>当前学习单元<select data-human-audio-section-select aria-label="选择要录制或播放的章节">' + options + '</select></label></div>' +
      render(topicId, 0, items[0].heading) +
      '<p class="skp-human-audio-course__note">章节录音仍独立保存在本机；切换学习单元即可录制、上传或播放对应章节。</p></section>';
  }

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!root.indexedDB) {
        reject(new Error('当前浏览器不支持 IndexedDB，无法安全保存课程录音。'));
        return;
      }
      const request = root.indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('无法打开本机录音存储。'));
      request.onblocked = () => reject(new Error('录音存储正在被其他标签页占用，请关闭重复页面后重试。'));
    });
  }

  async function storeRecording(record) {
    const db = await openDb();
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error || new Error('录音保存失败。'));
        tx.onabort = () => reject(tx.error || new Error('录音保存已取消。'));
      });
    } finally {
      db.close();
    }
  }

  async function getRecording(id) {
    const db = await openDb();
    try {
      return await new Promise((resolve, reject) => {
        const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(id);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error || new Error('读取录音失败。'));
      });
    } finally {
      db.close();
    }
  }

  async function deleteRecording(id) {
    const db = await openDb();
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error || new Error('删除录音失败。'));
      });
    } finally {
      db.close();
    }
  }

  function status(control, message, state) {
    const node = control.querySelector('[data-human-audio-status]');
    if (node) {
      node.textContent = message;
      if (state) node.dataset.state = state;
      else delete node.dataset.state;
    }
  }

  function revokeAudioUrl(control) {
    const url = objectUrls.get(control);
    if (url) root.URL.revokeObjectURL(url);
    objectUrls.delete(control);
  }

  function showRecording(control, record) {
    const player = control.querySelector('[data-human-audio-player]');
    const empty = control.querySelector('[data-human-audio-empty]');
    const remove = control.querySelector('[data-human-audio-delete]');
    if (!player || !record || !record.blob) return;
    revokeAudioUrl(control);
    const url = root.URL.createObjectURL(record.blob);
    objectUrls.set(control, url);
    player.src = url;
    player.hidden = false;
    if (empty) empty.hidden = true;
    if (remove) remove.hidden = false;
    const speaker = control.querySelector('[data-human-audio-speaker]');
    const rights = control.querySelector('[data-human-audio-rights]');
    if (speaker) speaker.value = record.speakerName || '';
    if (rights) rights.checked = record.rightsConfirmed === true;
    status(control, '真人录音 · ' + record.speakerName + ' · 本机保存', 'ready');
    control.dataset.humanAudioLoaded = 'true';
    control.dataset.humanAudioSource = record.source;
    const start = control.querySelector('[data-human-audio-start]');
    if (start) start.textContent = '● 重新录制';
  }

  async function loadRecording(control) {
    try {
      const record = await getRecording(control.dataset.humanAudioId);
      if (record) showRecording(control, record);
      else {
        const speaker = control.querySelector('[data-human-audio-speaker]');
        const rights = control.querySelector('[data-human-audio-rights]');
        const empty = control.querySelector('[data-human-audio-empty]');
        const player = control.querySelector('[data-human-audio-player]');
        const remove = control.querySelector('[data-human-audio-delete]');
        const start = control.querySelector('[data-human-audio-start]');
        if (speaker) speaker.value = '';
        if (rights) rights.checked = false;
        if (player) { player.hidden = true; player.removeAttribute('src'); player.load(); }
        if (empty) empty.hidden = false;
        if (remove) remove.hidden = true;
        if (start) { start.disabled = false; start.textContent = '● 开始真人录制'; }
        status(control, '真人讲解尚未录制', 'empty');
      }
    } catch (error) {
      status(control, error.message, 'error');
    }
  }

  function speakerDetails(control) {
    const speaker = control.querySelector('[data-human-audio-speaker]');
    const rights = control.querySelector('[data-human-audio-rights]');
    const speakerName = speaker ? speaker.value.trim() : '';
    if (!speakerName) throw new Error('请先填写真人讲解者姓名。');
    if (!rights || !rights.checked) throw new Error('请先确认真人录音及其使用授权。');
    return { speakerName, rightsConfirmed: true };
  }

  async function persist(control, blob, source, speakerName) {
    if (!(blob instanceof Blob) || blob.size === 0) throw new Error('没有录到有效音频，请重新录制。');
    if (blob.size > MAX_FILE_BYTES) throw new Error('单段录音不能超过 80 MB。');
    const id = control.dataset.humanAudioId;
    const separator = id.lastIndexOf(':');
    const record = {
      id,
      topicId: id.slice(0, separator),
      sectionIndex: Number(id.slice(separator + 1)),
      blob,
      mimeType: blob.type || 'application/octet-stream',
      source,
      speakerName,
      rightsConfirmed: true,
      recordedAt: new Date().toISOString(),
      storage: 'browser-indexeddb-local'
    };
    await storeRecording(record);
    showRecording(control, record);
  }

  async function startRecording(control) {
    const details = speakerDetails(control);
    if (!root.navigator || !root.navigator.mediaDevices ||
        typeof root.navigator.mediaDevices.getUserMedia !== 'function' ||
        typeof root.MediaRecorder !== 'function') {
      throw new Error('当前浏览器不支持麦克风录制；可上传已有真人录音。');
    }
    status(control, '等待麦克风授权…', 'working');
    const stream = await root.navigator.mediaDevices.getUserMedia({ audio: true });
    let mimeType = '';
    if (root.MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) mimeType = 'audio/webm;codecs=opus';
    else if (root.MediaRecorder.isTypeSupported('audio/mp4')) mimeType = 'audio/mp4';
    const recorder = mimeType ? new root.MediaRecorder(stream, { mimeType }) : new root.MediaRecorder(stream);
    const chunks = [];
    const state = { recorder, stream, chunks, details, control, stopped: false };
    mediaStates.set(control, state);
    activeRecorders.add(state);
    recorder.ondataavailable = event => {
      if (event.data && event.data.size) chunks.push(event.data);
    };
    recorder.onerror = event => {
      status(control, event.error ? event.error.message : '录音过程发生错误。', 'error');
      stream.getTracks().forEach(track => track.stop());
      mediaStates.delete(control);
      activeRecorders.delete(state);
      const startButton = control.querySelector('[data-human-audio-start]');
      if (startButton) startButton.disabled = false;
    };
    recorder.onstop = async () => {
      stream.getTracks().forEach(track => track.stop());
      mediaStates.delete(control);
      activeRecorders.delete(state);
      const stop = control.querySelector('[data-human-audio-stop]');
      if (stop) { stop.hidden = true; stop.disabled = true; }
      try {
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        await persist(control, blob, 'microphone-human-recording', details.speakerName);
      } catch (error) {
        status(control, error.message, 'error');
      }
    };
    recorder.start(1000);
    const start = control.querySelector('[data-human-audio-start]');
    const stop = control.querySelector('[data-human-audio-stop]');
    if (start) start.disabled = true;
    if (stop) { stop.hidden = false; stop.disabled = false; }
    status(control, '正在录制真人讲解…点击停止后保存', 'recording');
  }

  function stopRecording(control) {
    const state = mediaStates.get(control);
    if (!state || state.recorder.state === 'inactive') return;
    state.recorder.stop();
    status(control, '正在保存真人录音…', 'working');
    const start = control.querySelector('[data-human-audio-start]');
    if (start) start.disabled = false;
  }

  async function uploadRecording(control, file) {
    if (!file) return;
    const details = speakerDetails(control);
    if (!file.type || !file.type.startsWith('audio/')) throw new Error('请选择浏览器可识别的音频文件。');
    if (file.size > MAX_FILE_BYTES) throw new Error('单段录音不能超过 80 MB。');
    await persist(control, file, 'user-uploaded-human-recording', details.speakerName);
  }

  function mount(container) {
    if (!container || !container.querySelectorAll) return;
    container.querySelectorAll('[data-human-audio-id]').forEach(control => {
      if (mounted.has(control)) return;
      mounted.add(control);
      loadRecording(control);
    });
  }

  function onClick(event) {
    const jump = event.target.closest('[data-human-audio-jump]');
    if (jump) {
      const lesson = jump.closest('[data-skp-lesson]');
      const course = lesson && lesson.querySelector('[data-human-audio-course]');
      const selector = course && course.querySelector('[data-human-audio-section-select]');
      if (selector) {
        selector.value = jump.dataset.humanAudioJump;
        onChange({ target: selector });
        course.scrollIntoView({ behavior: root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
        selector.focus();
      }
      return;
    }
    const control = event.target.closest('[data-human-audio-id]');
    if (!control) return;
    const start = event.target.closest('[data-human-audio-start]');
    const stop = event.target.closest('[data-human-audio-stop]');
    const remove = event.target.closest('[data-human-audio-delete]');
    if (start && control.contains(start)) {
      startRecording(control).catch(error => status(control, error.message, 'error'));
      return;
    }
    if (stop && control.contains(stop)) {
      stopRecording(control);
      return;
    }
    if (remove && control.contains(remove)) {
      deleteRecording(control.dataset.humanAudioId).then(() => {
        revokeAudioUrl(control);
        const player = control.querySelector('[data-human-audio-player]');
        const empty = control.querySelector('[data-human-audio-empty]');
        if (player) { player.pause(); player.removeAttribute('src'); player.load(); player.hidden = true; }
        if (empty) empty.hidden = false;
        remove.hidden = true;
        control.dataset.humanAudioLoaded = 'false';
        status(control, '真人讲解尚未录制', 'empty');
        const startButton = control.querySelector('[data-human-audio-start]');
        if (startButton) startButton.textContent = '● 开始真人录制';
      }).catch(error => status(control, error.message, 'error'));
    }
  }

  function onChange(event) {
    const selector = event.target.closest('[data-human-audio-section-select]');
    if (selector) {
      const course = selector.closest('[data-human-audio-course]');
      const control = course && course.querySelector('[data-human-audio-id]');
      if (!course || !control) return;
      const active = mediaStates.get(control);
      if (active && active.recorder && active.recorder.state !== 'inactive') {
        const currentIndex = Number(control.dataset.humanAudioId.split(':').pop());
        selector.value = String(currentIndex);
        status(control, '请先停止当前章节录音，再切换学习单元。', 'error');
        return;
      }
      const sectionIndex = Number(selector.value);
      if (!Number.isInteger(sectionIndex) || sectionIndex < 0 || sectionIndex >= selector.options.length) return;
      revokeAudioUrl(control);
      const player = control.querySelector('[data-human-audio-player]');
      const empty = control.querySelector('[data-human-audio-empty]');
      const remove = control.querySelector('[data-human-audio-delete]');
      const start = control.querySelector('[data-human-audio-start]');
      const heading = control.querySelector('.skp-human-audio__heading strong');
      if (player) { player.pause(); player.removeAttribute('src'); player.load(); player.hidden = true; }
      if (empty) empty.hidden = false;
      if (remove) remove.hidden = true;
      if (start) { start.disabled = false; start.textContent = '● 开始真人录制'; }
      if (heading) heading.textContent = selector.options[selector.selectedIndex].textContent;
      control.dataset.humanAudioId = recordingId(course.dataset.humanAudioTopic, sectionIndex);
      control.dataset.humanAudioLoaded = 'false';
      control.setAttribute('aria-label', '第 ' + (sectionIndex + 1) + ' 节真人讲解音频');
      loadRecording(control);
      return;
    }
    const upload = event.target.closest('[data-human-audio-upload]');
    if (!upload) return;
    const control = upload.closest('[data-human-audio-id]');
    if (!control) return;
    uploadRecording(control, upload.files && upload.files[0])
      .then(() => { upload.value = ''; })
      .catch(error => {
        status(control, error.message, 'error');
        upload.value = '';
      });
  }

  if (root.document) {
    root.document.addEventListener('click', onClick);
    root.document.addEventListener('change', onChange);
    root.addEventListener('pagehide', () => {
      activeRecorders.forEach(state => {
        try {
          if (state.recorder && state.recorder.state !== 'inactive') state.recorder.stop();
        } catch (_) {}
        state.stream.getTracks().forEach(track => track.stop());
        mediaStates.delete(state.control);
      });
      activeRecorders.clear();
      root.document.querySelectorAll('[data-human-audio-id]').forEach(revokeAudioUrl);
    });
  }

  root.PennyScienceHumanAudio = Object.freeze({
    version: '1.0.0',
    render,
    renderCourse,
    mount,
    recordingId,
    limits: Object.freeze({ maxFileBytes: MAX_FILE_BYTES, storage: 'IndexedDB only' })
  });
})(window);
