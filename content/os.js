// ==================== ARCHIVE OS ====================
// A small desktop environment for the archive: window manager, file manager,
// terminal, read-only dossier viewer. Archive copy is never modified; files are
// projected from archiveData at runtime.

(function () {
    'use strict';

    const SLUG_MAP = {
        'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e',
        'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm',
        'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u',
        'ф': 'f', 'х': 'h', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sch',
        'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya'
    };
    const TONES = ['mauve', 'peach', 'teal', 'sky', 'green', 'pink', 'yellow', 'lavender', 'maroon', 'sapphire'];

    let os = null;
    let uid = 0;

    function t() { return translations[os.lang]; }
    function esc(v) {
        return String(v).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    }
    function slug(str) {
        const out = String(str).toLowerCase().split('').map(ch => {
            if (Object.prototype.hasOwnProperty.call(SLUG_MAP, ch)) return SLUG_MAP[ch];
            if (/[a-z0-9]/.test(ch)) return ch;
            if (/[\s/\\|_.,:;'"«»]/.test(ch)) return '-';
            return '';
        }).join('');
        return out.replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 44) || 'record';
    }
    function humanSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        return (bytes / 1024).toLocaleString(os.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' KB';
    }
    function tone(tag) {
        let h = 0;
        for (const ch of String(tag || 'x')) h = (h * 31 + ch.codePointAt(0)) >>> 0;
        return TONES[h % TONES.length];
    }

    function buildFiles(lang) {
        const enc = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
        return archiveData[lang].map((entry, i) => {
            const m = /(\d{2})\/(\d{2})\/(\d{4})/.exec(entry.date || '');
            const iso = m ? `${m[3]}-${m[2]}-${m[1]}` : '9999-99-99';
            const raw = [entry.title, entry.text, entry.quote, entry.tag].join(' ');
            const bytes = enc ? enc.encode(raw).length : raw.length;
            return {
                id: 'f' + i,
                entry,
                dir: m ? m[3] : 'undated',
                iso,
                bytes,
                size: humanSize(bytes),
                name: `${m ? iso : 'undated'}_${slug(entry.title)}.md`,
                hay: raw.toLowerCase()
            };
        });
    }
    function dirs() {
        const set = [];
        os.files.forEach(f => { if (!set.includes(f.dir)) set.push(f.dir); });
        return set.sort((a, b) => a.localeCompare(b));
    }
    function dirLabel(dir) {
        if (dir === 'undated') return t().archiveUndated;
        return dir;
    }

    // ==================== WINDOW MANAGER ====================

    function shell() {
        const T = t();
        return `<div class="os" id="archiveOS">
            <div class="os-menubar">
                <span class="os-brand"><span class="os-brand-mark" aria-hidden="true">✦</span><b>CHANGE OF SCENE</b><em>L-ρ</em></span>
                <div class="os-menus">
                    <button type="button" class="os-menu-btn" data-open="files">${esc(T.osFiles)}</button>
                    <button type="button" class="os-menu-btn" data-open="terminal">${esc(T.osTerminal)}</button>
                    <button type="button" class="os-menu-btn" data-open="readme">${esc(T.osReadme)}</button>
                </div>
                <div class="os-menubar-right">
                    <span class="os-live-dot" aria-hidden="true"></span>
                    <span>${esc(T.osOnline)}</span>
                    <span class="os-menubar-sep" aria-hidden="true">·</span>
                    <span>${esc(T.osGuest)}</span>
                </div>
            </div>
            <div class="os-desk" id="osDesk">
                <div class="os-icons" role="list">
                    <button type="button" class="os-icon" data-open="files" role="listitem">
                        <span class="os-icon-glyph" aria-hidden="true">🗂</span><span class="os-icon-label">${esc(T.osFiles)}</span>
                    </button>
                    <button type="button" class="os-icon" data-open="terminal" role="listitem">
                        <span class="os-icon-glyph" aria-hidden="true">⌨</span><span class="os-icon-label">${esc(T.osTerminal)}</span>
                    </button>
                    <button type="button" class="os-icon" data-open="readme" role="listitem">
                        <span class="os-icon-glyph" aria-hidden="true">📄</span><span class="os-icon-label">${esc(T.osReadme)}</span>
                    </button>
                    <button type="button" class="os-icon" data-open="trash" role="listitem">
                        <span class="os-icon-glyph" aria-hidden="true">🗑</span><span class="os-icon-label">${esc(T.osTrash)}</span>
                    </button>
                </div>
                <div class="os-hint">${esc(T.osOpenHint)}</div>
            </div>
            <div class="os-startmenu" id="osStartMenu" hidden>
                <div class="os-startmenu-head">${esc(T.osApps)}</div>
                <button type="button" data-open="files"><span aria-hidden="true">🗂</span>${esc(T.osFiles)}</button>
                <button type="button" data-open="terminal"><span aria-hidden="true">⌨</span>${esc(T.osTerminal)}</button>
                <button type="button" data-open="readme"><span aria-hidden="true">📄</span>${esc(T.osReadme)}</button>
                <div class="os-startmenu-rule" role="presentation"></div>
                <button type="button" data-open="trash"><span aria-hidden="true">🗑</span>${esc(T.osTrash)}</button>
                <div class="os-startmenu-foot">${esc(T.osReadOnly)}</div>
            </div>
            <div class="os-taskbar">
                <button type="button" class="os-start" id="osStart" aria-expanded="false" aria-controls="osStartMenu">
                    <span aria-hidden="true">✦</span><span class="os-start-label">${esc(T.osApps)}</span>
                </button>
                <div class="os-pinned" aria-hidden="false">
                    <button type="button" class="os-pin" data-open="files" title="${esc(T.osFiles)}" aria-label="${esc(T.osFiles)}">🗂</button>
                    <button type="button" class="os-pin" data-open="terminal" title="${esc(T.osTerminal)}" aria-label="${esc(T.osTerminal)}">⌨</button>
                    <button type="button" class="os-pin" data-open="readme" title="${esc(T.osReadme)}" aria-label="${esc(T.osReadme)}">📄</button>
                </div>
                <div class="os-tasks" id="osTasks"></div>
                <div class="os-tray">
                    <span class="os-tray-vol">${esc(T.osReadOnly)}</span>
                    <span class="os-clock" id="osClock">--:--</span>
                </div>
            </div>
        </div>`;
    }

    function wireShell() {
        os.root.querySelectorAll('[data-open]').forEach(btn => {
            btn.addEventListener('click', () => {
                openApp(btn.dataset.open);
                closeStartMenu();
            });
        });
        os.startBtn = os.root.querySelector('#osStart');
        os.startMenu = os.root.querySelector('#osStartMenu');
        os.startBtn.addEventListener('click', e => {
            e.stopPropagation();
            const open = os.startMenu.hasAttribute('hidden');
            if (open) { os.startMenu.removeAttribute('hidden'); os.startBtn.setAttribute('aria-expanded', 'true'); }
            else closeStartMenu();
        });
        os.startMenu.addEventListener('click', e => e.stopPropagation());
        document.addEventListener('click', closeStartMenu);
        os.root.addEventListener('keydown', e => { if (e.key === 'Escape') closeStartMenu(); });
        os.tasks.addEventListener('click', e => {
            const btn = e.target.closest('[data-win-id]');
            if (!btn) return;
            const win = os.wins.find(w => w.id === btn.dataset.winId);
            if (!win) return;
            if (win.min) restoreWin(win);
            else if (os.active === win) minimizeWin(win);
            else focusWin(win);
        });
        os.desk.addEventListener('pointerdown', e => {
            if (e.target === os.desk || e.target.classList.contains('os-icons')) clearFocus();
        });
    }

    function closeStartMenu() {
        if (!os || !os.startMenu) return;
        os.startMenu.setAttribute('hidden', '');
        os.startBtn.setAttribute('aria-expanded', 'false');
    }

    function clearFocus() {
        os.active = null;
        os.wins.forEach(w => w.el.classList.remove('is-active'));
        os.root.querySelectorAll('.os-task.is-active').forEach(b => b.classList.remove('is-active'));
    }

    function nextRect(width, height) {
        const desk = os.desk.getBoundingClientRect();
        const narrow = desk.width < 760;
        const w = narrow ? desk.width : Math.min(width, desk.width - 32);
        const h = narrow ? desk.height : Math.min(height, desk.height - 32);
        const n = os.wins.length;
        let left;
        let top;
        if (n === 0) { left = 104; top = 30; }
        else if (n === 1 && desk.width > 1080) { left = desk.width - w - 56; top = desk.height - h - 22; }
        else { left = 118 + ((n - 1) % 5) * 26; top = 52 + ((n - 1) % 5) * 22; }
        if (!narrow) {
            left = Math.max(96, Math.min(desk.width - w - 12, left));
            top = Math.max(24, Math.min(desk.height - h - 12, top));
        }
        return { left, top, width: w, height: h, maximized: narrow };
    }

    function openApp(app, opts) {
        opts = opts || {};
        if (app === 'files' || app === 'terminal') {
            const existing = os.wins.find(w => w.app === app);
            if (existing) { if (existing.min) restoreWin(existing); focusWin(existing); return existing; }
        }
        if (app === 'viewer' && opts.file) {
            const existing = os.wins.find(w => w.app === 'viewer' && w.file && w.file.id === opts.file.id);
            if (existing) { if (existing.min) restoreWin(existing); focusWin(existing); return existing; }
        }
        if (app === 'readme') {
            const existing = os.wins.find(w => w.app === 'readme');
            if (existing) { if (existing.min) restoreWin(existing); focusWin(existing); return existing; }
        }
        if (app === 'trash') {
            const existing = os.wins.find(w => w.app === 'trash');
            if (existing) { if (existing.min) restoreWin(existing); focusWin(existing); return existing; }
        }

        const spec = windowSpec(app, opts);
        const rect = nextRect(spec.width, spec.height);
        const win = {
            id: 'w' + (++uid),
            app,
            file: opts.file || null,
            title: spec.title,
            subtitle: spec.subtitle || '',
            min: false,
            maximized: false,
            prevRect: null
        };
        const el = document.createElement('section');
        el.className = 'os-win os-win--' + app;
        el.dataset.app = app;
        el.dataset.winId = win.id;
        el.tabIndex = -1;
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-label', win.title);
        el.style.left = rect.left + 'px';
        el.style.top = rect.top + 'px';
        el.style.width = rect.width + 'px';
        el.style.height = rect.height + 'px';
        el.innerHTML = `<header class="os-win-bar">
                <span class="os-dots">
                    <button type="button" class="os-dot os-dot--close" data-dot="close" aria-label="${esc(t().osClose)}" title="${esc(t().osClose)}"></button>
                    <button type="button" class="os-dot os-dot--min" data-dot="min" aria-label="${esc(t().osMinimize)}" title="${esc(t().osMinimize)}"></button>
                    <button type="button" class="os-dot os-dot--max" data-dot="max" aria-label="${esc(t().osMaximize)}" title="${esc(t().osMaximize)}"></button>
                </span>
                <span class="os-win-title">${esc(win.title)}</span>
                <span class="os-win-sub">${esc(win.subtitle)}</span>
            </header>
            <div class="os-win-body"></div>
            <span class="os-win-grip" data-grip aria-hidden="true"></span>`;
        win.el = el;
        win.body = el.querySelector('.os-win-body');
        os.desk.appendChild(el);
        os.wins.push(win);

        el.addEventListener('pointerdown', () => focusWin(win), true);
        el.querySelectorAll('.os-dot').forEach(dot => {
            dot.addEventListener('pointerdown', e => e.stopPropagation());
            dot.addEventListener('click', e => {
                e.stopPropagation();
                if (dot.dataset.dot === 'close') closeWin(win);
                else if (dot.dataset.dot === 'min') minimizeWin(win);
                else toggleMax(win);
            });
        });
        const bar = el.querySelector('.os-win-bar');
        bar.addEventListener('pointerdown', e => startDrag(e, win));
        bar.addEventListener('dblclick', e => { if (!e.target.closest('.os-dot')) toggleMax(win); });
        el.querySelector('[data-grip]').addEventListener('pointerdown', e => startResize(e, win));
        el.addEventListener('keydown', e => {
            if (e.key === 'Escape' && win.app !== 'terminal') { e.preventDefault(); closeWin(win); }
        });

        mountApp(win);
        if (rect.maximized) toggleMax(win, true);
        focusWin(win);
        syncTasks();
        return win;
    }

    function windowSpec(app, opts) {
        const T = t();
        if (app === 'files') return { title: T.osFiles + ' — /archive', subtitle: T.osReadOnly, width: 966, height: 566 };
        if (app === 'terminal') return { title: T.osTerminal, subtitle: 'guest@change-of-scene', width: 690, height: 410 };
        if (app === 'readme') return { title: T.osReadmeTitle, subtitle: 'archive_root', width: 560, height: 470 };
        if (app === 'trash') return { title: T.osTrashTitle, subtitle: T.osReadOnly, width: 360, height: 210 };
        if (app === 'viewer') return { title: opts.file ? opts.file.name : 'file', subtitle: '/archive/' + (opts.file ? opts.file.dir : ''), width: 620, height: 540 };
        return { title: app, width: 520, height: 380 };
    }

    function mountApp(win) {
        if (win.app === 'files') mountFiles(win);
        else if (win.app === 'terminal') mountTerminal(win);
        else if (win.app === 'viewer') mountViewer(win);
        else if (win.app === 'readme') mountReadme(win);
        else if (win.app === 'trash') mountTrash(win);
    }

    function focusWin(win) {
        if (!win || win.min) return;
        os.active = win;
        os.wins.forEach(w => w.el.classList.toggle('is-active', w === win));
        win.el.style.zIndex = ++os.z;
        syncTasks();
    }

    function minimizeWin(win) {
        win.min = true;
        win.el.hidden = true;
        if (os.active === win) clearFocus();
        syncTasks();
    }
    function restoreWin(win) {
        win.min = false;
        win.el.hidden = false;
        focusWin(win);
    }

    function closeWin(win) {
        win.el.remove();
        win.closed = true;
        os.wins = os.wins.filter(w => w !== win);
        if (os.active === win) clearFocus();
        syncTasks();
    }

    function toggleMax(win, force) {
        if (win.maximized && !force) {
            win.maximized = false;
            const r = win.prevRect || { left: 40, top: 30, width: 700, height: 460 };
            win.el.classList.remove('is-max');
            win.el.style.left = r.left + 'px';
            win.el.style.top = r.top + 'px';
            win.el.style.width = r.width + 'px';
            win.el.style.height = r.height + 'px';
        } else {
            win.prevRect = {
                left: parseInt(win.el.style.left, 10) || 0,
                top: parseInt(win.el.style.top, 10) || 0,
                width: win.el.offsetWidth,
                height: win.el.offsetHeight
            };
            win.maximized = true;
            win.el.classList.add('is-max');
            win.el.style.left = '0px';
            win.el.style.top = '0px';
            win.el.style.width = 'auto';
            win.el.style.height = 'auto';
        }
        win.el.classList.toggle('is-max', win.maximized);
    }

    function startDrag(e, win) {
        if (e.button !== 0 || e.target.closest('.os-dot') || win.maximized) return;
        const desk = os.desk.getBoundingClientRect();
        const rect = win.el.getBoundingClientRect();
        const dx = e.clientX - rect.left;
        const dy = e.clientY - rect.top;
        win.el.classList.add('is-dragging');
        const move = ev => {
            let x = ev.clientX - desk.left - dx;
            let y = ev.clientY - desk.top - dy;
            x = Math.max(-(rect.width - 120), Math.min(desk.width - 120, x));
            y = Math.max(0, Math.min(desk.height - 42, y));
            win.el.style.left = x + 'px';
            win.el.style.top = y + 'px';
        };
        const up = () => {
            win.el.classList.remove('is-dragging');
            document.removeEventListener('pointermove', move);
            document.removeEventListener('pointerup', up);
        };
        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', up);
        e.preventDefault();
    }

    function startResize(e, win) {
        if (e.button !== 0 || win.maximized) return;
        const desk = os.desk.getBoundingClientRect();
        const rect = win.el.getBoundingClientRect();
        const start = { x: e.clientX, y: e.clientY, w: rect.width, h: rect.height };
        const move = ev => {
            const w = Math.max(340, Math.min(desk.width - (rect.left - desk.left) - 4, start.w + ev.clientX - start.x));
            const h = Math.max(220, Math.min(desk.height - (rect.top - desk.top) - 4, start.h + ev.clientY - start.y));
            win.el.style.width = w + 'px';
            win.el.style.height = h + 'px';
        };
        const up = () => {
            document.removeEventListener('pointermove', move);
            document.removeEventListener('pointerup', up);
        };
        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', up);
        e.preventDefault();
        e.stopPropagation();
    }

    function syncTasks() {
        os.root.querySelectorAll('.os-icon[data-open]').forEach(icon => {
            const app = icon.dataset.open;
            const running = os.wins.some(w => w.app === app);
            icon.classList.toggle('is-running', running);
        });
        os.tasks.innerHTML = os.wins.map(w => {
            const icon = w.app === 'files' ? '🗂' : w.app === 'terminal' ? '▚' : w.app === 'viewer' ? '▤' : w.app === 'trash' ? '⌫' : '▤';
            return `<button type="button" class="os-task${w === os.active ? ' is-active' : ''}${w.min ? ' is-min' : ''}" data-win-id="${w.id}" title="${esc(w.title)}">
                <span aria-hidden="true">${icon}</span><span class="os-task-label">${esc(w.title)}</span>
            </button>`;
        }).join('');
    }

    // ==================== FILE MANAGER ====================

    function winFiles() { return os.wins.find(w => w.app === 'files'); }

    function mountFiles(win) {
        const T = t();
        win.state = { dir: 'all', query: '', sortKey: 'date', sortDir: 1, selected: null };
        win.body.innerHTML = `<div class="os-fm">
            <div class="os-fm-bar">
                <div class="os-fm-path" data-path></div>
                <label class="os-fm-search">
                    <span class="os-fm-search-icon" aria-hidden="true">⌕</span>
                    <input type="search" data-search placeholder="${esc(T.archiveSearchPlaceholder)}" aria-label="${esc(T.archiveSearchPlaceholder)}" autocomplete="off" spellcheck="false">
                </label>
            </div>
            <div class="os-fm-main">
                <nav class="os-fm-side" data-side aria-label="${esc(T.archiveFolders)}"></nav>
                <div class="os-fm-listwrap">
                    <div class="os-fm-head" data-head role="row"></div>
                    <div class="os-fm-list" data-list role="listbox" tabindex="0" aria-label="${esc(T.archiveAllFiles)}"></div>
                </div>
            </div>
            <div class="os-fm-status"><span data-count></span><span data-sel></span></div>
        </div>`;

        const st = win.state;
        const q = sel => win.body.querySelector(sel);
        const search = q('[data-search]');
        const list = q('[data-list]');

        win.renderSide = () => {
            const counts = {};
            os.files.forEach(f => { counts[f.dir] = (counts[f.dir] || 0) + 1; });
            const node = (kind, value, label, count) => {
                const active = st.dir === kind + (value ? ':' + value : '');
                return `<button type="button" class="os-side-node${active ? ' is-active' : ''}" data-dir="${kind}${value ? ':' + esc(value) : ''}" aria-pressed="${active}">
                    <span class="os-side-glyph" aria-hidden="true">${kind === 'all' ? '🗂' : kind === 'tag' ? '🏷' : '📁'}</span>
                    <span class="os-side-label">${esc(label)}</span>
                    <span class="os-side-count">${count}</span>
                </button>`;
            };
            const tags = {};
            os.files.forEach(f => { if (f.entry.tag) tags[f.entry.tag] = (tags[f.entry.tag] || 0) + 1; });
            q('[data-side]').innerHTML =
                `<div class="os-side-head">${esc(T.archiveFolders)}</div>` +
                node('all', '', T.archiveAllFiles, os.files.length) +
                dirs().map(d => node('dir', d, dirLabel(d), counts[d])).join('') +
                `<div class="os-side-head">${esc(T.archiveTags)}</div>` +
                Object.keys(tags).sort((a, b) => a.localeCompare(b)).map(tag => node('tag', tag, tag, tags[tag])).join('');
        };

        win.visible = () => {
            const query = st.query.trim().toLowerCase();
            let rows = os.files.slice();
            if (st.dir.startsWith('dir:')) {
                const d = st.dir.slice(4);
                rows = rows.filter(f => f.dir === d);
            } else if (st.dir.startsWith('tag:')) {
                const tag = st.dir.slice(4);
                rows = rows.filter(f => f.entry.tag === tag);
            }
            if (query) rows = rows.filter(f => f.hay.includes(query) || f.name.includes(query));
            const key = st.sortKey;
            const get = key === 'name' ? f => f.name : key === 'size' ? f => String(f.bytes).padStart(9, '0') : f => f.iso;
            rows.sort((a, b) => (get(a) === get(b) ? (a.iso < b.iso ? -1 : 1) : (get(a) > get(b) ? 1 : -1) * st.sortDir));
            return rows;
        };

        win.renderHead = () => {
            const col = (key, label, cls) => {
                const on = st.sortKey === key;
                return `<button type="button" role="columnheader" class="os-fm-col ${cls}" data-sort="${key}" aria-sort="${on ? (st.sortDir > 0 ? 'ascending' : 'descending') : 'none'}">${esc(label)}<i aria-hidden="true">${on ? (st.sortDir > 0 ? '▲' : '▼') : ''}</i></button>`;
            };
            q('[data-head]').innerHTML = col('name', T.archiveColName, 'os-fm-c-name') + col('date', T.archiveColDate, 'os-fm-c-date') + col('size', T.archiveColSize, 'os-fm-c-size');
        };

        win.renderList = () => {
            const rows = win.visible();
            if (!rows.some(r => r.id === st.selected)) st.selected = rows.length ? rows[0].id : null;
            q('[data-list]').innerHTML = rows.length ? rows.map(f => {
                const tc = `--tc:var(--ctp-${tone(f.entry.tag)})`;
                return `<div class="os-fm-row${f.id === st.selected ? ' is-selected' : ''}" data-id="${f.id}" role="option" aria-selected="${f.id === st.selected}" title="${esc(f.entry.title)}">
                    <span class="os-fm-name"><i class="os-fm-dot" style="${tc}" aria-hidden="true"></i><span class="os-fm-file">${esc(f.name)}</span></span>
                    <span class="os-fm-date">${esc(f.entry.date)}</span>
                    <span class="os-fm-size">${f.size}</span>
                </div>`;
            }).join('') : `<div class="os-fm-empty">${esc(T.archiveEmpty)}</div>`;

            const label = st.dir === 'all' ? T.archiveAllFiles
                : st.dir.startsWith('dir:') ? dirLabel(st.dir.slice(4))
                : st.dir.slice(4);
            const crumbs = [`<button type="button" class="os-fm-crumb" data-crumb="all">${esc(T.osVolume)}</button>`, `<span class="os-fm-crumb is-current">${esc(label)}</span>`];
            if (st.query.trim()) crumbs.push(`<span class="os-fm-crumb">“${esc(st.query.trim())}”</span>`);
            q('[data-path]').innerHTML = crumbs.join('<span class="os-fm-sep" aria-hidden="true">›</span>');
            win.updateStatus();
        };

        // Updating the status line and the selection classes separately keeps the
        // row nodes alive between clicks — replacing the list on every click would
        // break native double-click detection.
        win.updateStatus = () => {
            const rows = win.visible();
            q('[data-count]').textContent = `${T.archiveStatusFiles}: ${rows.length === os.files.length ? rows.length : rows.length + ' / ' + os.files.length}`;
            const cur = rows.find(r => r.id === st.selected);
            q('[data-sel]').textContent = cur
                ? `${cur.entry.tag || '—'} · ${cur.size}`
                : `0 ${T.archiveSelectedShort}`;
            list.setAttribute('aria-activedescendant', st.selected || '');
        };

        win.applySelection = () => {
            list.querySelectorAll('.os-fm-row').forEach(r => {
                const on = r.dataset.id === st.selected;
                r.classList.toggle('is-selected', on);
                r.setAttribute('aria-selected', String(on));
            });
            win.updateStatus();
        };

        win.renderAll = () => { win.renderSide(); win.renderHead(); win.renderList(); };

        win.body.addEventListener('click', e => {
            const side = e.target.closest('[data-dir]');
            if (side) { st.dir = side.dataset.dir; st.selected = null; win.renderAll(); return; }
            const crumb = e.target.closest('[data-crumb]');
            if (crumb) { st.dir = 'all'; st.query = ''; search.value = ''; st.selected = null; win.renderAll(); return; }
            const sort = e.target.closest('[data-sort]');
            if (sort) {
                const key = sort.dataset.sort;
                if (st.sortKey === key) st.sortDir *= -1;
                else { st.sortKey = key; st.sortDir = key === 'size' ? -1 : 1; }
                win.renderHead(); win.renderList(); return;
            }
            const row = e.target.closest('.os-fm-row');
            if (row) {
                const id = row.dataset.id;
                const now = Date.now();
                const isDouble = win.lastClick && win.lastClick.id === id && (now - win.lastClick.t) < 450;
                win.lastClick = isDouble ? null : { id, t: now };
                st.selected = id;
                win.applySelection();
                list.focus({ preventScroll: true });
                if (isDouble || window.matchMedia('(hover: none)').matches) openFile(id);
            }
        });
        search.addEventListener('input', () => { st.query = search.value; win.renderList(); });
        search.addEventListener('keydown', e => {
            if (e.key === 'Escape') { search.value = ''; st.query = ''; win.renderList(); }
            else if (e.key === 'Enter') { if (st.selected) openFile(st.selected); }
        });
        list.addEventListener('keydown', e => {
            const rows = [...list.querySelectorAll('.os-fm-row')].map(r => r.dataset.id);
            if (!rows.length) return;
            let i = rows.indexOf(st.selected);
            if (e.key === 'ArrowDown') { e.preventDefault(); i = Math.min(rows.length - 1, i + 1); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); i = Math.max(0, i - 1); }
            else if (e.key === 'Home') { e.preventDefault(); i = 0; }
            else if (e.key === 'End') { e.preventDefault(); i = rows.length - 1; }
            else if (e.key === 'Enter') { e.preventDefault(); if (st.selected) openFile(st.selected); return; }
            else return;
            st.selected = rows[i];
            win.applySelection();
            const el = list.querySelector('.os-fm-row.is-selected');
            if (el) el.scrollIntoView({ block: 'nearest' });
        });

        win.renderAll();
    }

    function openFile(id) {
        const file = os.files.find(f => f.id === id);
        if (file) openApp('viewer', { file });
    }

    // ==================== VIEWER ====================

    function mountViewer(win) {
        const f = win.file;
        if (!f) return;
        const T = t();
        win.body.innerHTML = `<article class="os-view">
            <div class="os-view-meta">
                <span>${esc(f.entry.date)}</span>
                ${f.entry.tag ? `<span class="os-tag" style="--tc:var(--ctp-${tone(f.entry.tag)})">${esc(f.entry.tag)}</span>` : ''}
                <span class="os-view-size">${f.size}</span>
            </div>
            <h3 class="os-view-title">${esc(f.entry.title)}</h3>
            <p class="os-view-text">${esc(f.entry.text)}</p>
            ${f.entry.quote ? `<blockquote class="os-view-quote">${esc(f.entry.quote)}</blockquote>` : ''}
            <div class="os-view-foot">archive://${esc(f.dir)}/${esc(f.name)} · ${esc(T.archiveStatusReadOnly)}</div>
        </article>`;
    }

    function mountReadme(win) {
        win.body.innerHTML = `<article class="os-view os-view--readme">
            <pre class="os-readme">${esc(t().osReadmeText.join('\n'))}</pre>
            <div class="os-view-foot">/readme.txt · ${esc(t().archiveStatusReadOnly)}</div>
        </article>`;
    }

    function mountTrash(win) {
        win.body.innerHTML = `<div class="os-trash">
            <div class="os-trash-glyph" aria-hidden="true">⌫</div>
            <p>${esc(t().osTrashText).replace('\n', '<br>')}</p>
        </div>`;
    }

    // ==================== TERMINAL ====================

    function pathStr(cwd) { return '/' + cwd.join('/'); }
    function isDir(segs) {
        if (segs.length === 0) return true;
        if (segs.length === 1) return segs[0] === 'archive';
        if (segs.length === 2) return segs[0] === 'archive' && dirs().includes(segs[1]);
        return false;
    }
    function filesIn(segs) {
        if (segs.length === 2 && segs[0] === 'archive') return os.files.filter(f => f.dir === segs[1]);
        return [];
    }
    function resolveTarget(cwd, arg) {
        if (!arg) return { segs: cwd.slice() };
        const segs = arg.startsWith('/') ? [] : cwd.slice();
        for (const part of arg.split('/')) {
            if (!part || part === '.') continue;
            if (part === '..') { segs.pop(); continue; }
            const cand = segs.concat(part);
            if (isDir(cand)) { segs.length = 0; segs.push(...cand); continue; }
            return { missing: true, segs: cand, name: part };
        }
        return { segs };
    }
    function findAnywhere(name) {
        const clean = String(name).split('/').pop();
        const exact = os.files.find(f => f.name === clean);
        if (exact) return exact;
        // Prefix matching is only safe when it resolves to a single file; a bare
        // year such as "1994" would otherwise silently open an unrelated record.
        const prefixed = os.files.filter(f => f.name.startsWith(clean));
        return prefixed.length === 1 ? prefixed[0] : null;
    }
    function findFile(cwd, arg) {
        if (!arg) return { missing: true };
        const parts = arg.split('/').filter(p => p && p !== '.');
        const segs = arg.startsWith('/') ? [] : cwd.slice();
        const rootReadme = () => segs.length === 1 && segs[0] === 'archive';
        for (let i = 0; i < parts.length; i++) {
            const part = parts[i];
            if (part === '..') { segs.pop(); continue; }
            const cand = segs.concat(part);
            const last = i === parts.length - 1;
            if (last) {
                if (part === 'readme.txt' && (rootReadme() || cand.length === 1)) return { readme: true };
                const file = os.files.find(f => f.dir === cand[cand.length - 2] && f.name === part && cand.length === 3);
                if (file) return { file };
                if (isDir(cand)) return { isDir: true };
                return { missing: true };
            }
            if (!isDir(cand)) return { missing: true };
            segs.length = 0; segs.push(...cand);
        }
        return { isDir: true };
    }

    function mountTerminal(win) {
        const T = t();
        win.body.innerHTML = `<div class="os-term">
            <div class="os-term-out" data-out role="log" aria-live="polite"></div>
            <form class="os-term-form" data-form>
                <span class="os-term-prompt" data-prompt></span>
                <input class="os-term-input" data-input autocomplete="off" spellcheck="false" aria-label="${esc(T.osTerminal)}">
            </form>
        </div>`;
        const out = win.body.querySelector('[data-out]');
        const form = win.body.querySelector('[data-form]');
        const input = win.body.querySelector('[data-input]');
        const promptEl = win.body.querySelector('[data-prompt]');
        const st = win.state = { cwd: ['archive'], hist: [], hi: 0, lines: 0 };

        const prompt = () => `guest@change-of-scene:${pathStr(st.cwd)}$`;
        const print = (text, cls) => {
            const line = document.createElement('div');
            line.className = 'os-term-line' + (cls ? ' ' + cls : '');
            line.textContent = text;
            out.appendChild(line);
            st.lines++;
            out.scrollTop = out.scrollHeight;
        };
        const printLines = (lines, cls) => lines.forEach(l => print(l, cls));
        win.print = print;

        win.updatePrompt = () => { promptEl.textContent = prompt(); };
        win.updatePrompt();
        print(T.osTTWelcome, 'is-dim');
        print(`${os.files.length} ${T.osTTFiles} · ${dirs().length} ${T.osTTFolders}`, 'is-dim');
        print(T.osTTHint, 'is-dim');
        print('');

        form.addEventListener('submit', e => {
            e.preventDefault();
            const raw = input.value;
            input.value = '';
            print(prompt() + ' ' + raw, 'is-cmd');
            if (raw.trim()) st.hist.push(raw.trim());
            st.hi = st.hist.length;
            runCommand(win, raw, print, printLines);
            win.updatePrompt();
        });
        input.addEventListener('keydown', e => {
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (st.hi > 0) { st.hi--; input.value = st.hist[st.hi] || ''; }
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (st.hi < st.hist.length - 1) { st.hi++; input.value = st.hist[st.hi] || ''; }
                else { st.hi = st.hist.length; input.value = ''; }
            } else if (e.key === 'Tab') {
                e.preventDefault();
                complete(win, input);
            } else if (e.key === 'Escape') {
                input.value = '';
            }
        });
        win.body.addEventListener('pointerdown', e => {
            if (e.target !== input && !window.getSelection().toString()) setTimeout(() => input.focus(), 0);
        });
        win.body.querySelector('.os-term-out').addEventListener('click', () => input.focus());
        setTimeout(() => input.focus(), 0);
    }

    function complete(win, input) {
        const commands = ['cat', 'cd', 'clear', 'date', 'echo', 'exit', 'find', 'help', 'history', 'ls', 'open', 'pwd', 'stat', 'tree', 'whoami'];
        const value = input.value;
        const before = value.slice(0, input.selectionStart ?? value.length);
        const tokenMatch = /(?:^|\s)([^\s]*)$/.exec(before);
        const fragment = tokenMatch ? tokenMatch[1] : '';
        const tokenStart = before.length - fragment.length;
        const prefix = value.slice(0, tokenStart);
        const suffix = value.slice(input.selectionEnd ?? value.length);
        const commandPosition = prefix.trim() === '';
        const tokens = prefix.trim().split(/\s+/).filter(Boolean);
        const command = tokens[0] || '';
        const pathCommands = ['cd', 'cat', 'open', 'stat', 'ls'];
        let candidates;

        if (commandPosition) {
            candidates = commands;
        } else if (command === 'cd') {
            candidates = ['..', '.', '~', 'archive', ...dirs()];
            if (win.state.cwd.length === 1 && win.state.cwd[0] === 'archive') {
                candidates = [...candidates, ...dirs().map(d => 'archive/' + d + '/')];
            }
        } else if (pathCommands.includes(command)) {
            candidates = terminalPathCandidates(win.state.cwd, fragment, command === 'cd');
            if (!fragment.includes('/') && !['cd', 'ls'].includes(command) && win.state.cwd.length === 1) {
                candidates = [...candidates, ...os.files.filter(f => f.dir === win.state.cwd[0]).map(f => f.name)];
            }
        } else {
            return;
        }

        const lower = fragment.toLowerCase();
        const hits = [...new Set(candidates)].filter(item => item.toLowerCase().startsWith(lower)).sort((a, b) => a.localeCompare(b));
        if (!hits.length) return;

        let replacement;
        if (hits.length === 1) {
            replacement = hits[0];
            if (commandPosition || command === 'cd' || /\/$/.test(replacement)) replacement += ' ';
        } else {
            const common = commonPrefix(hits);
            if (common.length > fragment.length) {
                replacement = common;
            } else {
                win.print(hits.join('    '), 'is-dim');
                return;
            }
        }

        input.value = prefix + replacement + suffix;
        const caret = (prefix + replacement).length;
        input.setSelectionRange(caret, caret);
    }

    function commonPrefix(items) {
        if (!items.length) return '';
        let prefix = items[0];
        for (const item of items.slice(1)) {
            let i = 0;
            while (i < prefix.length && i < item.length && prefix[i].toLowerCase() === item[i].toLowerCase()) i++;
            prefix = prefix.slice(0, i);
        }
        return prefix;
    }

    function terminalPathCandidates(cwd, fragment, directoriesOnly) {
        const slash = fragment.lastIndexOf('/');
        const parentText = slash >= 0 ? fragment.slice(0, slash + 1) : '';
        const leaf = slash >= 0 ? fragment.slice(slash + 1) : fragment;
        const resolved = resolveTarget(cwd, parentText || '.');
        const parent = resolved.segs;
        if (resolved.missing || !isDir(parent)) return [];
        let names = [];
        let childBase = parent;

        if (parent.length === 0) {
            names = ['archive', 'readme.txt'];
        } else if (parent.length === 1 && parent[0] === 'archive') {
            names = dirs();
        } else if (parent.length === 2 && parent[0] === 'archive') {
            names = filesIn(parent).map(f => f.name);
        }

        // The shell lives in /archive. Allow concise filenames and year paths
        // relative to that working directory, as well as /archive/<year>/... .
        if (!parentText && cwd.length === 1 && cwd[0] === 'archive') {
            const year = dirs().find(d => d.startsWith(leaf));
            if (year) names = [...names, year];
            names = [...names, ...os.files.map(f => f.name)];
        }
        if (!parentText && cwd.length === 1 && dirs().includes(leaf)) {
            names = [...names, ...os.files.filter(f => f.dir === leaf).map(f => f.name)];
        }

        return [...new Set(names)]
            .filter(name => !directoriesOnly || (name.endsWith('/') || isDir(parent.concat(name))))
            .filter(name => name.toLowerCase().startsWith(leaf.toLowerCase()))
            .map(name => {
                const isDirectory = dirs().includes(name.replace(/\/$/, '')) || isDir(parent.concat(name));
                return parentText + name.replace(/\/$/, '') + (isDirectory ? '/' : '');
            });
    }

    function runCommand(win, raw, print, printLines) {
        const T = t();
        const st = win.state;
        const line = raw.trim();
        if (!line) return;
        const parts = line.split(/\s+/);
        const cmd = parts[0].toLowerCase();
        const arg = parts.slice(1).filter(p => !p.startsWith('-')).join(' ');
        const flagL = parts.includes('-l');

        switch (cmd) {
            case 'help':
                printLines(T.osTTHelp);
                return;
            case 'clear':
                print('');
                win.body.querySelector('[data-out]').innerHTML = '';
                st.lines = 0;
                return;
            case 'pwd':
                print(pathStr(st.cwd));
                return;
            case 'ls': {
                let segs = st.cwd;
                if (arg) {
                    const r = resolveTarget(st.cwd, arg);
                    if (r.missing) { print(`${T.osTTNoDir}: ${arg}`, 'is-err'); return; }
                    segs = r.segs;
                }
                if (segs.length === 0) {
                    print('archive/', 'is-dir');
                    print('readme.txt');
                } else if (segs.length === 1) {
                    dirs().forEach(d => {
                        const n = os.files.filter(f => f.dir === d).length;
                        print(`d  ${d}/`.padEnd(24) + n, 'is-dir');
                    });
                } else {
                    const list = filesIn(segs);
                    if (!list.length) { print(T.osTTNoFile, 'is-dim'); return; }
                    if (flagL) {
                        list.slice().sort((a, b) => a.iso.localeCompare(b.iso)).forEach(f => {
                            print(`${f.name.padEnd(42)}${f.entry.date}  ${f.size.padStart(7)}`);
                        });
                    } else {
                        list.slice().sort((a, b) => a.iso.localeCompare(b.iso)).forEach(f => print(f.name, 'is-file'));
                    }
                }
                return;
            }
            case 'cd': {
                if (!arg) { st.cwd = ['archive']; return; }
                if (arg === '~') { st.cwd = ['archive']; return; }
                const r = resolveTarget(st.cwd, arg);
                if (r.missing) {
                    const bare = arg.replace(/^\/|\/$/g, '');
                    if (dirs().includes(bare)) { st.cwd = ['archive', bare]; return; }
                    if (bare === 'archive') { st.cwd = ['archive']; return; }
                    print(`${T.osTTNoDir}: ${arg}`, 'is-err'); return;
                }
                if (!isDir(r.segs)) { print(`${T.osTTNotDir}: ${arg}`, 'is-err'); return; }
                st.cwd = r.segs;
                return;
            }
            case 'cat': {
                if (!arg) { print(T.osTTUsageCat, 'is-dim'); return; }
                let r = findFile(st.cwd, arg);
                if (r.missing) {
                    const alt = findAnywhere(arg);
                    if (alt) { r = { file: alt }; print(`/archive/${alt.dir}/${alt.name}`, 'is-dim'); }
                }
                if (r.missing) { print(`${T.osTTNoFile}: ${arg}`, 'is-err'); return; }
                if (r.isDir) { print(`${T.osTTIsDir}: ${arg}`, 'is-err'); return; }
                if (r.readme) { printLines(t().osReadmeText); return; }
                print(`${r.file.entry.date} · ${r.file.entry.tag} · ${r.file.size}`, 'is-dim');
                print(r.file.entry.title, 'is-title');
                print('');
                print(r.file.entry.text);
                if (r.file.entry.quote) { print(''); print('> ' + r.file.entry.quote, 'is-quote'); }
                return;
            }
            case 'open': {
                if (!arg) { print(T.osTTUsageOpen, 'is-dim'); return; }
                let r = findFile(st.cwd, arg);
                if (r.missing) {
                    const alt = findAnywhere(arg);
                    if (alt) r = { file: alt };
                }
                if (r.missing) { print(`${T.osTTNoFile}: ${arg}`, 'is-err'); return; }
                if (r.isDir) { print(`${T.osTTIsDir}: ${arg}`, 'is-err'); return; }
                if (r.readme) { openApp('readme'); return; }
                openApp('viewer', { file: r.file });
                print(`opening ${r.file.name}`, 'is-dim');
                return;
            }
            case 'find': {
                if (!arg) { print('usage: find <query>', 'is-dim'); return; }
                const q = arg.toLowerCase();
                const hits = os.files.filter(f => f.hay.includes(q) || f.name.includes(q));
                if (!hits.length) { print(T.osTTNoResults, 'is-dim'); return; }
                hits.slice(0, 30).forEach(f => print(`archive/${f.dir}/${f.name}`, 'is-file'));
                if (hits.length > 30) print(`… ${hits.length - 30} more`, 'is-dim');
                return;
            }
            case 'tree': {
                print('/');
                print('└── archive/');
                dirs().forEach((d, i) => {
                    const n = os.files.filter(f => f.dir === d).length;
                    const branch = i === dirs().length - 1 ? '    └── ' : '    ├── ';
                    print(`${branch}${d}/  (${n})`, 'is-dir');
                });
                print('    └── readme.txt');
                return;
            }
            case 'stat': {
                if (!arg) { print('usage: stat <file>', 'is-dim'); return; }
                let r = findFile(st.cwd, arg);
                if (r.missing) {
                    const alt = findAnywhere(arg);
                    if (alt) r = { file: alt };
                }
                if (r.missing) { print(`${T.osTTNoFile}: ${arg}`, 'is-err'); return; }
                if (r.isDir) { print(`${T.osTTIsDir}: ${arg}`, 'is-err'); return; }
                if (r.readme) { print('readme.txt  archive_root  -r--r--r--  ' + t().osReadOnly); return; }
                const f = r.file;
                print(`file:   ${f.name}`, 'is-dim');
                print(`path:   /archive/${f.dir}/${f.name}`);
                print(`date:   ${f.entry.date}`);
                print(`tag:    ${f.entry.tag}`);
                print(`size:   ${f.size}`);
                print(`mode:   -r--r--r--  (${T.osReadOnly})`);
                return;
            }
            case 'date':
                print(new Date().toLocaleString(os.lang === 'ru' ? 'ru-RU' : 'en-GB', { dateStyle: 'full', timeStyle: 'medium' }));
                return;
            case 'whoami':
                print('guest');
                print(T.osReadOnly, 'is-dim');
                return;
            case 'echo':
                print(parts.slice(1).join(' '));
                return;
            case 'history':
                st.hist.forEach((h, i) => print(`${String(i + 1).padStart(3)}  ${h}`));
                return;
            case 'sudo':
                print(T.osTTSudo, 'is-err');
                return;
            case 'rm':
            case 'mv':
            case 'cp':
            case 'touch':
            case 'mkdir':
                print(`${T.osTTReadonly}: ${cmd}`, 'is-err');
                return;
            case 'exit':
                print(T.osTTBye, 'is-dim');
                setTimeout(() => { const w = os.wins.find(x => x.app === 'terminal'); if (w) closeWin(w); }, 260);
                return;
            default:
                print(`${T.osTTUnknown}: ${cmd}. ${T.osTTHint}`, 'is-err');
        }
    }

    // ==================== CLOCK / BOOT ====================

    function updateClock() {
        const el = os.root.querySelector('#osClock');
        if (!el) return;
        const now = new Date();
        el.textContent = now.toLocaleTimeString(os.lang === 'ru' ? 'ru-RU' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
        el.title = now.toLocaleDateString(os.lang === 'ru' ? 'ru-RU' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    }

    function osMount(container, lang) {
        if (os) {
            clearInterval(os.clock);
            document.removeEventListener('click', closeStartMenu);
            if (os.root && os.root.parentNode) os.root.remove();
        }
        os = { lang, container, files: buildFiles(lang), wins: [], z: 20, active: null };
        container.innerHTML = shell();
        os.root = container.querySelector('#archiveOS');
        os.desk = container.querySelector('#osDesk');
        os.tasks = container.querySelector('#osTasks');
        wireShell();
        updateClock();
        os.clock = setInterval(updateClock, 15000);
        openApp('files');
    }

    window.osMount = osMount;
})();