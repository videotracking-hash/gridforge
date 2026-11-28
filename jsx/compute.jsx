/* GridForge - cálculo compartido de líneas de rejilla (ExtendScript).
   Devuelve una lista de segmentos [x1, y1, x2, y2, tipo]
   tipo: "v" vertical | "h" horizontal | "d" diagonal */

function GridForge_computeLines(W, H, cfg) {
    var L = [];
    var t = cfg.type;
    var m = cfg.margins || { left: 0, right: 0, top: 0, bottom: 0 };
    var i, x, y;

    function V(x) { L.push([x, 0, x, H, 'v']); }
    function Hh(y) { L.push([0, y, W, y, 'h']); }
    function D(x1, y1, x2, y2) { L.push([x1, y1, x2, y2, 'd']); }
    function proj(Px, Py, Ax, Ay, Bx, By) {
        var dx = Bx - Ax, dy = By - Ay;
        var len2 = dx * dx + dy * dy;
        if (len2 === 0) { return [Ax, Ay]; }
        var tt = ((Px - Ax) * dx + (Py - Ay) * dy) / len2;
        return [Ax + tt * dx, Ay + tt * dy];
    }

    if (t === 'columns' || t === 'modular') {
        var n = Math.max(1, Math.floor(cfg.columns || 1));
        var g = Math.max(0, cfg.gutter || 0);
        var cw = (W - m.left - m.right - (n - 1) * g) / n;

        V(m.left); V(W - m.right);
        Hh(m.top); Hh(H - m.bottom);

        if (cw > 0) {
            for (i = 0; i < n; i++) {
                x = m.left + i * (cw + g);
                V(x); V(x + cw);
            }
        }
        if (t === 'modular') {
            var rows = Math.max(1, Math.floor(cfg.rows || 1));
            var rg = Math.max(0, cfg.rowGutter || 0);
            var rh = (H - m.top - m.bottom - (rows - 1) * rg) / rows;
            if (rh > 0) {
                for (i = 0; i < rows; i++) {
                    y = m.top + i * (rh + rg);
                    Hh(y); Hh(y + rh);
                }
            }
        }
    } else if (t === 'baseline') {
        var inc = Math.max(1, cfg.increment || 10);
        var off = cfg.offset || 0;
        var count = Math.floor((H - off) / inc);
        if (count > 400) { count = 400; }
        for (i = 0; i <= count; i++) { Hh(off + i * inc); }
    } else if (t === 'composition') {
        var c = cfg.composition || {};
        if (c.thirds) {
            V(W / 3); V(2 * W / 3); Hh(H / 3); Hh(2 * H / 3);
        }
        if (c.golden) {
            var p = 0.6180339887;
            V(W * p); V(W * (1 - p));
            Hh(H * p); Hh(H * (1 - p));
        }
        if (c.fifths) {
            for (i = 1; i < 5; i++) { V(W * i / 5); Hh(H * i / 5); }
        }
        if (c.diagonals) {
            D(0, 0, W, H);
            D(W, 0, 0, H);
        }
        if (c.triangles) {
            D(0, 0, W, H);
            var f1 = proj(W, 0, 0, 0, W, H);
            D(W, 0, f1[0], f1[1]);
            var f2 = proj(0, H, 0, 0, W, H);
            D(0, H, f2[0], f2[1]);
            D(W, 0, 0, H);
            var f3 = proj(0, 0, W, 0, 0, H);
            D(0, 0, f3[0], f3[1]);
            var f4 = proj(W, H, W, 0, 0, H);
            D(W, H, f4[0], f4[1]);
        }
    }

    if (L.length > 600) { L = L.slice(0, 600); }
    return L;
}

function GridForge_hexToRGB(hex) {
    var h = ('' + hex).replace('#', '');
    if (h.length === 3) {
        h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    }
    var r = parseInt(h.substring(0, 2), 16) / 255;
    var g = parseInt(h.substring(2, 4), 16) / 255;
    var b = parseInt(h.substring(4, 6), 16) / 255;
    if (isNaN(r)) { r = 1; }
    if (isNaN(g)) { g = 0; }
    if (isNaN(b)) { b = 0; }
    return [r, g, b];
}
