/* Графики вручную, на чистом SVG. Без библиотек. */
(function () {
  var K = window.AKCK, esc = K.esc;
  var C = (K.charts = {});
  var COL = { teal: '#0fb5c6', tealL: '#bfeaf0', ochre: '#ffd23f', ochreL: '#fff1b5', rust: '#ff5a4e', graph: '#10242f', grey: '#9fb0b9', line: '#ecd3cb', blue: '#2f7fa8', green: '#1fa971' };
  C.COL = COL;
  var F = 'font-family="Segoe UI,Arial,sans-serif"';

  C.donut = function (parts, o) {
    o = o || {}; var size = o.size || 170, r = size / 2 - 18, sw = o.sw || 24, cx = size / 2, cy = size / 2;
    var tot = parts.reduce(function (s, p) { return s + p.value; }, 0) || 1, cir = 2 * Math.PI * r, off = 0;
    var s = '<svg viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '" role="img" aria-label="' + esc(o.label || 'Диаграмма') + '">';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#fbe7e0" stroke-width="' + sw + '"/>';
    parts.forEach(function (p) {
      if (!p.value) return;
      var len = p.value / tot * cir;
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + p.color + '" stroke-width="' + sw + '" stroke-dasharray="' + (len - 1.5).toFixed(2) + ' ' + (cir - len + 1.5).toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"><title>' + esc(p.label) + ': ' + p.value + '</title></circle>';
      off += len;
    });
    if (o.big != null) {
      s += '<text x="' + cx + '" y="' + (cy + 4) + '" text-anchor="middle" font-size="30" font-family="Bahnschrift,Segoe UI,sans-serif" font-weight="700" fill="#10242f">' + esc(o.big) + '</text>';
      s += '<text x="' + cx + '" y="' + (cy + 22) + '" text-anchor="middle" font-size="10.5" ' + F + ' fill="#667e8a">' + esc(o.small || '') + '</text>';
    }
    return s + '</svg>';
  };
  C.legend = function (parts) {
    return '<ul class="lg">' + parts.map(function (p) { return '<li><i style="background:' + p.color + '"></i>' + esc(p.label) + ' <b class="num">' + p.value + '</b></li>'; }).join('') + '</ul>';
  };

  // горизонтальные полосы: rows = [{label, value, max, color, note}]
  C.hbars = function (rows, o) {
    o = o || {}; var W = o.w || 520, lw = o.lw || 120, rh = o.rh || 24, pad = 6, bw = W - lw - 70;
    var H = rows.length * rh + pad * 2;
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="' + esc(o.label || 'Полосы') + '" ' + F + '>';
    rows.forEach(function (r, i) {
      var y = pad + i * rh, mx = r.max || o.max || 1, w = Math.max(0, Math.min(1, r.value / mx)) * bw;
      s += '<text x="0" y="' + (y + 15) + '" font-size="11.5" fill="#34505e">' + esc(r.label) + '</text>';
      s += '<rect x="' + lw + '" y="' + (y + 5) + '" width="' + bw + '" height="10" rx="5" fill="#fbe7e0"/>';
      s += '<rect x="' + lw + '" y="' + (y + 5) + '" width="' + w.toFixed(1) + '" height="10" rx="5" fill="' + (r.color || COL.teal) + '" stroke="#10242f" stroke-width="1.5"><title>' + esc(r.label) + '</title></rect>';
      s += '<text x="' + (lw + bw + 8) + '" y="' + (y + 15) + '" font-size="11.5" fill="#10242f" font-weight="600">' + esc(r.note != null ? r.note : r.value) + '</text>';
    });
    return s + '</svg>';
  };

  // линия: series = [{name,data,color}], labels
  C.line = function (series, labels, o) {
    o = o || {}; var W = o.w || 520, H = o.h || 190, L = 34, R = 12, T = 12, B = 26, iw = W - L - R, ih = H - T - B;
    var max = 0; series.forEach(function (s) { s.data.forEach(function (v) { if (v > max) max = v; }); });
    max = Math.ceil(max / (o.step || 10)) * (o.step || 10) || 10;
    var n = labels.length, s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="' + esc(o.label || 'График') + '" ' + F + '>';
    for (var g = 0; g <= 4; g++) {
      var y = T + ih - (g / 4) * ih;
      s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '" stroke="#f2d3c9" stroke-width="1"/><text x="' + (L - 6) + '" y="' + (y + 3.5) + '" font-size="10" fill="#667e8a" text-anchor="end">' + Math.round(max * g / 4) + '</text>';
    }
    labels.forEach(function (l, i) { if (i % 2 === 0 || n < 8) { s += '<text x="' + (L + i * iw / (n - 1)) + '" y="' + (H - 8) + '" font-size="10" fill="#667e8a" text-anchor="middle">' + esc(l) + '</text>'; } });
    series.forEach(function (se) {
      var pts = se.data.map(function (v, i) { return [L + i * iw / (n - 1), T + ih - v / max * ih]; });
      if (se.area) { s += '<path d="M' + pts[0][0] + ' ' + (T + ih) + ' L' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L') + ' L' + pts[pts.length - 1][0] + ' ' + (T + ih) + 'Z" fill="' + se.color + '" opacity=".12"/>'; }
      s += '<polyline points="' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '" fill="none" stroke="' + se.color + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>';
      var lp = pts[pts.length - 1]; s += '<circle cx="' + lp[0] + '" cy="' + lp[1] + '" r="4" fill="' + se.color + '"/>';
      pts.forEach(function (p, i) { s += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="9" fill="transparent"><title>' + esc(se.name) + ', ' + esc(labels[i]) + ': ' + se.data[i] + '</title></circle>'; });
    });
    return s + '</svg>';
  };

  C.spark = function (data, color) {
    var W = 84, H = 26, max = Math.max.apply(null, data), min = Math.min.apply(null, data), n = data.length;
    var pts = data.map(function (v, i) { return (i * (W - 4) / (n - 1) + 2).toFixed(1) + ',' + (H - 3 - (max === min ? 0.5 : (v - min) / (max - min)) * (H - 6)).toFixed(1); }).join(' ');
    return '<svg class="spark" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-hidden="true"><polyline points="' + pts + '" fill="none" stroke="' + (color || COL.teal) + '" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  };

  // воронка по стадиям: rows [{label, value, color, sub}]
  C.funnel = function (rows, o) {
    o = o || {}; var W = o.w || 520, rh = 34, lw = 140; var H = rows.length * rh + 6; var mx = Math.max.apply(null, rows.map(function (r) { return r.value; })) || 1;
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" ' + F + ' role="img" aria-label="Заявки по стадиям">';
    rows.forEach(function (r, i) {
      var y = 3 + i * rh, w = Math.max(r.value ? 14 : 0, r.value / mx * (W - lw - 40));
      s += '<text x="0" y="' + (y + 14) + '" font-size="11.5" fill="#10242f" font-weight="600">' + esc(r.label) + '</text><text x="0" y="' + (y + 27) + '" font-size="10" fill="#667e8a">' + esc(r.sub || '') + '</text>';
      s += '<path d="M' + lw + ' ' + (y + 4) + 'h' + w + 'l8 11l-8 11h-' + w + 'z" fill="' + r.color + '" stroke="#10242f" stroke-width="1.5"><title>' + esc(r.label) + ': ' + r.value + '</title></path>';
      s += '<text x="' + (lw + 10) + '" y="' + (y + 20) + '" font-size="12.5" font-weight="700" fill="#10242f" ' + F + '>' + r.value + '</text>';
    });
    return s + '</svg>';
  };

  // плиточная схема (шестиугольники). vals: id -> {v, text, sub, mos}; o.scale: функция цвета
  C.tiles = function (districts, vals, o) {
    o = o || {}; var R = 44, w = Math.sqrt(3) * R, pad = 12;
    var maxCol = 0, maxRow = 0; districts.forEach(function (d) { if (d.col > maxCol) maxCol = d.col; if (d.row > maxRow) maxRow = d.row; });
    var W = (maxCol + 1.6) * w + pad * 2, H = (maxRow * 1.5 + 2) * R + pad * 2;
    var s = '<svg viewBox="0 0 ' + W.toFixed(0) + ' ' + H.toFixed(0) + '" width="100%" role="img" aria-label="Схема районов (условная)" ' + F + '>';
    s += '<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#fbe7e0"/><line x1="0" y1="0" x2="0" y2="6" stroke="#ecd3cb" stroke-width="2"/></pattern></defs>';
    districts.forEach(function (d) {
      var cx = pad + w / 2 + d.col * w + (d.row % 2 ? w / 2 : 0), cy = pad + R + d.row * 1.5 * R;
      var pts = []; for (var i = 0; i < 6; i++) { var a = Math.PI / 180 * (60 * i - 30); pts.push((cx + (R - 2) * Math.cos(a)).toFixed(1) + ',' + (cy + (R - 2) * Math.sin(a)).toFixed(1)); }
      var v = vals[d.id], fill = 'url(#hatch)', tc = '#667e8a', sel = o.sel === d.id;
      if (v && v.mos) { fill = v.color; tc = v.dark ? '#fff' : '#10242f'; }
      s += '<g data-act="tile" data-id="' + d.id + '" style="cursor:pointer" tabindex="0" role="button" aria-label="' + esc(d.name) + '"><polygon points="' + pts.join(' ') + '" fill="' + fill + '" stroke="' + (sel ? '#10242f' : '#fff') + '" stroke-width="' + (sel ? 3 : 2) + '"/>';
      s += '<text x="' + cx + '" y="' + (cy - 3) + '" text-anchor="middle" font-size="11" font-weight="700" fill="' + tc + '">' + esc(d.name) + '</text>';
      s += '<text x="' + cx + '" y="' + (cy + 14) + '" text-anchor="middle" font-size="13" font-family="Bahnschrift,Segoe UI,sans-serif" font-weight="700" fill="' + tc + '">' + esc(v && v.mos ? v.text : 'нет МО') + '</text>';
      s += '<title>' + esc(d.name) + (v && v.mos ? ': ' + v.sub : ': МО не подключены') + '</title></g>';
    });
    return s + '</svg>';
  };
})();
