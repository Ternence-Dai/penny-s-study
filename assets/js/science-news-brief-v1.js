/* Penny Science News Brief v1.
 * One fixed, original Mandarin documentary-style voiceover for the entire issue.
 * The audio is AI-generated, clearly identified, and never replaced by browser TTS.
 */
(function (root) {
  'use strict';

  const AUDIO_URL = 'https://resource2.heygen.ai/text_to_speech/7b4efa11f972401fa54ec42fed3069dc/8627c0edfc5946a1bc9c5e6ab2011bf4/id=8a6ea1efb8804b50b437b90af69e1181.mp3';
  const AUDIO_SECONDS = 97.54800453514733;
  const NARRATOR = Object.freeze({
    name: 'Jianguo - Smooth & Measured',
    locale: 'zh-CN',
    style: '原创纪录片式中文男声',
    disclosure: 'AI 合成的专业中文男声；不是《人与自然》主持人的原声或声音克隆。'
  });

  const ITEMS = Object.freeze([
    Object.freeze({
      id: 'n20261205-tianwen2',
      cat: '深空探索',
      publishedAt: '2026-12-05',
      eventDate: '2026-12-05',
      sourcePublishedAt: '2026-12-05',
      sourceName: '国家航天局',
      sourceUrl: 'https://www.cnsa.gov.cn/n6758823/n6758838/c10820602/content.html',
      title: '天问二号首次成功开展小行星采样',
      summary: '探测器在距离小行星约 30 米处自主导航、匹配转动姿态，并完成首次接触采样。',
      body: [
        '国家航天局公布，天问二号探测器于 2026 年 12 月 5 日对近地小行星 2016 HO3 实施首次采样并成功获取样品。',
        '当天上午，探测器在距离小行星约 30 米的高度，通过自主导航与控制完成速度、姿态匹配和采样区对准，随后下降接触采样区域，使用激励采样装置获取样品并顺利复飞。',
        '2016 HO3 转动特性复杂，是极具挑战的小天体采样目标。任务团队此前通过多高度飞行控制和采样策略验证，为这次操作做了准备。',
        '国家航天局表示，探测器将在确保安全的前提下继续开展采样和科学探测，并计划于 2027 年 4 月启程返回地球。'
      ].join('\n\n'),
      sourceNote: '国家航天局官方任务消息；任务发生日期与消息发布日期均为 2026-12-05。'
    }),
    Object.freeze({
      id: 'n20261210-bepicolombo',
      cat: '行星探测',
      publishedAt: '2026-12-10',
      eventDate: '2026-12-09',
      sourcePublishedAt: '2026-12-10',
      sourceName: '欧洲空间局 ESA',
      sourceUrl: 'https://www.esa.int/articles/about-us/directorates/science/bepicolombo/arrival-bepicolombo-becomes-first-two-spacecraft-mission-at-mercury',
      title: '贝皮科伦坡任务两艘科学轨道器在水星附近分离',
      summary: 'ESA 的 MPO 与 JAXA 的 Mio 在 12 月 9 日夜间分离，开启各自的独立运行阶段。',
      body: [
        '欧洲空间局公布，ESA 与日本宇宙航空研究开发机构联合执行的贝皮科伦坡任务，在 2026 年 12 月 9 日夜间完成两艘科学轨道器分离。',
        '欧洲的水星行星轨道器 MPO 与日本的水星磁层轨道器 Mio 于欧洲中部时间 23 时 47 分分离。之后，地面团队陆续接收到速度变化的多普勒信号，以及来自探测器的通信信号。',
        '两艘探测器此后将分别开展状态检查和轨道调整，为不同科学观测任务做准备。MPO 将研究水星内部、表面与稀薄外逸层，Mio 则重点研究水星磁场及其与太阳风的相互作用。',
        '这次分离是任务的重要节点，但不等于全部科学观测已经开始；探测器还需完成后续状态确认和轨道操作。'
      ].join('\n\n'),
      sourceNote: 'ESA 官方任务公告；分离发生于 2026-12-09，文章发布日期为 2026-12-10。'
    }),
    Object.freeze({
      id: 'n20261208-roman',
      cat: '空间望远镜',
      publishedAt: '2026-12-08',
      eventDate: '2026-12-07',
      sourcePublishedAt: '2026-12-08',
      sourceName: '欧洲空间局 ESA',
      sourceUrl: 'https://www.esa.int/articles/about-us/directorates/science/first-images-from-roman-space-telescope-unveiled',
      title: '罗曼空间望远镜首批影像揭示大视场巡天能力',
      summary: '首批影像展示高分辨率、大范围快速巡天能力，其中一幅图像包含超过百亿像素。',
      body: [
        '欧洲空间局于 2026 年 12 月 8 日介绍了 NASA 主导的南希·格雷斯·罗曼空间望远镜首批科学影像。首批七组新视图展示了望远镜在高分辨率、大范围快速巡天方面的能力。',
        '其中部分图像包含超过百亿像素，能够在同一幅观测图中呈现更广阔的宇宙环境与丰富细节。',
        '罗曼望远镜将用于研究暗能量、暗物质、星系演化和系外行星等课题。其日冕仪技术也将为未来直接成像系外行星的方法提供验证。',
        '这些首批影像既是仪器能力展示，也是未来大规模巡天科学工作的起点。'
      ].join('\n\n'),
      sourceNote: 'ESA 官方首批影像发布说明；影像于 2026-12-07 公布，文章发布日期为 2026-12-08。'
    })
  ]);

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function categories() {
    return ['全部'].concat(Array.from(new Set(ITEMS.map(item => item.cat))));
  }

  function renderPlayer() {
    return '<section class="science-news-player" aria-label="本期科学新闻播报">' +
      '<div class="science-news-player__masthead"><span class="science-news-player__live">PENNY SCIENCE RADIO</span>' +
      '<span class="science-news-player__duration">本期约 01:38</span></div>' +
      '<div class="science-news-player__title-row"><div><strong>今日天文科学简报</strong>' +
      '<small>2026 年 12 月 17 日 · 三条近期科学消息</small></div><span class="science-news-player__voice">中文纪录片式男声</span></div>' +
      '<audio data-news-digest-player controls preload="none" src="' + AUDIO_URL +
      '" aria-label="今日天文科学简报，固定中文播音音轨"></audio>' +
      '<p class="science-news-player__status" data-news-player-status aria-live="polite">音频就绪 · 点击播放</p>' +
      '<div class="science-news-player__controls"><button type="button" data-news-play>▶ 播放本期播报</button>' +
      '<button type="button" data-news-pause>暂停</button>' +
      '<label>语速 <select data-news-rate aria-label="播报语速"><option value="0.85">0.85×</option>' +
      '<option value="0.92" selected>0.92×</option><option value="1">1.0×</option><option value="1.08">1.08×</option></select></label>' +
      '</div><p class="science-news-player__disclosure">' + escapeHtml(NARRATOR.disclosure) +
      ' 音频需要联网播放；文字新闻与原始来源仍可离线阅读。</p></section>';
  }

  function renderPage(filter) {
    const selected = filter || '全部';
    const rows = selected === '全部' ? ITEMS : ITEMS.filter(item => item.cat === selected);
    return '<div class="science-news-page"><header class="science-news-header">' +
      '<span class="science-news-kicker">SCIENCE / SPACE / RESEARCH</span>' +
      '<h2>天文科学读报</h2><p>把原始科研消息讲清楚：发生了什么、为什么重要、证据来自哪里。</p>' +
      '<div class="science-news-header__meta"><span>本期 3 条精选</span><span>原始来源直达</span><span>语音固定同一播音声线</span></div></header>' +
      renderPlayer() +
      '<nav class="science-news-filters" aria-label="按主题筛选">' +
      categories().map(cat => '<button type="button" class="filter-item ' +
        (selected === cat ? 'active' : '') + '" onclick="setNewsFilter(\'' + escapeHtml(cat) +
        '\')">' + escapeHtml(cat) + '</button>').join('') + '</nav>' +
      '<section class="science-news-list" aria-label="本期新闻">' +
      rows.map(item => '<article class="science-news-card" data-news-id="' + item.id + '">' +
        '<div class="science-news-card__meta"><span>' + escapeHtml(item.cat) + '</span>' +
        '<time datetime="' + item.publishedAt + '">发布 ' + item.publishedAt + '</time></div>' +
        '<h3>' + escapeHtml(item.title) + '</h3><p>' + escapeHtml(item.summary) + '</p>' +
        '<div class="science-news-card__source"><span>来源：' + escapeHtml(item.sourceName) + '</span>' +
        '<span>' + escapeHtml(item.sourcePublishedAt) + '</span></div>' +
        '<div class="science-news-card__actions"><button type="button" onclick="showNewsDetail(\'' +
        item.id + '\')">阅读全文 ↗</button><a href="' + escapeHtml(item.sourceUrl) +
        '" target="_blank" rel="noopener noreferrer">原始来源 ↗</a></div></article>').join('') +
      '</section><p class="science-news-footnote">新闻以机构原始发布为准；发布日期与事件发生日期分别标注。内容用于科学学习，不替代原始任务公告。</p></div>';
  }

  function renderDetail(id) {
    const item = ITEMS.find(row => row.id === id);
    if (!item) return '<p class="science-news-empty">未找到这条读报内容。</p>';
    return '<article class="science-news-detail"><div class="science-news-detail__meta">' +
      '<span>' + escapeHtml(item.cat) + '</span><time datetime="' + item.publishedAt +
      '">发布 ' + item.publishedAt + '</time></div><h2>' + escapeHtml(item.title) +
      '</h2><p class="science-news-detail__summary">' + escapeHtml(item.summary) + '</p>' +
      item.body.split('\n\n').map(paragraph => '<p>' + escapeHtml(paragraph) + '</p>').join('') +
      '<div class="science-news-detail__provenance"><strong>来源与时间</strong><span>来源：' +
      escapeHtml(item.sourceName) + '</span><span>事件日期：' + item.eventDate +
      '</span><span>来源发布日期：' + item.sourcePublishedAt + '</span><small>' +
      escapeHtml(item.sourceNote) + '</small><a href="' + escapeHtml(item.sourceUrl) +
      '" target="_blank" rel="noopener noreferrer">打开原始机构公告 ↗</a></div>' +
      renderPlayer() + '<button type="button" class="science-news-detail__back" onclick="go(\'news\')">返回读报列表</button></article>';
  }

  function getPlayer() {
    return root.document && root.document.querySelector('[data-news-digest-player]');
  }

  function playIssue() {
    const audio = getPlayer();
    if (!audio) return false;
    audio.playbackRate = Number((root.document.querySelector('[data-news-rate]') || {}).value || 0.92);
    const result = audio.play();
    if (result && typeof result.catch === 'function') {
      result.catch(() => {
        const status = root.document.querySelector('[data-news-player-status]');
        if (status) status.textContent = '音频无法播放，请检查网络或浏览器媒体权限。';
      });
    }
    return true;
  }

  function pauseIssue() {
    const audio = getPlayer();
    if (!audio) return false;
    audio.pause();
    return true;
  }

  function setRate(value) {
    const audio = getPlayer();
    const rate = Math.min(1.25, Math.max(0.75, Number(value) || 0.92));
    if (audio) audio.playbackRate = rate;
    return rate;
  }

  function setVolume(value) {
    const audio = getPlayer();
    const volume = Math.max(0, Math.min(1, Number(value) || 0));
    if (audio) audio.volume = volume;
    return volume;
  }

  function bind() {
    if (!root.document || root.document.documentElement.dataset.scienceNewsBriefBound) return;
    root.document.documentElement.dataset.scienceNewsBriefBound = 'true';
    root.document.addEventListener('click', event => {
      if (event.target.closest('[data-news-play]')) playIssue();
      if (event.target.closest('[data-news-pause]')) pauseIssue();
    });
    root.document.addEventListener('change', event => {
      if (event.target.matches('[data-news-rate]')) setRate(event.target.value);
    });
    root.document.addEventListener('play', event => {
      if (event.target.matches('[data-news-digest-player]')) {
        const status = root.document.querySelector('[data-news-player-status]');
        if (status) status.textContent = '正在播报本期简报';
      }
    }, true);
    root.document.addEventListener('ended', event => {
      if (event.target.matches('[data-news-digest-player]')) {
        const status = root.document.querySelector('[data-news-player-status]');
        if (status) status.textContent = '本期播报已结束';
      }
    }, true);
  }

  const api = Object.freeze({
    version: '1.0.0',
    items: ITEMS,
    audioUrl: AUDIO_URL,
    narrationDurationSeconds: AUDIO_SECONDS,
    narrator: NARRATOR,
    categories,
    renderPlayer,
    renderPage,
    renderDetail,
    playIssue,
    pauseIssue,
    setRate,
    setVolume,
    bind
  });

  root.PennyScienceNewsBrief = api;
  root.NEWS = ITEMS;
  root.renderNews = function () {
    return renderPage(root.state && root.state.newsFilter || '全部');
  };
  root.showNewsDetail = function (id) {
    const view = root.document && root.document.getElementById('view');
    if (!view) return;
    view.innerHTML = renderDetail(id);
    const title = root.document.getElementById('navTitle');
    if (title) title.textContent = '科学读报';
    const back = root.document.getElementById('backBtn');
    if (back) back.classList.remove('hidden');
    const tabs = root.document.getElementById('tabbar');
    if (tabs) tabs.classList.add('hidden');
    root.scrollTo(0, 0);
  };

  if (root.Reader) {
    root.Reader.init = function () {};
    root.Reader.read = playIssue;
    root.Reader.toggle = function () {
      const audio = getPlayer();
      if (audio && !audio.paused) pauseIssue();
      else playIssue();
    };
    root.Reader.stop = pauseIssue;
    root.Reader.prev = function () {
      const audio = getPlayer();
      if (audio) audio.currentTime = Math.max(0, audio.currentTime - 10);
    };
    root.Reader.next = function () {
      const audio = getPlayer();
      if (audio) audio.currentTime = Math.min(audio.duration || Infinity, audio.currentTime + 10);
    };
  }
  bind();
})(window);
