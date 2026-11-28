/* GridForge - orquestador ExtendScript (Photoshop / Illustrator / After Effects)
   Se carga como ScriptPath del panel CEP. Expone:
     GridForge_apply(payloadJson) -> '{ "ok":true, "message":"..." }'
     GridForge_clear(payloadJson) -> idem
     GridForge_targets()          -> '{ "ok":true, "targets":[{name, host}] }' */

$.evalFile(File($.fileName).parent.fsName + '/compute.jsx');

var GridForge = (function () {

    function parse(s) {
        if (typeof JSON !== 'undefined' && JSON.parse) {
            try { return JSON.parse(s); } catch (e) { /* fallback abajo */ }
        }
        return eval('(' + s + ')');
    }

    function toStr(o) {
        if (typeof JSON !== 'undefined' && JSON.stringify) { return JSON.stringify(o); }
        return simpleStr(o);
    }

    function simpleStr(o) {
        var parts = [], k, v;
        if (o === null || typeof o !== 'object') {
            if (typeof o === 'string') { return '"' + o.replace(/"/g, '\\"') + '"'; }
            return '' + o;
        }
        if (o.length !== undefined && typeof o !== 'string') {
            for (k = 0; k < o.length; k++) { parts.push(simpleStr(o[k])); }
            return '[' + parts.join(',') + ']';
        }
        for (k in o) {
            if (o.hasOwnProperty(k)) {
                v = o[k];
                if (typeof v === 'string') { v = '"' + v.replace(/\"/g, '\\"') + '"'; }
                parts.push('"' + k + '":' + v);
            }
        }
        return '{' + parts.join(',') + '}';
    }

    function detect() {
        var n = app.name || '';
        if (n.indexOf('Photoshop') !== -1) { return 'PS'; }
        if (n.indexOf('Illustrator') !== -1) { return 'AI'; }
        if (n.indexOf('After Effects') !== -1) { return 'AE'; }
        return '?';
    }

    function isLocked(name, cfg) {
        var locked = cfg.locked || [], i;
        for (i = 0; i < locked.length; i++) {
            if (locked[i] === name) { return true; }
        }
        return false;
    }

    /* ------------------------------------------------------------------ */
    /* Photoshop                                                          */
    /* ------------------------------------------------------------------ */

    function psApply(cfg) {
        var doc = app.activeDocument;
        var saved = app.preferences.rulerUnits;
        app.preferences.rulerUnits = Units.PIXELS;
        try {
            if (cfg.replaceGuides) { doc.guides.removeAll(); }
            var W = doc.width.as('px'), H = doc.height.as('px');
            var lines = GridForge_computeLines(W, H, cfg);
            var i, g;
            for (i = 0; i < lines.length; i++) {
                if (lines[i][4] === 'v') {
                    doc.guides.add(Direction.VERTICAL, UnitValue(lines[i][0], 'px'));
                } else if (lines[i][4] === 'h') {
                    doc.guides.add(Direction.HORIZONTAL, UnitValue(lines[i][1], 'px'));
                }
            }
            if ((cfg.type === 'composition') &&
                (cfg.composition.diagonals || cfg.composition.triangles)) {
                var spi = [], sub;
                for (i = 0; i < lines.length; i++) {
                    if (lines[i][4] !== 'd') { continue; }
                    sub = new SubPathInfo();
                    sub.operation = ShapeOperation.SHAPE;
                    sub.closed = false;
                    sub.entireSubPath = [
                        { anchor: [lines[i][0], lines[i][1]], leftDirection: [lines[i][0], lines[i][1]], rightDirection: [lines[i][0], lines[i][1]], type: PointType.CORNERPOINT },
                        { anchor: [lines[i][2], lines[i][3]], leftDirection: [lines[i][2], lines[i][3]], rightDirection: [lines[i][2], lines[i][3]], type: PointType.CORNERPOINT }
                    ];
                    spi.push(sub);
                }
                if (spi.length) {
                    try {
                        var old = doc.pathItems.getByName('GridForge Overlay');
                        old.remove();
                    } catch (e2) {}
                    doc.pathItems.add('GridForge Overlay', spi);
                }
            }
            return { ok: true, message: 'Rejilla aplicada en "' + doc.name + '" (' + lines.length + ' guías)' };
        } finally {
            app.preferences.rulerUnits = saved;
        }
    }

    function psClear(cfg) {
        var doc = app.activeDocument;
        doc.guides.removeAll();
        try {
            var old = doc.pathItems.getByName('GridForge Overlay');
            old.remove();
        } catch (e) {}
        return { ok: true, message: 'Guías eliminadas de "' + doc.name + '"' };
    }

    /* ------------------------------------------------------------------ */
    /* Illustrator                                                        */
    /* ------------------------------------------------------------------ */

    var AI_LAYER = 'GridForge Guías';

    function aiLine(doc, x1, y1, x2, y2, color, thickness) {
        var p = doc.pathItems.add();
        p.setEntirePath([[x1, y1], [x2, y2]]);
        p.filled = false;
        p.stroked = true;
        p.strokeWidth = thickness;
        p.strokeColor = color;
        p.guides = true;
        return p;
    }

    function aiApply(cfg) {
        var doc = app.activeDocument;
        var layer;
        try {
            layer = doc.layers.getByName(AI_LAYER);
            layer.locked = false;
            layer.visible = true;
            while (layer.pathItems.length > 0) { layer.pathItems[0].remove(); }
        } catch (e) {
            layer = doc.layers.add();
            layer.name = AI_LAYER;
        }
        var col = new RGBColor();
        var rgb = GridForge_hexToRGB(cfg.style.color);
        col.red = Math.round(rgb[0] * 255);
        col.green = Math.round(rgb[1] * 255);
        col.blue = Math.round(rgb[2] * 255);

        var abs = doc.artboards;
        var total = abs.length;
        var done = 0, skipped = 0, names = [], i, ab, rect, W, H, lines, j, L;

        for (i = 0; i < total; i++) {
            ab = abs[i];
            if (cfg.target === 'active' && doc.artboards.getActiveArtboardIndex() !== i) { continue; }
            if (isLocked(ab.name, cfg)) { skipped++; names.push(ab.name); continue; }
            rect = ab.artboardRect;
            W = rect[2] - rect[0];
            H = rect[1] - rect[3];
            lines = GridForge_computeLines(W, H, cfg);
            for (j = 0; j < lines.length; j++) {
                L = lines[j];
                aiLine(doc,
                    rect[0] + L[0], rect[1] - L[1],
                    rect[0] + L[2], rect[1] - L[3],
                    col, cfg.style.thickness);
            }
            done++;
        }
        layer.locked = cfg.lockLayer !== false;
        var msg = 'Rejilla aplicada en ' + done + ' mesa(s) de trabajo';
        if (skipped > 0) { msg += ' · ' + skipped + ' bloqueada(s): ' + names.join(', '); }
        return { ok: true, message: msg };
    }

    function aiClear(cfg) {
        var doc = app.activeDocument;
        try {
            var layer = doc.layers.getByName(AI_LAYER);
            layer.locked = false;
            layer.remove();
            return { ok: true, message: 'Rejilla eliminada de todas las mesas de trabajo' };
        } catch (e) {
            return { ok: true, message: 'No hay rejilla GridForge en el documento' };
        }
    }

    /* ------------------------------------------------------------------ */
    /* After Effects                                                      */
    /* ------------------------------------------------------------------ */

    var AE_LAYER = 'GridForge Grid';

    function aeApply(cfg) {
        var comp = app.project.activeItem;
        if (!(comp && (comp instanceof CompItem))) {
            return { ok: false, message: 'Abre o selecciona una composición' };
        }
        if (isLocked(comp.name, cfg)) {
            return { ok: false, message: 'La composición "' + comp.name + '" está bloqueada' };
        }
        var i, grid, cont, grp, pth, stk, shp, lines, L, rgb;
        for (i = comp.numLayers; i >= 1; i--) {
            if (comp.layer(i).name === AE_LAYER) { comp.layer(i).remove(); }
        }
        app.beginUndoGroup('GridForge');
        grid = comp.layers.addShape();
        grid.name = AE_LAYER;
        grid.guideLayer = true;
        grid.moveToEnd();
        cont = grid.property('Contents');
        rgb = GridForge_hexToRGB(cfg.style.color);
        lines = GridForge_computeLines(comp.width, comp.height, cfg);
        for (i = 0; i < lines.length; i++) {
            L = lines[i];
            grp = cont.addProperty('ADBE Vector Group');
            grp.name = 'Línea ' + (i + 1);
            pth = grp.property('Contents').addProperty('ADBE Vector Graphic - Path');
            shp = new Shape();
            shp.vertices = [[L[0], L[1]], [L[2], L[3]]];
            shp.closed = false;
            pth.property('Path').setValue(shp);
            stk = grp.property('Contents').addProperty('ADBE Vector Graphic - Stroke');
            stk.property('Color').setValue(rgb);
            stk.property('Stroke Width').setValue(cfg.style.thickness);
            stk.property('Opacity').setValue(Math.round(cfg.style.opacity * 100));
        }
        app.endUndoGroup();
        return { ok: true, message: 'Rejilla aplicada en "' + comp.name + '" (' + lines.length + ' líneas)' };
    }

    function aeClear(cfg) {
        var comp = app.project.activeItem;
        if (!(comp && (comp instanceof CompItem))) {
            return { ok: false, message: 'Abre o selecciona una composición' };
        }
        var n = 0, i;
        for (i = comp.numLayers; i >= 1; i--) {
            if (comp.layer(i).name === AE_LAYER) { comp.layer(i).remove(); n++; }
        }
        return { ok: true, message: n + ' capa(s) de rejilla eliminadas' };
    }

    /* ------------------------------------------------------------------ */
    /* API pública                                                        */
    /* ------------------------------------------------------------------ */

    function apply(payload) {
        var cfg = parse(payload);
        var host = detect();
        try {
            var r;
            if (host === 'PS') {
                var docName = app.activeDocument.name;
                __gf_cfg = cfg;
                app.activeDocument.suspendHistory('GridForge', 'GridForge.__psRun()');
                r = __gf_result;
                r.message = r.message.replace('%DOC%', docName);
            } else if (host === 'AI') {
                r = aiApply(cfg);
            } else if (host === 'AE') {
                r = aeApply(cfg);
            } else {
                r = { ok: false, message: 'Aplicación no soportada' };
            }
            r.host = host;
            return toStr(r);
        } catch (e) {
            return toStr({ ok: false, host: host, message: 'Error: ' + e.message + ' (línea ' + e.line + ')' });
        }
    }

    function clear(payload) {
        var cfg = parse(payload);
        var host = detect();
        try {
            var r;
            if (host === 'PS') {
                __gf_cfg = cfg;
                app.activeDocument.suspendHistory('GridForge', 'GridForge.__psClearRun()');
                r = __gf_result;
            } else if (host === 'AI') {
                r = aiClear(cfg);
            } else if (host === 'AE') {
                r = aeClear(cfg);
            } else {
                r = { ok: false, message: 'Aplicación no soportada' };
            }
            r.host = host;
            return toStr(r);
        } catch (e) {
            return toStr({ ok: false, host: host, message: 'Error: ' + e.message });
        }
    }

    function targets() {
        var host = detect();
        var list = [], i;
        try {
            if (host === 'AI') {
                var abs = app.activeDocument.artboards;
                for (i = 0; i < abs.length; i++) { list.push(abs[i].name); }
            } else if (host === 'AE') {
                list.push(app.project.activeItem.name);
            } else if (host === 'PS') {
                list.push(app.activeDocument.name);
            }
            return toStr({ ok: true, host: host, targets: list });
        } catch (e) {
            return toStr({ ok: false, host: host, targets: [], message: e.message });
        }
    }

    function runPS() { __gf_result = psApply(__gf_cfg); }
    function runPSClear() { __gf_result = psClear(__gf_cfg); }

    return {
        apply: apply,
        clear: clear,
        targets: targets,
        __psRun: runPS,
        __psClearRun: runPSClear
    };
})();

function GridForge_apply(payload) { return GridForge.apply(payload); }
function GridForge_clear(payload) { return GridForge.clear(payload); }
function GridForge_targets() { return GridForge.targets(); }
