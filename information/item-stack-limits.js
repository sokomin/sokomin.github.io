'use strict';

const filter = document.querySelector('#stack-filter');
const category = document.querySelector('#stack-category');
const showAll = document.querySelector('#stack-show-all');
const body = document.querySelector('#table10 tbody');
const status = document.querySelector('#stack-status');
const retry = document.querySelector('#stack-retry');
const scriptUrl = new URL(document.currentScript.src);
const dataUrl = new URL('item-stack-limits-data.js', scriptUrl);
dataUrl.search = scriptUrl.search;
const iconBase = new URL('../item/design/image/item/', scriptUrl);
const initialRows = [...body.querySelectorAll('.stack-row')];

let records = initialRows.map((row) => ({
    row,
    name: normalize(row.querySelector('.stack-name').firstChild.textContent),
    group: row.cells[1].textContent,
}));
let loading = false;
let loaded = false;

function isRecord(row) {
    return Array.isArray(row) && row.length === 5
        && row.slice(0, 3).every((value) => typeof value === 'string')
        && Number.isInteger(row[3]) && row[3] > 1
        && typeof row[4] === 'string' && /^[0-9]{4,5}$/.test(row[4]);
}

function normalize(value) {
    return value.normalize('NFKC').toLocaleLowerCase('ja').replace(/[ァ-ヶ]/g, (char) =>
        String.fromCharCode(char.charCodeAt(0) - 0x60)).replace(/\s+/g, '');
}

function makeRow([name, group, variant, limit, icon]) {
    const row = document.createElement('tr');
    row.className = 'stack-row';
    const label = row.insertCell();
    const image = document.createElement('img');
    image.src = new URL('iconItem_' + icon + '.png', iconBase);
    image.width = 24;
    image.height = 24;
    image.loading = 'lazy';
    image.alt = '';
    const text = document.createElement('span');
    text.textContent = name;
    text.className = 'stack-name';
    label.append(image, text);
    if (variant) {
        const detail = document.createElement('small');
        detail.textContent = variant;
        text.append(detail);
    }
    row.insertCell().textContent = group;
    row.insertCell().textContent = limit.toLocaleString('ja-JP') + '個';
    return row;
}

function readList() {
    if (loaded || loading) return;
    loading = true;
    retry.hidden = true;
    status.textContent = '読み込み中…';
    const script = document.createElement('script');
    script.src = dataUrl;
    const finish = () => {
        loading = false;
        script.remove();
        const data = window.itemStackLimits;
        delete window.itemStackLimits;
        if (!Array.isArray(data) || !data.length || !data.every(isRecord)) {
            status.textContent = '一覧を読み込めませんでした。';
            retry.hidden = false;
            return;
        }
        const fragment = document.createDocumentFragment();
        records = data.map((record) => {
            const row = makeRow(record);
            fragment.append(row);
            return { row, name: normalize(record[0]), group: record[1] };
        });
        loaded = true;
        render();
        initialRows.forEach((row) => row.remove());
        body.append(fragment);
    };
    script.addEventListener('load', finish, { once: true });
    script.addEventListener('error', finish, { once: true });
    document.head.append(script);
}

function render() {
    const query = normalize(filter.value);
    const group = category.value;
    let matches = 0;
    for (const entry of records) {
        const visible = (!group || entry.group === group) && entry.name.includes(query);
        if (entry.row.hidden === visible) entry.row.hidden = !visible;
        if (visible) matches++;
    }
    if (loaded) status.textContent = matches ? '' : '該当するアイテムはありません。';
}

filter.addEventListener('input', (event) => {
    if (!event.isComposing) render();
});
filter.addEventListener('compositionend', render);
category.addEventListener('change', render);
showAll.addEventListener('click', () => {
    filter.value = '';
    category.value = '';
    render();
    filter.focus();
});
retry.addEventListener('click', readList);

render();
readList();

document.querySelector('#search-field')?.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.isComposing) return;
    const query = event.currentTarget.value.trim();
    if (query) location.href = 'https://www.google.com/search?q='
        + encodeURIComponent('site:sokomin.github.io ' + query);
});
