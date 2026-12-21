function createCostumeViewer(root, costumeCatalog, onCommit) {
  'use strict';
  const site = 'https://sokomin.github.io/';
  const $ = id => root.getElementById(id);
  const job = $('job');
  const color = $('color');
  const portrait = $('portrait');
  const saved = new Map();
  let current, choice, view, hovering, media, loading, delay;

  function normal(year = Object.keys(current.normal).at(-1)) {
    return { year, index: -1, stage: 0, color: 0 };
  }

  function images(stage, index) {
    if (stage.still) return { front: stage.still[0], back: stage.still[1] };
    const stem = stage.base +
      (index ? '_pal' + String(index).padStart(2, '0') : '');
    return {
      front: stem + '.png',
      back: !stage.back || stage.back.includes(index) ? stem + '_back.png' : null,
      gif: stem + '_idle.gif'
    };
  }

  function url(path) {
    return new URL(path, site).href;
  }

  function press(button, active) {
    button.setAttribute('aria-pressed', String(active));
  }

  function show(next, retry = false) {
    view = next;
    const displayed = hovering && view === 'front' && media.back ? 'back' : view;
    for (const button of $('views').children) {
      const key = button.dataset.view;
      button.hidden = !media[key];
      press(button, key === displayed);
    }
    portrait.disabled = !media.gif;
    portrait.setAttribute('aria-label', !media.gif ? $('name').textContent :
      view === 'gif' ? '正面に戻る' : 'モーションを表示');
    const src = url(media[displayed]);
    if (!retry && loading?.src === src) return;
    clearTimeout(delay);
    $('notice').textContent = '';
    $('retry').hidden = true;
    portrait.replaceChildren();
    const image = new Image();
    loading = image;
    const alignment = current.normal[choice.year] || current.items[choice.index].stages[choice.stage];
    const offset = displayed === 'front' ? alignment.front : displayed === 'back' ? alignment.rear : 0;
    image.style.transform = 'translateX(' + (offset || 0) + '%)';
    image.alt = current.job + ' ' + $('name').textContent + ' ' + $('details').textContent +
      ' ' + ({ front: '正面', back: '背面', gif: 'モーション' })[displayed];
    delay = setTimeout(() => { $('notice').textContent = '読み込み中…'; }, 240);
    image.onload = () => {
      if (loading !== image) return;
      clearTimeout(delay);
      $('notice').textContent = '';
      portrait.replaceChildren(image);
    };
    image.onerror = () => {
      if (loading !== image) return;
      clearTimeout(delay);
      $('notice').textContent = '画像を読み込めませんでした';
      $('retry').hidden = false;
    };
    image.src = src;
  }

  function describe(state) {
    const item = current.items[state.index];
    if (!item) return ['通常外見', state.year + '年版'];
    const name = item.name.split(' ／ ')[state.stage] || item.name;
    const labels = [];
    if (item.stages.length > 1) labels.push(state.stage ? '強化後' : '強化前');
    if (item.stages[state.stage].count > 1) labels.push('色 ' + (state.color + 1));
    if (!labels.length) labels.push(item.category);
    return [name, labels.join('  /  ')];
  }

  function render(next = 'front') {
    const item = current.items[choice.index];
    const stage = item?.stages[choice.stage];
    const count = stage?.count || 1;
    if (choice.color >= count) choice.color = 0;
    const base = current.normal[choice.year]?.base;
    media = stage ? images(stage, choice.color) :
      { front: base + 'front.png', back: base + 'back.png', gif: base + 'all.gif' };
    const [name, detail] = describe(choice);
    $('name').textContent = name;
    $('details').textContent = current.job + '  /  ' + detail;
    for (const button of $('years').children) press(button, button.value === choice.year);
    Array.from($('items').children).forEach((button, i) => press(button, i === choice.index));
    $('enhance').hidden = item?.stages.length !== 2;
    Array.from($('enhance').children).forEach((button, i) => press(button, i === choice.stage));
    $('palette').hidden = count === 1;
    if (color.length !== count) {
      color.replaceChildren(...Array.from({ length: count }, (_, i) => new Option(i + 1)));
    }
    color.selectedIndex = choice.color;
    const applied = saved.get(current.job);
    $('result').textContent = applied ? '決定済み　' + describe(applied).join('・') : '';
    show(media[next] ? next : 'front');
  }

  function selectJob(row) {
    current = row;
    hovering = false;
    choice = { ...(saved.get(current.job) || normal()) };
    $('years').replaceChildren(...Object.keys(current.normal).map(year => {
      const button = document.createElement('button');
      button.value = year;
      button.textContent = year + '年版';
      button.onclick = () => { choice = normal(year); render(); };
      return button;
    }));
    $('count').textContent = current.items.length + ' 着';
    $('items').replaceChildren(...current.items.map((item, index) => {
      const button = document.createElement('button');
      const icon = new Image(36, 36);
      icon.alt = '';
      const fallback = url(images(item.stages[0], 0).front);
      icon.onerror = () => {
        if (icon.src === fallback) icon.style.visibility = 'hidden';
        else icon.src = fallback;
      };
      icon.src = item.icon ? url(item.icon) : fallback;
      const label = document.createElement('span');
      const category = document.createElement('small');
      category.textContent = item.category;
      label.append(category, item.name.split(' ／ ')[0]);
      button.append(icon, label);
      button.onclick = () => {
        if (choice.index === index) return;
        choice = { index, stage: 0, color: 0 };
        render();
      };
      return button;
    }));
    render();
  }

  if (job) {
    for (const row of costumeCatalog) job.add(new Option(row.job));
    job.onchange = () => selectJob(costumeCatalog[job.selectedIndex]);
    job.onchange();
  }
  for (const button of $('views').children) button.onclick = () => show(button.dataset.view);
  Array.from($('enhance').children).forEach((button, stage) => {
    button.onclick = () => { choice.stage = stage; render(view); };
  });
  color.onchange = () => { choice.color = color.selectedIndex; render(view); };
  portrait.onpointerenter = event => {
    if (event.pointerType === 'mouse' && portrait.firstChild && media.back && view === 'front') {
      hovering = true;
      show(view);
    }
  };
  portrait.onpointerleave = () => {
    if (hovering) { hovering = false; show(view); }
  };
  portrait.onclick = () => { hovering = false; show(view === 'gif' ? 'front' : 'gif'); };
  $('retry').onclick = () => show(view, true);
  $('apply').onclick = () => {
    saved.set(current.job, { ...choice });
    render(view);
    onCommit?.(current, choice);
  };
  $('reset').onclick = () => {
    if (!onCommit) saved.delete(current.job);
    choice = normal();
    render();
  };
  return (row, applied) => {
    if (applied) saved.set(row.job, applied);
    else saved.delete(row.job);
    selectJob(row);
  };
}

createCostumeViewer(document, costumeCatalog);
