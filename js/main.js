/* GridForge — lógica del panel CEP */

(function () {
    'use strict';

    var cs = new CSInterface();
    var LOCK_KEY = 'gridforge.locks';
    var state = { tab: 'columns', locks: {}, targets: [] };

    var $ = function (id) { return document.getElementById(id); };

    /* ---------------------------------------------------------------- */
    /* Persistencia de bloqueos                                         */
    /* ---------------------------------------------------------------- */

    function loadLocks() {
        try { state.locks = JSON.parse(localStorage.getItem(LOCK_KEY) || '{}'); }
        catch (e) { state.locks = {}; }
    }
    function saveLocks() {
        try { localStorage.setItem(LOCK_KEY, JSON.stringify(state.locks)); } catch (e) {}
    }

    function lockedNames() {
        var out = [], i;
        for (i = 0; i < state.targets.length; i++) {
            if (state.locks[state.targets[i]]) { out.push(state.targets[i]); }
        }
        return out;
    }

    /* ---------------------------------------------------------------- */
    /* Configuración                                                    */
    /* ---------------------------------------------------------------- */

    function margins(prefix) {
        return {
            top:    num(prefix + 'mt', 0),
            right:  num(prefix + 'mr', 0),
            bottom: num(prefix + 'mb', 0),
            left:   num(prefix + 'ml', 0)
        };
    }

    function num(id, fallback) {
        var v = parseFloat($(id).value);
        return isNaN(v) ? fallback : v;
    }

    function checked(id) { return $(id).checked; }

    function buildConfig() {
        var t = state.tab;
        var cfg = {
            type: t,
            style: {
                color: $('color').value,
                opacity: num('opacity', 70) / 100,
                thickness: num('thickness', 1)
            },
            replaceGuides: checked('replace'),
            target: checked('targetActive') ? 'active' : 'all',
            locked: lockedNames()
        };
        if (t === 'columns') {
            cfg.columns = num('columns', 12);
            cfg.gutter = num('gutter', 16);
            cfg.margins = margins('');
        } else if (t === 'modular') {
            cfg.columns = num('m-columns', 6);
            cfg.gutter = num('m-gutter', 16);
            cfg.rows = num('m-rows', 4);
            cfg.rowGutter = num('m-rowgutter', 16);
            cfg.margins = margins('m-');
        } else if (t === 'baseline') {
            cfg.increment = num('b-increment', 12);
            cfg.offset = num('b-offset', 0);
        } else if (t === 'composition') {
            cfg.composition = {
                thirds: checked('c-thirds'),
                golden: checked('c-golden'),
                diagonals: checked('c-diagonals'),
                triangles: checked('c-triangles'),
                fifths: checked('c-fifths')
            };
        }
        return cfg;
    }

    /* ---------------------------------------------------------------- */
    /* Vista previa en vivo (SVG esquemático)                           */
    /* ---------------------------------------------------------------- */

    var PW = 320, PH = 200;

    function renderPreview() {
        var cfg = buildConfig();
        var svg = $('preview');
        var parts = [];
        var col = cfg.style.color;
        var op = cfg.style.opacity;

        function line(x1, y1, x2, y2, dashed) {
            parts.push('<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
                '" stroke="' + col + '" stroke-opacity="' + op + '" stroke-width="1"' +
                (dashed ? ' stroke-dasharray="3,3"' : '') + '/>');
        }

        function draw() {
            var i, x, y;
            var sx = PW / 600, sy = PH / 400;
            if (cfg.type === 'columns' || cfg.type === 'modular') {
                var m = cfg.margins, n = Math.max(1, cfg.columns), g = cfg.gutter;
                var cw = (PW - (m.left + m.right) * sx - (n - 1) * g * sx) / n;
                for (i = 0; i < n; i++) {
                    x = m.left * sx + i * (cw + g * sx);
                    line(x, 0, x, PH);
                    line(x + cw, 0, x + cw, PH);
                }
                line(m.left * sx, 0, m.left * sx, PH, true);
                line(PW - m.right * sx, 0, PW - m.right * sx, PH, true);
                if (cfg.type === 'modular') {
                    var rows = Math.max(1, cfg.rows), rg = cfg.rowGutter;
                    var rh = (PH - (m.top + m.bottom) * sy - (rows - 1) * rg * sy) / rows;
                    for (i = 0; i < rows; i++) {
                        y = m.top * sy + i * (rh + rg * sy);
                        line(0, y, PW, y);
                        line(0, y + rh, PW, y + rh);
                    }
                }
                line(0, m.top * sy, PW, m.top * sy, true);
                line(0, PH - m.bottom * sy, PW, PH - m.bottom * sy, true);
            } else if (cfg.type === 'baseline') {
                var inc = cfg.increment * (PH / 400) * 2;
                if (inc < 4) { inc = 4; }
                for (i = 0, y = cfg.offset * sy; y < PH; i++, y += inc) { line(0, y, PW, y); }
            } else if (cfg.type === 'composition') {
                var c = cfg.composition;
                if (c.thirds) {
                    line(PW / 3, 0, PW / 3, PH); line(2 * PW / 3, 0, 2 * PW / 3, PH);
                    line(0, PH / 3, PW, PH / 3); line(0, 2 * PH / 3, PW, 2 * PH / 3);
                }
                if (c.golden) {
                    var p = 0.6180339887;
                    line(PW * p, 0, PW * p, PH); line(PW * (1 - p), 0, PW * (1 - p), PH);
                    line(0, PH * p, PW, PH * p); line(0, PH * (1 - p), PW, PH * (1 - p));
                }
                if (c.fifths) {
                    for (i = 1; i < 5; i++) { line(PW * i / 5, 0, PW * i / 5, PH); line(0, PH * i / 5, PW, PH * i / 5); }
                }
                if (c.diagonals) { line(0, 0, PW, PH); line(PW, 0, 0, PH); }
                if (c.triangles) {
                    line(0, 0, PW, PH);
                    line(0, PH, PW, 0);
                    line(PW, 0, PW / 2, PH / 2);
                    line(0, PH, PW / 2, PH / 2);
                }
            }
        }

        svg.innerHTML = parts.join('');
        draw();
    }

    /* ---------------------------------------------------------------- */
    /* Comunicación con la aplicación host                              */
    /* ---------------------------------------------------------------- */

    function setStatus(msg, cls) {
        var s = $('status');
        s.textContent = msg;
        s.className = cls || '';
    }

    function callHost(fn, payload, cb) {
        var src = fn + "(" + JSON.stringify(JSON.stringify(payload)) + ")";
        cs.evalScript(src, function (res) {
            var out;
            try { out = JSON.parse(res); } catch (e) { out = { ok: false, message: res || 'Sin respuesta del host' }; }
            cb(out);
        });
    }

    function applyGrid() {
        var cfg = buildConfig();
        setStatus('Aplicando…', '');
        callHost('GridForge_apply', cfg, function (r) {
            if (r.ok) {
                setStatus('✔ ' + r.message, 'ok');
            } else {
                setStatus('✖ ' + (r.message || 'Error'), 'err');
            }
        });
    }

    function clearGrid() {
        setStatus('Limpiando…', '');
        callHost('GridForge_clear', { replaceGuides: true }, function (r) {
            setStatus(r.ok ? '✔ ' + r.message : '✖ ' + (r.message || 'Error'), r.ok ? 'ok' : 'err');
        });
    }

    function refreshTargets() {
        cs.evalScript('GridForge_targets()', function (res) {
            var r;
            try { r = JSON.parse(res); } catch (e) { r = null; }
            var box = $('targets');
            box.innerHTML = '';
            if (!r || !r.ok || !r.targets || !r.targets.length) {
                box.innerHTML = '<div class="empty">Sin documento abierto</div>';
                state.targets = [];
                return;
            }
            state.targets = r.targets;
            $('host-badge').textContent = r.host;
            r.targets.forEach(function (name) {
                var row = document.createElement('div');
                row.className = 'tgt' + (state.locks[name] ? ' locked' : '');
                var chk = document.createElement('input');
                chk.type = 'checkbox';
                chk.checked = !!state.locks[name];
                chk.addEventListener('change', function () {
                    state.locks[name] = chk.checked;
                    if (!chk.checked) { delete state.locks[name]; }
                    row.className = 'tgt' + (chk.checked ? ' locked' : '');
                    saveLocks();
                });
                var span = document.createElement('span');
                span.textContent = name;
                row.appendChild(chk);
                row.appendChild(span);
                box.appendChild(row);
            });
        });
    }

    /* ---------------------------------------------------------------- */
    /* Presets rápidos                                                  */
    /* ---------------------------------------------------------------- */

    var PRESETS = {
        editorial12:  { tab: 'columns', set: { columns: 12, gutter: 12, mt: 56, mr: 48, mb: 56, ml: 48 } },
        web12:        { tab: 'columns', set: { columns: 12, gutter: 20, mt: 0, mr: 0, mb: 0, ml: 0 } },
        print_base12: { tab: 'baseline', set: { 'b-increment': 12, 'b-offset': 0 } },
        mod3x3:       { tab: 'modular', set: { 'm-columns': 3, 'm-gutter': 16, 'm-rows': 3, 'm-rowgutter': 16, 'm-mt': 40, 'm-mr': 40, 'm-mb': 40, 'm-ml': 40 } },
        tercios:      { tab: 'composition', checks: { 'c-thirds': true, 'c-golden': false, 'c-diagonals': false, 'c-triangles': false, 'c-fifths': false } },
        aurea:        { tab: 'composition', checks: { 'c-thirds': false, 'c-golden': true, 'c-diagonals': false, 'c-triangles': false, 'c-fifths': false } },
        diag:         { tab: 'composition', checks: { 'c-thirds': false, 'c-golden': false, 'c-diagonals': true, 'c-triangles': false, 'c-fifths': false } }
    };

    function applyPreset(key) {
        var p = PRESETS[key];
        if (!p) { return; }
        switchTab(p.tab);
        if (p.set) {
            Object.keys(p.set).forEach(function (id) {
                var el = $(id);
                if (el) { el.value = p.set[id]; }
            });
        }
        if (p.checks) {
            ['c-thirds', 'c-golden', 'c-diagonals', 'c-triangles', 'c-fifths'].forEach(function (id) {
                $(id).checked = !!p.checks[id];
            });
        }
        renderPreview();
        applyGrid();
    }

    /* ---------------------------------------------------------------- */
    /* Cableado de eventos                                              */
    /* ---------------------------------------------------------------- */

    function switchTab(tab) {
        state.tab = tab;
        var tabs = document.querySelectorAll('.tab');
        for (var i = 0; i < tabs.length; i++) {
            tabs[i].classList.toggle('active', tabs[i].getAttribute('data-tab') === tab);
        }
        var panels = document.querySelectorAll('.panel');
        for (var j = 0; j < panels.length; j++) {
            panels[j].classList.toggle('active', panels[j].getAttribute('data-panel') === tab);
        }
        $('target-row').style.display = (tab === 'columns' || tab === 'modular') ? '' : 'none';
        renderPreview();
    }

    function init() {
        loadLocks();

        var env = cs.getHostEnvironment();
        if (env && env.appName) {
            $('host-badge').textContent = env.appName;
        } else {
            $('host-badge').textContent = 'sin host';
        }

        var tabs = document.querySelectorAll('.tab');
        for (var i = 0; i < tabs.length; i++) {
            tabs[i].addEventListener('click', function (e) {
                switchTab(e.currentTarget.getAttribute('data-tab'));
            });
        }

        var inputs = document.querySelectorAll('input, select');
        for (var k = 0; k < inputs.length; k++) {
            inputs[k].addEventListener('input', renderPreview);
            inputs[k].addEventListener('change', renderPreview);
        }

        $('preset').addEventListener('change', function (e) {
            if (e.target.value) { applyPreset(e.target.value); e.target.value = ''; }
        });
        $('apply').addEventListener('click', applyGrid);
        $('clear').addEventListener('click', clearGrid);
        $('refresh-targets').addEventListener('click', refreshTargets);

        switchTab('columns');
        refreshTargets();
        setStatus('Listo. Configura y aplica tu rejilla.', '');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
