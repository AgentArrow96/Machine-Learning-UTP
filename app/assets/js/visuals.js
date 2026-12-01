// Visual helpers
const ML_VIS = {};
const V = {
    FONT: "Kalam, 'Segoe Print', 'Comic Sans MS', cursive",
    C: {
        sky: '#0284c7', skyS: '#e0f2fe', lime: '#65a30d', limeS: '#ecfccb', indigo: '#4f46e5', indigoS: '#e0e7ff',
        rose: '#e11d48', roseS: '#ffe4e6', amber: '#d97706', amberS: '#fef3c7', green: '#059669', greenS: '#d1fae5',
        violet: '#7c3aed', violetS: '#ede9fe', slate: '#475569', slateS: '#f1f5f9', ink: '#1e293b', red: '#dc2626',
        orange: '#ea580c', orangeS: '#ffedd5', blue: '#2563eb', blueS: '#dbeafe', teal: '#0d9488', fuchsia: '#c026d3', cyan: '#0891b2'
    },
    rng(seed) {
        let a = seed >>> 0;
        return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    },
    gauss(r) { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); },
    h(tag, attrs, ...kids) {
        const e = document.createElement(tag);
        for (const [k, v] of Object.entries(attrs || {})) {
            if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
            else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
            else if (k === 'html') e.innerHTML = v;
            else e.setAttribute(k, v);
        }
        for (const c of kids.flat()) if (c != null) e.append(c.nodeType ? c : document.createTextNode(String(c)));
        return e;
    },
    s(tag, attrs, ...kids) {
        const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
        for (const [k, v] of Object.entries(attrs || {})) {
            if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
        }
        for (const c of kids.flat()) if (c != null) e.append(c.nodeType ? c : document.createTextNode(String(c)));
        return e;
    },
    svg(w, h, cls) { return V.s('svg', { viewBox: `0 0 ${w} ${h}`, class: 'vis-svg ' + (cls || '') }); },
    // Hand-drawn line
    rough(x1, y1, x2, y2, r, amt = 1) {
        r = r || Math.random;
        const L = Math.hypot(x2 - x1, y2 - y1) || 1, off = Math.min(amt * 1.6, Math.max(0.5, L * 0.012 * amt));
        const j = () => (r() * 2 - 1) * off, dx = x2 - x1, dy = y2 - y1, px = -dy / L, py = dx / L;
        let d = '';
        for (let k = 0; k < 2; k++) {
            const bow = j() * 1.2;
            d += `M${x1 + j()} ${y1 + j()} C${x1 + dx * .35 + px * bow + j()} ${y1 + dy * .35 + py * bow + j()} ${x1 + dx * .7 + px * bow + j()} ${y1 + dy * .7 + py * bow + j()} ${x2 + j()} ${y2 + j()} `;
        }
        return d;
    },
    rline(g, x1, y1, x2, y2, color, width = 1.8, r, extra = {}) {
        const p = V.s('path', Object.assign({ d: extra['stroke-dasharray'] ? `M${x1} ${y1} L${x2} ${y2}` : V.rough(x1, y1, x2, y2, r), fill: 'none', stroke: color || V.C.ink, 'stroke-width': width, 'stroke-linecap': 'round' }, extra));
        g.append(p); return p;
    },
    rrect(g, x, y, w, h, color, fill, r, width = 1.6) {
        if (fill) g.append(V.s('rect', { x: x + 1, y: y + 1, width: Math.max(0, w - 2), height: Math.max(0, h - 2), rx: 4, fill }));
        V.rline(g, x, y, x + w, y, color, width, r); V.rline(g, x + w, y, x + w, y + h, color, width, r);
        V.rline(g, x + w, y + h, x, y + h, color, width, r); V.rline(g, x, y + h, x, y, color, width, r);
    },
    text(g, x, y, str, o = {}) {
        const t = V.s('text', { x, y, 'font-family': V.FONT, 'font-size': o.size || 15, fill: o.color || V.C.ink, 'text-anchor': o.anchor || 'middle', 'dominant-baseline': 'middle', 'font-weight': o.weight || 400 });
        t.textContent = str; g.append(t); return t;
    },
    arrow(g, x1, y1, x2, y2, color, width = 1.8, r) {
        V.rline(g, x1, y1, x2, y2, color, width, r);
        const a = Math.atan2(y2 - y1, x2 - x1);
        for (const s of [-1, 1]) { const b = a + Math.PI - s * 0.45; V.rline(g, x2, y2, x2 + 10 * Math.cos(b), y2 + 10 * Math.sin(b), color, width, r, {}); }
    },
    slider(label, min, max, step, value, onInput, fmt) {
        const out = V.h('output', {}, fmt ? fmt(value) : value);
        const inp = V.h('input', { type: 'range', min, max, step, value });
        inp.addEventListener('input', () => { const v = Number(inp.value); out.textContent = fmt ? fmt(v) : v; onInput(v); });
        const w = V.h('label', { class: 'vis-slider' }, V.h('span', {}, label), inp, out);
        w.input = inp; return w;
    },
    seg(options, value, onChange) {
        const w = V.h('div', { class: 'vis-seg', role: 'group' });
        const btns = options.map(([v, label]) => {
            const b = V.h('button', { type: 'button', class: v === value ? 'on' : '' }, label);
            b.addEventListener('click', () => { btns.forEach(x => x.classList.remove('on')); b.classList.add('on'); onChange(v); });
            return b;
        });
        w.append(...btns); return w;
    },
    btn(label, onClick, cls) { return V.h('button', { type: 'button', class: 'vis-btn ' + (cls || ''), onclick: onClick }, label); },
    fmt(n, d = 2) { return Number.isFinite(n) ? Number(n.toFixed(d)).toLocaleString('en-US', { maximumFractionDigits: d }) : '-'; },
    clear(e) { while (e.firstChild) e.removeChild(e.firstChild); },
    median(a) { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; },
    mean(a) { return a.reduce((x, y) => x + y, 0) / a.length; },
    std(a) { const m = V.mean(a); return Math.sqrt(V.mean(a.map(x => (x - m) ** 2))); },
    quantile(a, q) { const s = [...a].sort((x, y) => x - y), p = (s.length - 1) * q, i = Math.floor(p); return s[i] + (s[Math.min(i + 1, s.length - 1)] - s[i]) * (p - i); },
    svgPoint(svg, e) { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); },
    reduced() { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); },
    // Eased animation: fn(k) for k in 0..1; returns a cancel function
    tween(ms, fn, done) {
        if (V.reduced()) { fn(1); if (done) done(); return () => { }; }
        let start = null, stop = false;
        const step = t => {
            if (stop) return;
            if (start === null) start = t;
            const k = Math.min(1, (t - start) / ms);
            fn(k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
            if (k < 1) requestAnimationFrame(step); else if (done) done();
        };
        requestAnimationFrame(step);
        return () => { stop = true; };
    },
    // Step rail with Prev / Play / Next (same pattern as the gp results app walkthrough)
    stepper(host, steps, opt = {}) {
        let i = 0, timer = null;
        const rail = V.h('div', { class: 'vis-steps' }), title = V.h('b', { class: 'vis-step-title' }), text = V.h('p', { class: 'vis-readout' });
        const count = V.h('span', { class: 'vis-note' });
        const stop = () => { clearInterval(timer); timer = null; play.textContent = 'Play'; };
        const go = k => {
            i = Math.max(0, Math.min(steps.length - 1, k));
            [...rail.children].forEach((b, j) => { b.classList.toggle('on', j === i); b.classList.toggle('done', j < i); });
            title.textContent = steps[i].title; text.innerHTML = steps[i].text || '';
            count.textContent = 'Step ' + (i + 1) + ' of ' + steps.length;
            if (steps[i].draw) steps[i].draw(i);
            renderMath(text);
        };
        const play = V.btn('Play', () => {
            if (timer) { stop(); return; }
            if (i >= steps.length - 1) go(0);
            play.textContent = 'Pause';
            timer = setInterval(() => { if (i >= steps.length - 1) stop(); else go(i + 1); }, opt.ms || 1700);
        });
        steps.forEach((s, k) => rail.append(V.h('button', { type: 'button', class: 'vis-step', title: s.title, onclick: () => { stop(); go(k); } }, String(k + 1))));
        host.append(rail, V.h('div', { class: 'vis-row' }, V.btn('← Prev', () => { stop(); go(i - 1); }), play, V.btn('Next →', () => { stop(); go(i + 1); }), count), title, text);
        go(opt.start || 0);
        return { go, get index() { return i; } };
    },
    // Horizontal bars with hover tooltips (same idea as the gp results app bar chart)
    hbars(svg, items, o = {}) {
        const x0 = o.x0 ?? 150, y0 = o.y0 ?? 10, w = o.w ?? 320, rh = o.rowH ?? 22, max = o.max ?? Math.max(...items.map(d => d.value), 1e-9);
        items.forEach((d, k) => {
            const y = y0 + k * rh, len = Math.max(2, w * Math.max(0, d.value) / max);
            const g = V.s('g', { opacity: d.dim ? 0.35 : 1 });
            g.append(V.s('title', {}, d.tip || (d.label + ': ' + d.value)));
            g.append(V.s('rect', { x: x0, y: y + 3, width: w, height: rh - 8, rx: 4, fill: '#f1f5f9' }));
            g.append(V.s('rect', { x: x0, y: y + 3, width: len, height: rh - 8, rx: 4, fill: d.color || V.C.sky }));
            V.text(g, x0 - 8, y + rh / 2 + 4, d.label, { size: o.size || 12, anchor: 'end', color: d.dim ? '#94a3b8' : '#334155' });
            if (d.text !== '') V.text(g, x0 + len + 6, y + rh / 2 + 4, d.text ?? V.fmt(d.value, 3), { size: (o.size || 12) - 1, anchor: 'start', color: '#64748b' });
            svg.append(g);
        });
    },

    // 3D helpers
    _three: null,
    three() {
        if (window.THREE) return Promise.resolve(window.THREE);
        if (!V._three) V._three = new Promise((res, rej) => {
            const sc = document.createElement('script');
            sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
            sc.onload = () => res(window.THREE); sc.onerror = rej; document.head.append(sc);
        });
        return V._three;
    },
    async scene3d(host, opt = {}) {
        let THREE;
        try { THREE = await V.three(); } catch (e) { host.append(V.h('p', { class: 'vis-note' }, '3D view needs an internet connection to load three.js.')); return null; }
        const canvas = V.h('canvas', { class: 'vis-canvas3d', 'aria-label': opt.label || '3D view' });
        host.append(canvas);
        let renderer;
        try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { canvas.remove(); host.append(V.h('p', { class: 'vis-note' }, 'WebGL is not available in this browser.')); return null; }
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(40, 1.6, 0.1, 100);
        scene.add(new THREE.AmbientLight(0xffffff, 0.75));
        const dl = new THREE.DirectionalLight(0xffffff, 0.55); dl.position.set(3, 5, 4); scene.add(dl);
        const target = new THREE.Vector3(...(opt.target || [0, 0, 0]));
        let theta = opt.theta ?? 0.8, phi = opt.phi ?? 1.05, radius = opt.radius ?? 6, needs = true, visible = false, auto = opt.autoRotate ?? true;
        const frameFns = [];
        const place = () => { camera.position.set(target.x + radius * Math.sin(phi) * Math.cos(theta), target.y + radius * Math.cos(phi), target.z + radius * Math.sin(phi) * Math.sin(theta)); camera.lookAt(target); };
        const resize = () => { const w = host.clientWidth || 600, h = Math.round(w / (opt.aspect || 1.7)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); needs = true; };
        let drag = null;
        canvas.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; auto = false; canvas.setPointerCapture(e.pointerId); });
        canvas.addEventListener('pointermove', e => { if (!drag) return; theta += (e.clientX - drag[0]) * 0.01; phi = Math.min(2.9, Math.max(0.2, phi - (e.clientY - drag[1]) * 0.01)); drag = [e.clientX, e.clientY]; needs = true; });
        canvas.addEventListener('pointerup', () => { drag = null; });
        const zoom = d => { radius = Math.min(18, Math.max(2.5, radius * d)); needs = true; };
        const bar = V.h('div', { class: 'vis-row vis-3dbar' }, V.btn('+ zoom', () => zoom(0.85)), V.btn('- zoom', () => zoom(1.18)), V.btn('⟳ auto-rotate', () => { auto = !auto; needs = true; }), V.h('span', { class: 'vis-note' }, 'Drag to rotate'));
        host.append(bar);
        new IntersectionObserver(es => es.forEach(x => { visible = x.isIntersecting; if (visible) { resize(); loop(); } })).observe(canvas);
        window.addEventListener('resize', resize);
        let last = 0;
        function loop(t = 0) {
            if (!visible) return;
            const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
            if (auto) { theta += dt * 0.25; needs = true; }
            frameFns.forEach(f => { if (f(dt)) needs = true; });
            if (needs) { place(); renderer.render(scene, camera); needs = false; }
            requestAnimationFrame(loop);
        }
        resize();
        return { THREE, scene, camera, renderer, dirty: () => { needs = true; }, onFrame: f => frameFns.push(f) };
    },
    label3d(THREE, text, color = '#1e293b', size = 0.35) {
        const c = document.createElement('canvas'), ctx = c.getContext('2d'), fs = 64;
        ctx.font = `700 ${fs}px Kalam, 'Segoe Print', cursive`;
        const w = Math.ceil(ctx.measureText(text).width) + 24; c.width = w; c.height = fs + 24;
        ctx.font = `700 ${fs}px Kalam, 'Segoe Print', cursive`; ctx.fillStyle = color; ctx.textBaseline = 'middle'; ctx.fillText(text, 12, c.height / 2 + 4);
        const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4;
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
        sp.scale.set(size * w / c.height, size, 1); sp.renderOrder = 10; return sp;
    },
    line3d(THREE, pts, color, dashed) {
        const g = new THREE.BufferGeometry().setFromPoints(pts.map(p => new THREE.Vector3(...p)));
        const m = dashed ? new THREE.LineDashedMaterial({ color, dashSize: 0.12, gapSize: 0.08 }) : new THREE.LineBasicMaterial({ color });
        const l = new THREE.Line(g, m); if (dashed) l.computeLineDistances(); return l;
    },
    axes3d(THREE, scene, names, size = 2) {
        const col = 0x94a3b8;
        for (let i = 0; i < 3; i++) {
            const a = [0, 0, 0], b = [0, 0, 0]; a[i] = -size; b[i] = size;
            scene.add(V.line3d(THREE, [a, b], col));
            if (names[i]) { const s = V.label3d(THREE, names[i], '#475569', 0.28); s.position.set(b[0] * 1.15, b[1] * 1.15, b[2] * 1.15); scene.add(s); }
        }
    }
};

function initVisuals(root) {
    (root || document).querySelectorAll('.vis-widget:not([data-observed])').forEach(fig => {
        fig.setAttribute('data-observed', '1');
        const io = new IntersectionObserver(es => es.forEach(x => {
            if (!x.isIntersecting || fig.dataset.ready) return;
            io.disconnect();
            const fn = ML_VIS[fig.dataset.vis], host = fig.querySelector('.vis-root');
            if (!fn) { host.textContent = 'Missing visual: ' + fig.dataset.vis; return; }
            try { const r = fn(host); Promise.resolve(r).then(() => { fig.dataset.ready = '1'; renderMath(host); }); }
            catch (e) { console.error('visual ' + fig.dataset.vis, e); host.textContent = 'This visual failed to load.'; }
        }), { rootMargin: '200px' });
        io.observe(fig);
    });
}
// Generated by tools/precompute_l5.py from sklearn load_breast_cancer (569 samples, 30 features).
const L5_DATA = {"names":["mean radius","mean texture","mean perimeter","mean area","mean smoothness","mean compactness","mean concavity","mean concave points","mean symmetry","mean fractal dimension","radius error","texture error","perimeter error","area error","smoothness error","compactness error","concavity error","concave points error","symmetry error","fractal dimension error","worst radius","worst texture","worst perimeter","worst area","worst smoothness","worst compactness","worst concavity","worst concave points","worst symmetry","worst fractal dimension"],"chi2":[266.1,93.9,2011.1,53991.66,0.15,5.4,19.71,10.54,0.26,0.0,34.68,0.01,250.57,8758.5,0.0,0.61,1.04,0.31,0.0,0.01,491.69,174.45,3665.04,112598.43,0.4,19.31,39.52,13.49,1.3,0.23],"rfeOrder":[25,8,16,4,11,17,9,29,14,18,19,2,1,6,0,28,5,12,3,24,15,26,13,7,22,21,10,20,27,23],"chi15":[0,1,2,3,6,10,12,13,20,21,22,23,25,26,27],"rfe15":[3,5,7,10,12,13,15,20,21,22,23,24,26,27,28],"overlap":10,"importance":[0.0348,0.0152,0.068,0.0605,0.008,0.0116,0.0669,0.107,0.0034,0.0026,0.0143,0.0037,0.0101,0.0296,0.0047,0.0056,0.0058,0.0038,0.0035,0.0059,0.0828,0.0175,0.0808,0.1394,0.0122,0.0199,0.0373,0.1322,0.0082,0.0045],"accByK":[89.1,90.34,92.26,93.85,93.85,94.38,94.2,94.2,94.2,93.85,94.56,94.38,94.2,94.2,94.03,95.78,95.78,95.96,96.49,96.66,96.84,96.84,96.84,96.84,96.84,96.84,96.84,96.66,96.66,96.66]};
// Lecture 1 visuals
ML_VIS.l1_clusters3d = async function (root) {
    const r = V.rng(7), centres = [[-1.1, -0.7, 0.9], [1.0, 0.9, 0.2], [0.2, -0.9, -1.1]], pts = [];
    centres.forEach(c => { for (let i = 0; i < 30; i++) pts.push(c.map(v => v + V.gauss(r) * 0.33)); });
    const info = V.h('p', { class: 'vis-readout' }, 'Unlabelled customers: nobody told the algorithm who is a budget, regular or premium shopper.');
    const ctl = V.h('div', { class: 'vis-row' });
    root.append(ctl, info);
    const S = await V.scene3d(root, { radius: 7.5, label: 'Customers in 3D: spend, visits, basket size' });
    if (!S) return;
    const { THREE, scene } = S;
    V.axes3d(THREE, scene, ['spend', 'visits', 'basket'], 2);
    const geo = new THREE.SphereGeometry(0.07, 14, 10), grey = 0x94a3b8, cols = [0x0284c7, 0xe11d48, 0x059669];
    const meshes = pts.map(p => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: grey })); m.position.set(...p); scene.add(m); return m; });
    const cgeo = new THREE.OctahedronGeometry(0.17);
    // Starting centres
    const START = [[-0.3, 0.6, 1.6], [1.8, 0.0, -0.6], [-0.6, -1.8, -1.4]];
    let cents = [], cmesh = [], trails = [], iter = 0, timer = null, phase = 'assign', done = false;
    function reset() {
        clearInterval(timer); iter = 0; phase = 'assign'; done = false; meshes.forEach(m => m.material.color.setHex(grey));
        cmesh.forEach(m => scene.remove(m)); trails.forEach(t => scene.remove(t)); cmesh = []; trails = []; cents = [];
        info.textContent = 'Unlabelled customers: nobody told the algorithm who is a budget, regular or premium shopper.'; S.dirty();
    }
    function step() {
        if (done) return true;
        if (!cents.length) {
            cents = START.map(c => [...c]);
            cmesh = cents.map((c, k) => { const m = new THREE.Mesh(cgeo, new THREE.MeshLambertMaterial({ color: cols[k] })); m.position.set(...c); m.userData.goal = [...c]; scene.add(m); return m; });
            info.textContent = 'Start: three centres (◆) placed at random positions, away from the real groups.'; S.dirty();
            return false;
        }
        if (phase === 'assign') {
            const lab = pts.map(p => { let b = 0, bd = 1e9; cents.forEach((c, k) => { const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (d < bd) { bd = d; b = k; } }); return b; });
            lab.forEach((k, i) => meshes[i].material.color.setHex(cols[k]));
            cmesh.forEach(m => m.userData.lab = lab);
            iter++; phase = 'update'; S.dirty();
            info.textContent = `Iteration ${iter} · assign: every customer joins its nearest centre (colour = group).`;
            return false;
        }
        const lab = cmesh[0].userData.lab;
        let moved = 0;
        cents = cents.map((c, k) => {
            const mine = pts.filter((_, i) => lab[i] === k); if (!mine.length) return c;
            const n = [0, 1, 2].map(d => V.mean(mine.map(p => p[d]))), dist = Math.hypot(n[0] - c[0], n[1] - c[1], n[2] - c[2]);
            moved += dist;
            if (dist > 0.01) { const t = V.line3d(THREE, [c, n], cols[k], true); scene.add(t); trails.push(t); }
            cmesh[k].userData.goal = n; return n;
        });
        phase = 'assign'; S.dirty();
        done = moved < 0.01;
        info.textContent = done ? `Converged after ${iter} iterations - the centres stopped moving: three groups discovered without any labels.`
            : `Iteration ${iter} · update: each centre moves to the average of its group (dashed trail = how far it moved: ${V.fmt(moved, 2)}).`;
        return done;
    }
    S.onFrame(() => {
        let moving = false;
        cmesh.forEach(m => { const g = m.userData.goal, p = m.position; if (!g) return; const dx = g[0] - p.x, dy = g[1] - p.y, dz = g[2] - p.z; if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 0.002) { p.x += dx * 0.12; p.y += dy * 0.12; p.z += dz * 0.12; moving = true; } m.rotation.y += 0.03; });
        return moving || cmesh.length > 0;
    });
    ctl.append(V.btn('Run k-means (k = 3)', () => { reset(); step(); timer = setInterval(() => { if (step()) clearInterval(timer); }, 1100); }, 'primary'), V.btn('Step', () => step()), V.btn('Reset', reset));
};

ML_VIS.l1_knn = function (root) {
    const W = 520, H = 320, r = V.rng(3), pts = [];
    for (let i = 0; i < 18; i++) pts.push({ x: 0.55 + V.gauss(r) * 0.15, y: 0.6 + V.gauss(r) * 0.15, c: 1 });
    for (let i = 0; i < 18; i++) pts.push({ x: 0.3 + V.gauss(r) * 0.14, y: 0.3 + V.gauss(r) * 0.13, c: 0 });
    pts.forEach(p => { p.x = Math.min(.97, Math.max(.03, p.x)); p.y = Math.min(.97, Math.max(.03, p.y)); });
    // Linear boundary
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0];
    pts.forEach(p => { const f = [1, p.x, p.y], t = p.c ? 1 : -1; for (let i = 0; i < 3; i++) { b[i] += f[i] * t; for (let j = 0; j < 3; j++) A[i][j] += f[i] * f[j]; } });
    const w = solve(A, b);
    let q = { x: 0.48, y: 0.45 }, k = 5, showModel = false;
    const svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    const sx = x => 40 + x * (W - 60), sy = y => H - 30 - y * (H - 50);
    svg.addEventListener('click', e => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const p = pt.matrixTransform(svg.getScreenCTM().inverse()); q = { x: Math.min(1, Math.max(0, (p.x - 40) / (W - 60))), y: Math.min(1, Math.max(0, (H - 30 - p.y) / (H - 50))) }; draw(); });
    root.append(V.h('div', { class: 'vis-row' }, V.slider('k neighbours', 1, 9, 2, k, v => { k = v; draw(); }), V.seg([[false, 'Instance-based (KNN)'], [true, '+ Model-based line']], false, v => { showModel = v; draw(); })), svg, read,
        V.h('p', { class: 'vis-note' }, 'Click anywhere to place a new student. Blue = enjoyed ML, red = did not.'));
    function draw() {
        V.clear(svg); const rr = V.rng(11);
        V.arrow(svg, 40, H - 30, W - 10, H - 30, '#94a3b8', 1.4, rr); V.arrow(svg, 40, H - 30, 40, 10, '#94a3b8', 1.4, rr);
        V.text(svg, W - 80, H - 12, 'likes programming →', { size: 13, color: '#64748b' });
        V.text(svg, 50, 18, '↑ likes statistics', { size: 13, color: '#64748b', anchor: 'start' });
        if (showModel) { const y0 = -(w[0] + w[1] * 0) / w[2], y1 = -(w[0] + w[1] * 1) / w[2]; V.rline(svg, sx(0), sy(y0), sx(1), sy(y1), V.C.amber, 2.4, rr); }
        const near = pts.map(p => ({ p, d: Math.hypot(p.x - q.x, p.y - q.y) })).sort((a, c) => a.d - c.d).slice(0, k);
        near.forEach(n => V.rline(svg, sx(q.x), sy(q.y), sx(n.p.x), sy(n.p.y), '#94a3b8', 1.2, rr, { 'stroke-dasharray': '4 4' }));
        pts.forEach(p => svg.append(V.s('circle', { cx: sx(p.x), cy: sy(p.y), r: 6, fill: p.c ? V.C.sky : V.C.rose, stroke: '#fff', 'stroke-width': 1.5 })));
        const votes = near.filter(n => n.p.c).length, pred = votes * 2 > k;
        svg.append(V.s('path', { d: `M${sx(q.x)} ${sy(q.y) - 11} l11 11 l-11 11 l-11 -11 z`, fill: pred ? V.C.sky : V.C.rose, stroke: V.C.ink, 'stroke-width': 2 }));
        const mPred = w[0] + w[1] * q.x + w[2] * q.y > 0;
        read.innerHTML = `<b>Instance-based:</b> ${votes} of ${k} nearest students enjoyed ML → predict <b>${pred ? 'enjoys ML' : "doesn't"}</b>.` +
            (showModel ? ` &nbsp;|&nbsp; <b>Model-based:</b> the point is on the ${mPred ? 'blue' : 'red'} side of the learned line → <b>${mPred ? 'enjoys ML' : "doesn't"}</b> (no stored examples needed).` : '');
    }
    draw();
};

function solve(A, b) {
    const n = b.length, M = A.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < n; c++) {
        let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
        [M[c], M[p]] = [M[p], M[c]];
        if (Math.abs(M[c][c]) < 1e-14) continue;
        for (let r = 0; r < n; r++) { if (r === c) continue; const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    return M.map((r, i) => r[n] / (r[i] || 1e-14));
}

ML_VIS.l1_overfit = function (root) {
    const r = V.rng(21), f = x => Math.sin(2.6 * x) * 0.8 + 0.3 * x;
    const mk = n => Array.from({ length: n }, () => { const x = r() * 2 - 1; return { x, y: f(x) + V.gauss(r) * 0.22 }; });
    const train = mk(12), test = mk(30);
    const fit = d => { const n = d + 1, A = Array.from({ length: n }, () => Array(n).fill(0)), b = Array(n).fill(0); train.forEach(p => { const v = Array.from({ length: n }, (_, i) => p.x ** i); for (let i = 0; i < n; i++) { b[i] += v[i] * p.y; for (let j = 0; j < n; j++) A[i][j] += v[i] * v[j]; } }); for (let i = 0; i < n; i++) A[i][i] += 1e-9; return solve(A, b); };
    const pred = (c, x) => c.reduce((s, ci, i) => s + ci * x ** i, 0);
    const mse = (c, set) => V.mean(set.map(p => (pred(c, p.x) - p.y) ** 2));
    const D = 11, models = [], errs = [];
    for (let d = 1; d <= D; d++) { const c = fit(d); models[d] = c; errs[d] = [mse(c, train), mse(c, test)]; }
    let deg = 3;
    const W = 560, H = 300, svg = V.svg(W, H), curve = V.svg(300, 300), read = V.h('p', { class: 'vis-readout' });
    root.append(V.h('div', { class: 'vis-row' }, V.slider('Model complexity (polynomial degree)', 1, D, 1, deg, v => { deg = v; draw(); })),
        V.h('div', { class: 'vis-split' }, svg, curve), read,
        V.h('p', { class: 'vis-note' }, '● training points (the model sees these) · ○ test points (unseen). Errors are mean squared error.'));
    // Fit the y-axis to all points so none are cut off
    const ys = train.concat(test).map(p => p.y), yLo = Math.min(...ys) - 0.15, yHi = Math.max(...ys) + 0.15, PAD = 14;
    const sx = x => 30 + (x + 1) / 2 * (W - 50), sy = y => PAD + (yHi - y) / (yHi - yLo) * (H - 2 * PAD);
    function draw() {
        V.clear(svg); V.clear(curve); const rr = V.rng(5);
        V.rline(svg, 20, sy(0), W - 10, sy(0), '#e2e8f0', 1, rr);
        let d = ''; for (let i = 0; i <= 200; i++) { const x = -1 + 2 * i / 200, y = Math.max(yLo - 1, Math.min(yHi + 1, pred(models[deg], x))); d += (i ? 'L' : 'M') + sx(x) + ' ' + sy(y); }
        svg.append(V.s('path', { d, fill: 'none', stroke: deg <= 2 ? V.C.violet : deg >= 8 ? V.C.rose : V.C.green, 'stroke-width': 3, 'stroke-linecap': 'round' }));
        test.forEach(p => svg.append(V.s('circle', { cx: sx(p.x), cy: sy(p.y), r: 4.5, fill: '#fff', stroke: V.C.amber, 'stroke-width': 2 })));
        train.forEach(p => svg.append(V.s('circle', { cx: sx(p.x), cy: sy(p.y), r: 5.5, fill: V.C.sky })));
        const lg = v => Math.log10(Math.max(v, 1e-4)), lo = -2.2, hi = 1.2, cx = d => 40 + (d - 1) / (D - 1) * 240, cy = v => 250 - (Math.max(lo, Math.min(hi, lg(v))) - lo) / (hi - lo) * 220;
        V.arrow(curve, 40, 252, 290, 252, '#94a3b8', 1.2, rr); V.arrow(curve, 40, 252, 40, 20, '#94a3b8', 1.2, rr);
        V.text(curve, 165, 278, 'model complexity →', { size: 13, color: '#64748b' });
        V.text(curve, 22, 130, 'error', { size: 13, color: '#64748b' });
        [[0, V.C.sky, 'training'], [1, V.C.amber, 'test']].forEach(([k, col, name]) => {
            let p = ''; for (let dd = 1; dd <= D; dd++) p += (dd > 1 ? 'L' : 'M') + cx(dd) + ' ' + cy(errs[dd][k]);
            curve.append(V.s('path', { d: p, fill: 'none', stroke: col, 'stroke-width': 2.5 }));
            V.text(curve, 292, cy(errs[D][k]) + (k ? -10 : 10), name, { size: 13, color: col, anchor: 'end' });
        });
        curve.append(V.s('line', { x1: cx(deg), x2: cx(deg), y1: 20, y2: 252, stroke: V.C.ink, 'stroke-dasharray': '4 4' }));
        const best = errs.reduce((b, e, i) => (e && (!b || e[1] < errs[b][1]) ? i : b), 0);
        V.text(curve, cx(best), 14, 'sweet spot', { size: 12, color: V.C.green });
        const [tr, te] = errs[deg];
        const verdict = deg <= 2 ? '<b style="color:#7c3aed">Underfitting</b> - too simple: both errors are high.' : te > 3 * Math.max(tr, 0.02) && deg >= 6 ? '<b style="color:#e11d48">Overfitting</b> - the curve chases the training points; test error grows.' : '<b style="color:#059669">Good generalization</b> - captures the trend, not the noise.';
        read.innerHTML = `Degree ${deg}: training error <b>${V.fmt(tr, 3)}</b>, test error <b>${V.fmt(te, 3)}</b>. ${verdict}`;
    }
    draw();
};
// Lecture 10 - deep learning widgets

// An RNN unrolled: the same weights at every step, and how far back the influence reaches
ML_VIS.l10_rnn = function (root) {
    let wx = 0.8, wh = 0.5, b = 0.1, h0 = 0.2, xs = [0.5, -0.4, 0.9, 0.2];
    const W = 640, H = 270, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    const inp = V.h('input', { class: 'vis-input', value: xs.join(', '), size: 18, 'aria-label': 'Input sequence' });
    inp.addEventListener('input', () => { const v = inp.value.split(/[ ,;]+/).map(Number).filter(Number.isFinite).slice(0, 6); if (v.length) { xs = v; draw(); } });
    root.append(V.h('div', { class: 'vis-row' }, V.slider('W_x', -2, 2, 0.05, wx, v => { wx = v; draw(); }, v => Number(v).toFixed(2)), V.slider('W_h', -2, 2, 0.05, wh, v => { wh = v; draw(); }, v => Number(v).toFixed(2)),
        V.slider('b_h', -1, 1, 0.05, b, v => { b = v; draw(); }, v => Number(v).toFixed(2))), V.h('div', { class: 'vis-row' }, V.h('label', {}, 'inputs x₁...x_T: ', inp), V.btn('Slide 21 example', () => { wx = 0.8; wh = 0.5; b = 0.1; xs = [0.5, -0.4, 0.9, 0.2]; inp.value = xs.join(', '); draw(); })), svg, read);
    function draw() {
        V.clear(svg); const rr = V.rng(7), n = xs.length, hs = [h0], zs = [];
        xs.forEach((x, t) => { const z = wx * x + wh * hs[t] + b; zs.push(z); hs.push(Math.tanh(z)); });
        const cx = t => 90 + t * (520 / n) + 30;
        V.rrect(svg, 10, 100, 54, 44, '#94a3b8', '#f8fafc', rr); V.text(svg, 37, 114, 'h₀', { size: 13 }); V.text(svg, 37, 132, V.fmt(h0, 2), { size: 13, weight: 700 });
        xs.forEach((x, t) => {
            const X = cx(t);
            V.rrect(svg, X - 40, 92, 80, 60, V.C.blue, V.C.blueS, rr);
            V.text(svg, X, 108, 'tanh', { size: 12, color: '#475569' }); V.text(svg, X, 128, 'h' + (t + 1) + ' = ' + V.fmt(hs[t + 1], 3), { size: 13, weight: 700, color: V.C.blue });
            V.text(svg, X, 145, 'z = ' + V.fmt(zs[t], 2), { size: 10.5, color: '#64748b' });
            V.arrow(svg, X, 222, X, 156, '#64748b', 1.4, rr); V.text(svg, X, 238, 'x' + (t + 1) + ' = ' + x, { size: 13 });
            V.arrow(svg, X - (t ? 520 / n - 40 : X - 64), 122, X - 42, 122, V.C.orange, 1.8, rr);
            V.arrow(svg, X, 90, X, 50, '#94a3b8', 1.2, rr); V.text(svg, X, 40, 'ŷ' + (t + 1), { size: 12, color: '#94a3b8' });
        });
        V.text(svg, 320, 18, 'same W_x, W_h, b_h in every box - the orange arrow carries the hidden state', { size: 12, color: '#64748b' });
        let sens = 1; for (let t = 1; t < n; t++) sens *= wh * (1 - hs[t + 1] ** 2);
        read.innerHTML = `Step 1: $z_1 = ${V.fmt(wx, 2)}(${xs[0]}) + ${V.fmt(wh, 2)}(${h0}) + ${V.fmt(b, 2)} = ${V.fmt(zs[0], 3)}$, so $h_1=\\tanh(${V.fmt(zs[0], 3)})\\approx${V.fmt(hs[1], 3)}$. ` +
            `How much does $h_${n}$ still react to a change in $h_1$? Backpropagation through time multiplies one factor $W_h(1-h_t^2)$ per step: ${V.fmt(sens, 4)}. ` + (Math.abs(sens) < 0.05 ? 'Almost nothing survives - the early input is effectively forgotten (vanishing).' : Math.abs(sens) > 2 ? 'The factor grows - gradients could explode.' : 'Some influence survives over this short sequence.');
        renderMath(read);
    }
    draw();
};

// Repeated factors: vanishing, exploding and clipping
ML_VIS.l10_vanish = function (root) {
    let f = 0.5, T = 20, clip = false, lstm = false;
    const W = 600, H = 280, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    const cb = (lab, on) => { const c = V.h('input', { type: 'checkbox' }); c.addEventListener('change', () => on(c.checked)); return V.h('label', {}, c, ' ' + lab); };
    root.append(V.h('div', { class: 'vis-row' }, V.slider('factor per step', 0.3, 1.5, 0.05, f, v => { f = v; draw(); }, v => Number(v).toFixed(2)), V.slider('steps back', 2, 40, 1, T, v => { T = v; draw(); }),
        cb('clip gradient norm at 5', v => { clip = v; draw(); }), cb('compare an LSTM path (forget gate 0.95)', v => { lstm = v; draw(); })), svg, read);
    function draw() {
        V.clear(svg); const rr = V.rng(3), x0 = 60, y0 = 240, w = 520, h = 210;
        const lg = v => Math.log10(Math.max(1e-8, v)), Y = v => y0 - (lg(v) + 8) / 12 * h, X = k => x0 + k / T * w;
        V.rline(svg, x0, y0, x0 + w, y0, '#94a3b8', 1.2, rr); V.rline(svg, x0, y0, x0, y0 - h, '#94a3b8', 1.2, rr);
        [1e-8, 1e-6, 1e-4, 1e-2, 1, 1e2, 1e4].forEach(v => { svg.append(V.s('line', { x1: x0, y1: Y(v), x2: x0 + w, y2: Y(v), stroke: '#f1f5f9' })); V.text(svg, x0 - 6, Y(v), v >= 1 ? String(v) : '1e' + Math.round(lg(v)), { size: 10, color: '#94a3b8', anchor: 'end' }); });
        V.text(svg, x0 + w / 2, 268, 'steps back through time', { size: 11, color: '#64748b' });
        const path = (fn, col) => { let d = ''; for (let k = 0; k <= T; k++) d += (k ? 'L' : 'M') + X(k) + ' ' + Y(fn(k)); svg.append(V.s('path', { d, fill: 'none', stroke: col, 'stroke-width': 2.6 })); };
        path(k => clip ? Math.min(5, f ** k) : f ** k, f < 1 ? V.C.rose : f > 1 ? V.C.orange : V.C.slate);
        if (lstm) path(k => 0.95 ** k, V.C.green);
        V.text(svg, x0 + 10, 20, `gradient surviving after k steps = ${V.fmt(f, 2)}^k` + (lstm ? '   (green: 0.95^k along the cell state)' : ''), { size: 12, color: '#334155', anchor: 'start' });
        const end = f ** T;
        read.innerHTML = `After ${T} steps the signal is ${V.fmt(f, 2)}^${T} = <b>${end < 1e-3 || end > 1e4 ? end.toExponential(2) : V.fmt(end, 4)}</b>. ` + (f < 1 ? 'Factors below 1 shrink it towards zero: early inputs barely change the weights (vanishing gradient). Five factors of 0.5 already leave 0.03125.' : f > 1 ? 'Factors above 1 blow it up: updates become unstable (exploding gradient)' + (clip ? ', which clipping caps at 5.' : '; gradient clipping caps the size.') : 'A factor of exactly 1 neither shrinks nor grows.') +
            (lstm ? ' Along the LSTM cell state the factor is the forget gate, so with f ≈ 0.95 about ' + V.fmt(0.95 ** T, 3) + ' survives.' : '');
    }
    draw();
};

// One LSTM step: retain, write, expose
ML_VIS.l10_lstm = function (root) {
    let cp = 0.8, f = 0.9, i = 0.6, cc = 0.5, o = 0.7;
    const W = 640, H = 300, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    const sl = (lab, min, max, v, set) => V.slider(lab, min, max, 0.01, v, x => { set(x); draw(); }, x => Number(x).toFixed(2));
    root.append(V.h('div', { class: 'vis-row' }, sl('old memory c(t-1)', -2, 2, cp, v => cp = v), sl('forget gate f', 0, 1, f, v => f = v), sl('input gate i', 0, 1, i, v => i = v)),
        V.h('div', { class: 'vis-row' }, sl('candidate c̃', -1, 1, cc, v => cc = v), sl('output gate o', 0, 1, o, v => o = v), V.btn('Slide 32 values', () => { [cp, f, i, cc, o] = [0.8, 0.9, 0.6, 0.5, 0.7]; root.querySelectorAll('input[type=range]').forEach((r, k) => { r.value = [cp, f, i, cc, o][k]; r.nextSibling.textContent = Number(r.value).toFixed(2); }); draw(); })), svg, read);
    function draw() {
        V.clear(svg); const rr = V.rng(12), keep = f * cp, write = i * cc, c = keep + write, h = o * Math.tanh(c);
        const box = (x, y, w, hh, t1, t2, col, fill) => { V.rrect(svg, x, y, w, hh, col, fill, rr); V.text(svg, x + w / 2, y + hh / 2 - 9, t1, { size: 13, color: '#475569' }); V.text(svg, x + w / 2, y + hh / 2 + 10, t2, { size: 15, weight: 700, color: col }); };
        // conveyor belt
        V.rline(svg, 20, 60, 620, 60, V.C.blue, 4, rr); V.text(svg, 22, 14, 'cell state = long-term memory (blue line)', { size: 12, color: V.C.blue, anchor: 'start' });
        box(30, 80, 110, 56, 'old c(t-1)', V.fmt(cp, 2), '#475569', '#f8fafc');
        box(170, 30, 110, 60, 'retain f·c', V.fmt(keep, 3), V.C.blue, V.C.blueS);
        box(320, 30, 110, 60, 'write i·c̃', '+ ' + V.fmt(write, 3), V.C.green, V.C.greenS);
        box(470, 30, 130, 60, 'new c(t)', V.fmt(c, 3), V.C.blue, '#fff');
        V.arrow(svg, 535, 92, 535, 160, '#64748b', 1.6, rr);
        box(470, 165, 130, 56, 'tanh(c(t))', V.fmt(Math.tanh(c), 3), '#475569', '#f8fafc');
        box(300, 165, 140, 56, 'expose h = o·tanh(c)', V.fmt(h, 3), V.C.orange, V.C.orangeS);
        V.arrow(svg, 466, 193, 444, 193, '#64748b', 1.6, rr);
        // gate bars
        [['f', f, V.C.blue], ['i', i, V.C.green], ['o', o, V.C.orange]].forEach(([n, v, col], k) => { const x = 40 + k * 70; svg.append(V.s('rect', { x, y: 170, width: 26, height: 100, fill: '#f1f5f9', rx: 4 })); svg.append(V.s('rect', { x, y: 270 - v * 100, width: 26, height: v * 100, fill: col, rx: 4 })); V.text(svg, x + 13, 286, n + ' = ' + V.fmt(v, 2), { size: 11 }); });
        V.text(svg, 115, 160, 'sigmoid gates, 0 to 1', { size: 11, color: '#64748b' });
        read.innerHTML = `$c_t = f_t c_{t-1} + i_t\\tilde c_t = ${V.fmt(f, 2)}(${V.fmt(cp, 2)}) + ${V.fmt(i, 2)}(${V.fmt(cc, 2)}) = ${V.fmt(keep, 3)} + ${V.fmt(write, 3)} = ${V.fmt(c, 3)}$ and $h_t = o_t\\tanh(c_t) = ${V.fmt(o, 2)}\\tanh(${V.fmt(c, 3)}) \\approx ${V.fmt(h, 3)}$. ` +
            (f > 0.95 ? 'A forget gate near 1 carries the old memory almost unchanged - the additive path that helps gradients travel. ' : f < 0.1 ? 'A forget gate near 0 wipes the old memory. ' : '') + (o < 0.15 ? 'A tiny output gate hides the memory from this step without erasing it from the cell state.' : 'The output gate only scales what is exposed; it never changes $c_t$.');
        renderMath(read);
    }
    draw();
};

// Sliding windows become a 3D tensor: samples x time steps x features
ML_VIS.l10_tensor3d = async function (root) {
    const base = [10, 12, 15, 18, 20, 23, 25, 28, 30, 33, 35, 38];
    let w = 3, F = 1;
    const read = V.h('p', { class: 'vis-readout' });
    root.append(V.h('div', { class: 'vis-row' }, V.slider('window length (time steps)', 2, 6, 1, w, v => { w = v; build(); }), V.slider('features per step', 1, 3, 1, F, v => { F = v; build(); })), read);
    const sc = await V.scene3d(root, { radius: 11, phi: 1.0, theta: 0.65, target: [0, 0, 0], label: 'Sequence tensor' });
    if (!sc) return;
    const { THREE, scene } = sc;
    let group = null;
    const cols = [0x2563eb, 0x059669, 0xd97706];
    function build() {
        if (group) scene.remove(group);
        group = new THREE.Group(); scene.add(group);
        const n = base.length - w, s = 0.55;
        for (let a = 0; a < n; a++) for (let t = 0; t < w; t++) for (let f = 0; f < F; f++) {
            const cube = new THREE.Mesh(new THREE.BoxGeometry(s * .9, s * .9, s * .9), new THREE.MeshLambertMaterial({ color: cols[f], transparent: true, opacity: a === 0 ? 0.95 : 0.55 }));
            cube.position.set((t - w / 2) * s, (n / 2 - a) * s, (f - F / 2) * s); group.add(cube);
        }
        const lab = (txt, p, c) => { const l = V.label3d(THREE, txt, c, .32); l.position.set(...p); group.add(l); };
        lab('time steps = ' + w, [0, (n / 2 + 1.3) * s, 0], '#2563eb');
        lab('samples = ' + n, [(-w / 2 - 2.6) * s, 0, 0], '#0f172a');
        lab('features = ' + F, [(w / 2 + 1.6) * s, (n / 2) * s, (F / 2 + .6) * s], '#d97706');
        sc.dirty();
        const wins = []; for (let k = 0; k < Math.min(3, n); k++) wins.push(`[${base.slice(k, k + w).join(', ')}] → ${base[k + w]}`);
        read.innerHTML = `A series of ${base.length} readings with a window of ${w} gives $L-w = ${base.length} - ${w} = ${n}$ samples, so <code>X.shape = (${n}, ${w}, ${F})</code> and <code>y.shape = (${n},)</code>. First windows: ${wins.join('; ')}. ` +
            (F > 1 ? 'Adding measurements at each step (load, humidity...) grows only the last axis.' : 'One measurement per step means the last axis is 1 - <code>[..., None]</code> adds it.') + ' The front slab (solid) is the first sample.';
        renderMath(read);
    }
    build();
};

// Convolution step by step, with stride, padding and ReLU
ML_VIS.l10_conv = function (root) {
    const IMGS = {
        slide: [[1, 1, 1, 0, 0], [0, 1, 1, 1, 0], [0, 0, 1, 1, 1], [0, 0, 1, 1, 0], [0, 1, 1, 0, 0]],
        seven: [[0, 0, 0, 0, 0, 0, 0], [0, 1, 1, 1, 1, 1, 0], [0, 0, 0, 0, 1, 1, 0], [0, 0, 0, 1, 1, 0, 0], [0, 0, 1, 1, 0, 0, 0], [0, 0, 1, 1, 0, 0, 0], [0, 0, 1, 0, 0, 0, 0]]
    };
    const KERNELS = { slide: [[1, 0, 1], [0, 1, 0], [1, 0, 1]], vert: [[1, 0, -1], [1, 0, -1], [1, 0, -1]], horiz: [[1, 1, 1], [0, 0, 0], [-1, -1, -1]], diag: [[1, 0], [0, -1]] };
    let img = 'slide', ker = 'slide', S = 1, pad = 'valid', relu = false, pos = 0, timer = null;
    const W = 640, H = 290, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    const stop = () => { if (timer) { clearInterval(timer); timer = null; play.textContent = 'Play'; } };
    const play = V.btn('Play', () => { if (timer) { stop(); return; } play.textContent = 'Pause'; timer = setInterval(() => { const n = geom().out ** 2; pos = (pos + 1) % n; draw(); if (pos === n - 1) stop(); }, 650); }, 'primary');
    root.append(V.h('div', { class: 'vis-row' }, V.seg([['slide', '5x5 image (slide 54)'], ['seven', '7x7 digit']], img, v => { img = v; pos = 0; draw(); }),
        V.seg([['slide', 'Slide kernel'], ['vert', 'Vertical edge'], ['horiz', 'Horizontal edge'], ['diag', '2x2 (notes)']], ker, v => { ker = v; pos = 0; draw(); })),
        V.h('div', { class: 'vis-row' }, V.seg([['1', 'stride 1'], ['2', 'stride 2']], '1', v => { S = +v; pos = 0; draw(); }), V.seg([['valid', 'VALID'], ['same', 'SAME']], pad, v => { pad = v; pos = 0; draw(); }),
            (() => { const c = V.h('input', { type: 'checkbox' }); c.addEventListener('change', () => { relu = c.checked; draw(); }); return V.h('label', {}, c, ' apply ReLU'); })(),
            V.btn('← Prev', () => { stop(); const n = geom().out ** 2; pos = (pos - 1 + n) % n; draw(); }), play, V.btn('Next →', () => { stop(); const n = geom().out ** 2; pos = (pos + 1) % n; draw(); })), svg, read);
    function geom() { const I = IMGS[img], K = KERNELS[ker], N = I.length, k = K.length, P = pad === 'same' ? Math.floor((k - 1) / 2) + (k % 2 ? 0 : 0) : 0; const out = Math.floor((N + 2 * P - k) / S) + 1; return { I, K, N, k, P, out }; }
    function val(I, r, c, N) { return r < 0 || c < 0 || r >= N || c >= N ? 0 : I[r][c]; }
    function draw() {
        V.clear(svg); const { I, K, N, k, P, out } = geom(), cs = Math.min(36, 250 / (N + 2 * P)), ox = 14, oy = 30;
        const all = []; for (let r = 0; r < out; r++) for (let c = 0; c < out; c++) { let z = 0; for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) z += val(I, r * S - P + a, c * S - P + b, N) * K[a][b]; all.push(relu ? Math.max(0, z) : z); }
        if (pos >= all.length) pos = 0;
        const pr = Math.floor(pos / out), pc = pos % out;
        V.text(svg, ox, 16, 'input' + (P ? ' (padded with zeros)' : ''), { size: 12, color: '#64748b', anchor: 'start' });
        for (let r = -P; r < N + P; r++) for (let c = -P; c < N + P; c++) {
            const inside = r >= 0 && c >= 0 && r < N && c < N, v = val(I, r, c, N), x = ox + (c + P) * cs, y = oy + (r + P) * cs;
            const hit = r >= pr * S - P && r < pr * S - P + k && c >= pc * S - P && c < pc * S - P + k;
            svg.append(V.s('rect', { x, y, width: cs - 2, height: cs - 2, rx: 3, fill: hit ? '#fde68a' : inside ? (v ? '#bfdbfe' : '#f8fafc') : '#f1f5f9', stroke: hit ? V.C.amber : '#e2e8f0', 'stroke-dasharray': inside ? null : '3 2' }));
            V.text(svg, x + cs / 2 - 1, y + cs / 2, String(v), { size: 12, color: inside ? '#334155' : '#94a3b8' });
            if (hit) { const a = r - (pr * S - P), b = c - (pc * S - P); V.text(svg, x + cs - 8, y + 8, 'x' + K[a][b], { size: 8.5, color: V.C.rose }); }
        }
        const kx = 300; V.text(svg, kx, 16, 'filter K', { size: 12, color: '#64748b', anchor: 'start' });
        K.forEach((row, a) => row.forEach((v, b) => { svg.append(V.s('rect', { x: kx + b * 30, y: oy + a * 30, width: 28, height: 28, rx: 3, fill: '#fee2e2', stroke: '#fecaca' })); V.text(svg, kx + b * 30 + 14, oy + a * 30 + 14, String(v), { size: 12, color: V.C.rose }); }));
        const fx = 430, fcs = Math.min(36, 190 / out); V.text(svg, fx, 16, `feature map ${out} x ${out}`, { size: 12, color: '#64748b', anchor: 'start' });
        all.forEach((v, j) => { const r = Math.floor(j / out), c = j % out, x = fx + c * fcs, y = oy + r * fcs, done = j <= pos; svg.append(V.s('rect', { x, y, width: fcs - 2, height: fcs - 2, rx: 3, fill: j === pos ? '#fde68a' : done ? (v > 0 ? '#bbf7d0' : v < 0 ? '#fecdd3' : '#f1f5f9') : '#fff', stroke: '#e2e8f0' })); if (done) V.text(svg, x + fcs / 2 - 1, y + fcs / 2, String(v), { size: 11.5, weight: j === pos ? 700 : 400 }); });
        const terms = []; let z = 0; for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) { const v = val(I, pr * S - P + a, pc * S - P + b, N); z += v * K[a][b]; if (K[a][b]) terms.push(v + '·' + K[a][b]); }
        read.innerHTML = `Output (${pr + 1}, ${pc + 1}): multiply the yellow patch by the filter element-wise and add - ${terms.join(' + ')} = <b>${z}</b>${relu ? ` → ReLU → <b>${Math.max(0, z)}</b>` : ''}. ` +
            `Size: $\\lfloor (N + 2P - K)/S \\rfloor + 1 = \\lfloor (${N} + ${2 * P} - ${k})/${S} \\rfloor + 1 = ${out}$. The same ${k * k} weights (plus one bias) are reused at all ${out * out} positions.`;
        renderMath(read);
    }
    draw();
};

// Max and average pooling on the slide's 4 x 4 map
ML_VIS.l10_pool = function (root) {
    const M = [[12, 20, 30, 0], [8, 12, 2, 0], [34, 70, 37, 4], [112, 100, 25, 12]];
    let mode = 'max', S = 2, pos = 0;
    const W = 600, H = 230, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    root.append(V.h('div', { class: 'vis-row' }, V.seg([['max', 'Max pooling'], ['avg', 'Average pooling']], mode, v => { mode = v; draw(); }), V.seg([['2', '2x2, stride 2'], ['1', '2x2, stride 1']], '2', v => { S = +v; pos = 0; draw(); }),
        V.btn('Next window →', () => { pos++; draw(); }, 'primary')), svg, read);
    function draw() {
        V.clear(svg); const out = Math.floor((4 - 2) / S) + 1, n = out * out; pos %= n;
        const pr = Math.floor(pos / out), pc = pos % out, cs = 44, ox = 30, oy = 20;
        const res = []; for (let r = 0; r < out; r++) for (let c = 0; c < out; c++) { const w = [M[r * S][c * S], M[r * S][c * S + 1], M[r * S + 1][c * S], M[r * S + 1][c * S + 1]]; res.push({ w, v: mode === 'max' ? Math.max(...w) : V.mean(w) }); }
        M.forEach((row, r) => row.forEach((v, c) => { const hit = r >= pr * S && r < pr * S + 2 && c >= pc * S && c < pc * S + 2; svg.append(V.s('rect', { x: ox + c * cs, y: oy + r * cs, width: cs - 3, height: cs - 3, rx: 4, fill: hit ? '#fde68a' : '#f8fafc', stroke: hit ? V.C.amber : '#e2e8f0' })); V.text(svg, ox + c * cs + cs / 2 - 1, oy + r * cs + cs / 2, String(v), { size: 13, weight: hit && mode === 'max' && v === res[pos].v ? 700 : 400 }); }));
        V.arrow(svg, 220, 108, 290, 108, '#64748b', 1.8, V.rng(2));
        const fx = 310, fcs = out === 2 ? 60 : 46;
        res.forEach((o, j) => { const r = Math.floor(j / out), c = j % out; svg.append(V.s('rect', { x: fx + c * fcs, y: oy + r * fcs, width: fcs - 3, height: fcs - 3, rx: 4, fill: j === pos ? '#fde68a' : j < pos ? V.C.blueS : '#fff', stroke: '#e2e8f0' })); if (j <= pos) V.text(svg, fx + c * fcs + fcs / 2, oy + r * fcs + fcs / 2, V.fmt(o.v, 2), { size: 13, weight: 700 }); });
        V.text(svg, fx + out * fcs / 2, oy + out * fcs + 18, `${out} x ${out} output`, { size: 12, color: '#64748b' });
        const o = res[pos];
        read.innerHTML = `Window {${o.w.join(', ')}}: ${mode === 'max' ? 'the largest value is <b>' + o.v + '</b>' : 'the mean is (' + o.w.join(' + ') + ')/4 = <b>' + V.fmt(o.v, 2) + '</b>'}. Pooling has no weights to learn, works on each channel separately (depth unchanged) and, with stride 2, halves height and width. ` +
            (mode === 'max' ? 'Max keeps the strongest response; one big activation dominates.' : 'Average reflects every value in the window.');
    }
    draw();
};

// Softmax and cross-entropy
ML_VIS.l10_softmax = function (root) {
    const names = ['cat', 'dog', 'bird'];
    let z = [2.0, 1.0, 0.1], truth = 0;
    const W = 600, H = 230, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    const sls = names.map((n, k) => V.slider('logit ' + n, -3, 5, 0.1, z[k], v => { z[k] = v; draw(); }, v => Number(v).toFixed(1)));
    const sel = V.h('select', { class: 'vis-input', onchange: e => { truth = +e.target.value; draw(); } }, ...names.map((n, k) => V.h('option', { value: k }, n)));
    root.append(V.h('div', { class: 'vis-row' }, ...sls), V.h('div', { class: 'vis-row' }, V.h('label', {}, 'true class ', sel), V.btn('Slide 72 logits', () => { z = [2.0, 1.0, 0.1]; sls.forEach((s, k) => { s.input.value = z[k]; s.querySelector('output').textContent = z[k].toFixed(1); }); draw(); }),
        V.btn('Notes example: 0, ln 2, ln 7', () => { z = [0, Math.log(2), Math.log(7)]; sls.forEach((s, k) => { s.input.value = z[k]; s.querySelector('output').textContent = z[k].toFixed(2); }); draw(); })), svg, read);
    function draw() {
        V.clear(svg); const e = z.map(Math.exp), S = e.reduce((a, b) => a + b, 0), p = e.map(v => v / S), best = p.indexOf(Math.max(...p));
        names.forEach((n, k) => {
            const y = 30 + k * 62;
            V.text(svg, 70, y + 14, n, { size: 15, weight: 700, anchor: 'end', color: k === truth ? V.C.green : '#334155' });
            V.text(svg, 130, y + 14, 'e^' + V.fmt(z[k], 2) + ' = ' + V.fmt(e[k], 2), { size: 12, color: '#64748b' });
            svg.append(V.s('rect', { x: 200, y, width: 340, height: 28, fill: '#f1f5f9', rx: 5 }));
            svg.append(V.s('rect', { x: 200, y, width: 340 * p[k], height: 28, fill: k === best ? V.C.blue : '#93c5fd', rx: 5 }));
            V.text(svg, 548, y + 14, V.fmt(p[k] * 100, 1) + '%', { size: 13, weight: 700, anchor: 'start' });
        });
        const ce = -Math.log(p[truth]);
        read.innerHTML = `$p_k = e^{z_k}/\\sum_j e^{z_j}$: the exponentials sum to ${V.fmt(S, 3)}, so the probabilities are ${p.map(v => V.fmt(v, 3)).join(', ')} (they sum to 1 and keep the order of the logits). Predicted class: <b>${names[best]}</b>. ` +
            `Cross-entropy for true class ${names[truth]}: $-\\ln(${V.fmt(p[truth], 3)}) = ${V.fmt(ce, 3)}$ - ${ce < 0.5 ? 'small, because the true class already gets most of the probability.' : ce < 1.2 ? 'moderate: training will push the true class\'s logit up.' : 'large: the true class gets little probability, so training pushes its logit up hard.'}`;
        renderMath(read);
    }
    draw();
};

// The MNIST CNN as 3D volumes, with shapes and parameter counts
ML_VIS.l10_cnn3d = async function (root) {
    const LAYERS = [
        { name: 'Input', shape: [28, 28, 1], params: 0, note: '28 x 28 grayscale image' },
        { name: 'Conv2D(16, 3)', shape: [26, 26, 16], params: (3 * 3 * 1 + 1) * 16, note: 'VALID: 28 - 3 + 1 = 26; 16 filters → 16 channels' },
        { name: 'MaxPooling2D(2)', shape: [13, 13, 16], params: 0, note: 'stride 2 halves height and width; depth unchanged' },
        { name: 'Conv2D(32, 3)', shape: [11, 11, 32], params: (3 * 3 * 16 + 1) * 32, note: '13 - 3 + 1 = 11; each filter spans all 16 input channels' },
        { name: 'Flatten', shape: [3872], params: 0, note: '11 x 11 x 32 = 3,872 values, same numbers, new shape' },
        { name: 'Dense(64)', shape: [64], params: (3872 + 1) * 64, note: 'every input connects to every unit' },
        { name: 'Dense(10, softmax)', shape: [10], params: (64 + 1) * 10, note: 'ten logits → ten probabilities' },
    ];
    let sel = 1;
    const read = V.h('p', { class: 'vis-readout' }), tbl = V.h('div', { class: 'vis-table-wrap' });
    const pick = V.seg(LAYERS.map((l, k) => [String(k), l.name]), '1', v => { sel = +v; paint(); });
    root.append(V.h('div', { class: 'vis-row' }, pick), read, tbl);
    const total = LAYERS.reduce((a, l) => a + l.params, 0);
    tbl.append(V.h('table', { class: 'vis-table' }, V.h('thead', {}, V.h('tr', {}, V.h('th', {}, 'Layer'), V.h('th', {}, 'Output shape'), V.h('th', {}, 'Trainable parameters'))),
        V.h('tbody', {}, ...LAYERS.map(l => V.h('tr', {}, V.h('td', {}, l.name), V.h('td', {}, l.shape.join(' x ')), V.h('td', {}, l.params.toLocaleString('en-US')))), V.h('tr', {}, V.h('td', {}, V.h('b', {}, 'Total')), V.h('td', {}, ''), V.h('td', {}, V.h('b', {}, total.toLocaleString('en-US')))))));
    const sc = await V.scene3d(root, { radius: 13, phi: 1.15, theta: 1.2, target: [0, 0, 0], aspect: 1.9, label: 'CNN layer volumes' });
    const boxes = [];
    function paint() {
        const l = LAYERS[sel];
        read.innerHTML = `<b>${l.name}</b>: output ${l.shape.join(' x ')}. ${l.note}. Parameters: ${l.params ? l.params.toLocaleString('en-US') : 'none (no learned weights)'}.` + (sel === 1 ? ' A conv layer has (K·K·C_in + 1)·C_out = (3·3·1 + 1)·16 = 160 parameters, whatever the image size.' : sel === 5 ? ' Most of the model\'s weights live here, in the dense layer after flattening.' : '');
        boxes.forEach((b, k) => { b.material.opacity = k === sel ? 0.95 : 0.35; });
        if (sc) sc.dirty();
    }
    if (!sc) { paint(); return; }
    const { THREE, scene } = sc;
    const cols = [0x94a3b8, 0x2563eb, 0x0891b2, 0x2563eb, 0xd97706, 0x7c3aed, 0x059669];
    let x = -7;
    LAYERS.forEach((l, k) => {
        let w, h, d;
        if (l.shape.length === 3) { h = w = l.shape[0] / 28 * 3.2; d = Math.max(0.15, Math.log2(l.shape[2] + 1) * 0.35); }
        else { w = 0.35; h = Math.min(5, Math.log10(l.shape[0]) * 1.4); d = 0.35; }
        const b = new THREE.Mesh(new THREE.BoxGeometry(d, h, w), new THREE.MeshLambertMaterial({ color: cols[k], transparent: true, opacity: 0.35 }));
        x += d / 2 + 0.6; b.position.set(x, 0, 0); scene.add(b); boxes.push(b);
        const e = new THREE.LineSegments(new THREE.EdgesGeometry(b.geometry), new THREE.LineBasicMaterial({ color: 0x1e293b, transparent: true, opacity: .35 })); e.position.copy(b.position); scene.add(e);
        const lab = V.label3d(THREE, l.shape.join('x'), '#1e293b', .3); lab.position.set(x, h / 2 + 0.45 + (k % 2) * 0.4, 0); scene.add(lab);
        x += d / 2 + 0.6;
    });
    paint();
};
// Lecture 11 - model building and evaluation widgets

// Five-fold cross-validation, one round at a time (and what a leaky scaler looks like)
ML_VIS.l11_kfold = function (root) {
    const K = 5, scores = [0.70, 0.80, 0.75, 0.85, 0.80];
    let leaky = false;
    const W = 660, H = 270, svg = V.svg(W, H), host = V.h('div');
    root.append(V.h('div', { class: 'vis-row' }, V.seg([[false, 'Pipeline refitted inside each fold'], [true, 'Leaky: scale all 200 rows first']], leaky, v => { leaky = v; st.go(st.index); })), svg, host);
    const mean = scores.reduce((a, b) => a + b, 0) / K, sd = Math.sqrt(scores.reduce((a, b) => a + (b - mean) ** 2, 0) / K);
    function draw(step) {
        V.clear(svg); const rr = V.rng(5 + step), x0 = 20, fw = 92, y0 = 50;
        V.text(svg, x0, 18, 'Development data: 200 rows in 5 folds of 40', { size: 13, anchor: 'start', color: '#334155', weight: 700 });
        V.rrect(svg, 520, 34, 124, 52, '#94a3b8', '#f1f5f9', rr);
        V.text(svg, 582, 52, 'Test set', { size: 13, weight: 700, color: '#475569' }); V.text(svg, 582, 72, 'locked until the end', { size: 11, color: '#64748b' });
        const r = step >= 1 && step <= K ? step - 1 : -1;
        for (let f = 0; f < K; f++) {
            const isVal = f === r, x = x0 + f * (fw + 6);
            V.rrect(svg, x, y0 - 16, fw, 52, isVal ? V.C.amber : r >= 0 ? V.C.blue : '#94a3b8', isVal ? V.C.amberS : r >= 0 ? V.C.blueS : '#f8fafc', rr);
            V.text(svg, x + fw / 2, y0 + 2, 'Fold ' + (f + 1), { size: 13, weight: 700 });
            V.text(svg, x + fw / 2, y0 + 20, r < 0 ? '40 rows' : isVal ? 'VALIDATE' : 'train', { size: 11, color: isVal ? V.C.amber : '#475569' });
        }
        if (r >= 0) {
            const vx = x0 + r * (fw + 6) + fw / 2;
            if (leaky) {
                V.rrect(svg, x0, 104, 5 * fw + 24, 40, V.C.rose, V.C.roseS, rr);
                V.text(svg, x0 + (5 * fw + 24) / 2, 124, 'scaler mean and σ were computed from all 200 rows - fold ' + (r + 1) + ' included', { size: 12, color: V.C.rose, weight: 700 });
            } else {
                V.rrect(svg, x0, 104, 5 * fw + 24, 40, V.C.green, V.C.greenS, rr);
                V.text(svg, x0 + (5 * fw + 24) / 2, 124, 'fresh pipeline: fit scaler + model on the 160 training rows only', { size: 12, color: V.C.green, weight: 700 });
            }
            V.arrow(svg, vx, 148, vx, 176, '#64748b', 1.5, rr);
            V.text(svg, vx, 190, 'score fold ' + (r + 1) + ': recall ' + scores[r].toFixed(2), { size: 13, weight: 700, color: V.C.amber });
        }
        // score bars collected so far
        const done = step === 0 ? 0 : Math.min(K, step);
        V.text(svg, 520, 108, 'Fold scores', { size: 12, color: '#64748b', anchor: 'start' });
        for (let f = 0; f < K; f++) {
            const y = 118 + f * 22, w = done > f ? (scores[f] - 0.5) / 0.5 * 90 : 0;
            svg.append(V.s('rect', { x: 548, y, width: 90, height: 14, rx: 3, fill: '#f1f5f9' }));
            if (w) svg.append(V.s('rect', { x: 548, y, width: w, height: 14, rx: 3, fill: f === r ? V.C.amber : V.C.blue }));
            V.text(svg, 540, y + 8, String(f + 1), { size: 11, anchor: 'end', color: '#64748b' });
            if (done > f) V.text(svg, 642, y + 8, scores[f].toFixed(2), { size: 10, anchor: 'end', color: '#fff', weight: 700 });
        }
        if (step === K + 1) {
            V.text(svg, 270, 190, 'mean recall = 3.90 / 5 = ' + mean.toFixed(2) + '   (spread ±' + sd.toFixed(3) + ')', { size: 14, weight: 700, color: V.C.blue });
            V.text(svg, 270, 222, 'Choose the candidate → refit on all 200 rows → evaluate ONCE on the test set', { size: 12, color: '#475569' });
        }
        if (step === 0) {
            V.text(svg, 270, 150, 'Each round trains on 4 folds (160 rows) and validates on the 5th (40 rows).', { size: 13, color: '#475569' });
            V.text(svg, 270, 176, 'Every row is used for validation exactly once.', { size: 13, color: '#475569' });
        }
        const txt = step === 0 ? 'Split off the test set first. Cross-validation only ever touches the 200 development rows.'
            : step <= K ? `Round ${step}: fold ${step} is the validation fold. ` + (leaky ? '<b>Leak:</b> the scaler already saw these 40 rows when the full data was standardized, so the validation score is optimistic. The fix is to put the scaler <i>inside</i> the pipeline.' : 'The scaler and the model are fitted on the other four folds only; then the fitted pipeline transforms and scores the 40 validation rows.')
                : `Average the five validation scores: $(0.70+0.80+0.75+0.85+0.80)/5 = ${mean.toFixed(2)}$. Keep the fold scores too - their spread shows how much the estimate depends on which rows were held out.`;
        host.querySelector('.vis-readout').innerHTML = txt; renderMath(host.querySelector('.vis-readout'));
    }
    const titles = ['Hold out the test set', 'Round 1', 'Round 2', 'Round 3', 'Round 4', 'Round 5', 'Average the folds'];
    const st = V.stepper(host, titles.map((title, k) => ({ title, text: '', draw: () => draw(k) })), { ms: 1900 });
};

// Confusion matrix: step through every metric and see its numerator and denominator
ML_VIS.l11_confusion = function (root) {
    const cnt = { TP: 30, FN: 10, FP: 5, TN: 55 };
    const PRESETS = [['s44', 'Slide 44 fraud', [30, 10, 5, 55]], ['s65', 'Slide 65 practice', [40, 10, 20, 130]], ['all', 'Predict all legitimate', [0, 10, 0, 990]], ['B', 'Lower threshold B', [36, 4, 14, 46]]];
    const M = [
        { t: 'Read the four cells', q: 'Fraud is the positive class. Rows are what actually happened; columns are what the model predicted.' },
        { t: 'Accuracy', q: 'What fraction of all cases was correct?', num: ['TP', 'TN'], den: ['TP', 'FN', 'FP', 'TN'], f: '(TP + TN) / N' },
        { t: 'Precision', q: 'Of the cases we flagged, how many were really fraud? (read down the predicted-fraud column)', num: ['TP'], den: ['TP', 'FP'], f: 'TP / (TP + FP)', dir: 'col0' },
        { t: 'Recall (sensitivity, TPR)', q: 'Of the actual fraud, how much did we catch? (read across the actual-fraud row)', num: ['TP'], den: ['TP', 'FN'], f: 'TP / (TP + FN)', dir: 'row0' },
        { t: 'Specificity (TNR)', q: 'Of the actual legitimate cases, how many stayed legitimate? (the actual-legitimate row)', num: ['TN'], den: ['FP', 'TN'], f: 'TN / (TN + FP)', dir: 'row1' },
        { t: 'Negative predictive value', q: 'Of the cases we cleared, how many were really legitimate? (the predicted-legitimate column)', num: ['TN'], den: ['FN', 'TN'], f: 'TN / (TN + FN)', dir: 'col1' },
        { t: 'False-positive rate', q: 'Of the actual legitimate cases, how many did we wrongly flag? (same row as specificity)', num: ['FP'], den: ['FP', 'TN'], f: 'FP / (FP + TN) = 1 - specificity', dir: 'row1' },
        { t: 'F1 score', q: 'How strong are precision and recall together? TN is not used at all.', num: ['TP', 'TP'], den: ['TP', 'FP', 'FN'], f: '2TP / (2TP + FP + FN)' },
    ];
    const pos = { TP: [0, 0], FN: [0, 1], FP: [1, 0], TN: [1, 1] };
    const inputs = {};
    const row = V.h('div', { class: 'vis-row' });
    ['TP', 'FN', 'FP', 'TN'].forEach(k => {
        const inp = V.h('input', { type: 'number', min: 0, max: 99999, value: cnt[k], class: 'vis-input', 'aria-label': k, style: { width: '76px' } });
        inp.addEventListener('input', () => { cnt[k] = Math.max(0, Math.round(Number(inp.value) || 0)); st.go(st.index); });
        inputs[k] = inp; row.append(V.h('label', { class: 'vis-slider' }, V.h('span', {}, k), inp));
    });
    const presetRow = V.h('div', { class: 'vis-row' }, V.seg(PRESETS.map(p => [p[0], p[1]]), 's44', id => {
        const p = PRESETS.find(x => x[0] === id)[2];['TP', 'FN', 'FP', 'TN'].forEach((k, j) => { cnt[k] = p[j]; inputs[k].value = p[j]; }); st.go(st.index);
    }));
    const W = 560, H = 270, svg = V.svg(W, H), table = V.h('div', { class: 'vis-table-wrap' }), host = V.h('div');
    root.append(presetRow, row, host);
    const val = m => { const n = m.num.reduce((s, k) => s + cnt[k], 0), d = m.den.reduce((s, k) => s + cnt[k], 0) + (m.t === 'F1 score' ? cnt.TP : 0); return { n, d, v: d ? n / d : NaN }; };
    function draw(step) {
        const m = M[step]; V.clear(svg); const rr = V.rng(11);
        const x0 = 170, y0 = 60, cw = 170, ch = 80;
        V.text(svg, x0 + cw, 18, 'Predicted', { size: 14, weight: 700, color: '#334155' });
        V.text(svg, x0 + cw / 2, 44, 'fraud (positive)', { size: 12, color: '#64748b' }); V.text(svg, x0 + cw * 1.5, 44, 'legitimate (negative)', { size: 12, color: '#64748b' });
        V.text(svg, 20, y0 + ch, 'Actual', { size: 14, weight: 700, color: '#334155', anchor: 'start' });
        V.text(svg, x0 - 10, y0 + ch / 2, 'fraud', { size: 12, color: '#64748b', anchor: 'end' }); V.text(svg, x0 - 10, y0 + ch * 1.5, 'legitimate', { size: 12, color: '#64748b', anchor: 'end' });
        if (m.dir) {
            const [kind, i] = [m.dir.slice(0, 3), Number(m.dir[3])];
            const b = kind === 'row' ? { x: x0 - 6, y: y0 + i * ch - 6, width: cw * 2 + 12, height: ch + 12 } : { x: x0 + i * cw - 6, y: y0 - 6, width: cw + 12, height: ch * 2 + 12 };
            svg.append(V.s('rect', Object.assign(b, { rx: 10, fill: 'none', stroke: V.C.amber, 'stroke-width': 3, 'stroke-dasharray': '7 5' })));
        }
        Object.entries(pos).forEach(([k, [r, c]]) => {
            const inNum = m.num && m.num.includes(k), inDen = m.den && m.den.includes(k), used = !m.den || inDen;
            const good = k === 'TP' || k === 'TN';
            const fill = inNum ? (good ? '#bbf7d0' : '#fecdd3') : inDen ? '#fef9c3' : !m.den ? (good ? V.C.greenS : V.C.roseS) : '#f8fafc';
            V.rrect(svg, x0 + c * cw + 4, y0 + r * ch + 4, cw - 8, ch - 8, used ? (good ? V.C.green : V.C.rose) : '#cbd5e1', fill, rr, inNum ? 2.6 : 1.6);
            V.text(svg, x0 + c * cw + cw / 2, y0 + r * ch + ch / 2 - 10, k + ' = ' + cnt[k], { size: 20, weight: 700, color: used ? (good ? '#166534' : '#9f1239') : '#cbd5e1' });
            const lab = { TP: 'fraud caught', FN: 'fraud missed', FP: 'false alarm', TN: 'correctly cleared' }[k];
            V.text(svg, x0 + c * cw + cw / 2, y0 + r * ch + ch / 2 + 16, lab, { size: 12, color: used ? '#475569' : '#cbd5e1' });
        });
        V.text(svg, x0 + cw, 246, m.den ? 'green/red fill = numerator  ·  yellow = rest of the denominator  ·  grey = not used' : 'N = ' + (cnt.TP + cnt.FN + cnt.FP + cnt.TN) + ' cases', { size: 11, color: '#64748b' });
        const sub = host.querySelector('.vis-readout');
        if (!m.den) {
            sub.innerHTML = `${m.q} <b>TP</b> = fraud flagged as fraud, <b>FN</b> = fraud we let through, <b>FP</b> = legitimate customer flagged, <b>TN</b> = legitimate customer cleared. Actual fraud = TP + FN = ${cnt.TP + cnt.FN}; alerts = TP + FP = ${cnt.TP + cnt.FP}.`;
        } else {
            const { n, d, v } = val(m);
            sub.innerHTML = `<b>${m.q}</b><br>${m.t} = ${m.f} = ${m.t === 'F1 score' ? `2(${cnt.TP}) / (2(${cnt.TP}) + ${cnt.FP} + ${cnt.FN})` : ''}${m.t === 'F1 score' ? ' = ' : ''}${n} / ${d} = <b>${Number.isFinite(v) ? (100 * v).toFixed(2) + '%' : 'undefined'}</b>.` +
                (!Number.isFinite(v) ? ' The denominator is zero - nothing falls in that row or column, so the ratio is undefined (some tools report 0 by convention).' : '') +
                (m.t === 'Accuracy' && cnt.TP === 0 && cnt.FN > 0 ? ' <b>Accuracy paradox:</b> it looks excellent while not one fraud case was caught - check recall.' : '');
        }
        // scorecard
        table.innerHTML = '<table class="vis-table"><tr><th>Metric</th><th>Formula</th><th>Value</th></tr>' + M.slice(1).map((mm, j) => { const { n, d, v } = val(mm); return `<tr${j + 1 === step ? ' class="vis-hl"' : ''}><td>${mm.t}</td><td>${mm.f}</td><td><b>${Number.isFinite(v) ? (100 * v).toFixed(2) + '%' : '-'}</b> <span class="vis-note">${n}/${d}</span></td></tr>`; }).join('') + '</table>';
    }
    const st = V.stepper(host, M.map((m, k) => ({ title: m.t, text: '', draw: () => draw(k) })), { ms: 2600 });
    host.insertBefore(svg, host.querySelector('.vis-step-title'));
    host.append(table);
};

// Threshold slider over two score distributions: confusion counts, ROC and PR move together
ML_VIS.l11_threshold = function (root) {
    let sep = 1.6, thr = 0.5, rare = false, pos = [], neg = [], curve = [], AUC = 0.5;
    const W = 700, H = 270, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    const sig = z => 1 / (1 + Math.exp(-z));
    function gen() {
        const r = V.rng(21), np = rare ? 50 : 200, nn = rare ? 10000 : 200;
        pos = Array.from({ length: np }, () => sig(sep / 2 + V.gauss(r))); neg = Array.from({ length: nn }, () => sig(-sep / 2 + V.gauss(r)));
        curve = []; for (let k = 0; k <= 100; k++) { const t = k / 100, c = counts(t); curve.push({ t, tpr: c.TP / pos.length, fpr: c.FP / neg.length, prec: c.TP + c.FP ? c.TP / (c.TP + c.FP) : 1 }); }
        AUC = auc();
    }
    root.append(V.h('div', { class: 'vis-row' }, V.slider('threshold (flag if score ≥)', 0.01, 0.99, 0.01, thr, v => { thr = v; draw(); }, v => Number(v).toFixed(2)),
        V.slider('how well scores separate the classes', 0, 4, 0.1, sep, v => { sep = v; gen(); draw(); }, v => Number(v).toFixed(1))),
        V.h('div', { class: 'vis-row' }, V.seg([[false, 'Balanced: 200 fraud, 200 legitimate'], [true, 'Rare: 50 fraud, 10,000 legitimate']], rare, v => { rare = v; gen(); draw(); })), svg, read);
    const counts = t => { const TP = pos.filter(s => s >= t).length, FP = neg.filter(s => s >= t).length; return { TP, FP, FN: pos.length - TP, TN: neg.length - FP }; };
    function auc() { // probability a random positive outranks a random negative
        const all = pos.map(s => [s, 1]).concat(neg.map(s => [s, 0])).sort((a, b) => a[0] - b[0]);
        let rank = 0, sum = 0; all.forEach(([, y], i) => { if (y) sum += i + 1; }); rank = sum - pos.length * (pos.length + 1) / 2; return rank / (pos.length * neg.length);
    }
    function draw() {
        V.clear(svg);
        // histogram (density per class)
        const hx = 30, hy = 30, hw = 270, hh = 190, bins = 25;
        const hist = arr => { const h = Array(bins).fill(0); arr.forEach(s => h[Math.min(bins - 1, Math.floor(s * bins))]++); return h.map(v => v / arr.length); };
        const hp = hist(pos), hn = hist(neg), mx = Math.max(...hp, ...hn);
        V.text(svg, hx + hw / 2, 14, 'score distributions (each class scaled to its own size)', { size: 11, color: '#64748b' });
        svg.append(V.s('line', { x1: hx, y1: hy + hh, x2: hx + hw, y2: hy + hh, stroke: '#94a3b8' }));
        for (let b = 0; b < bins; b++) {
            const x = hx + b * hw / bins, w = hw / bins - 1;
            svg.append(V.s('rect', { x, y: hy + hh - hn[b] / mx * hh, width: w, height: hn[b] / mx * hh, fill: '#64748b', opacity: 0.35 }));
            svg.append(V.s('rect', { x, y: hy + hh - hp[b] / mx * hh, width: w, height: hp[b] / mx * hh, fill: V.C.rose, opacity: 0.45 }));
        }
        const tx = hx + thr * hw;
        svg.append(V.s('rect', { x: tx, y: hy, width: hx + hw - tx, height: hh, fill: V.C.amber, opacity: 0.08 }));
        svg.append(V.s('line', { x1: tx, y1: hy - 4, x2: tx, y2: hy + hh, stroke: V.C.amber, 'stroke-width': 2.5 }));
        V.text(svg, tx + 4, hy + 6, 'flagged →', { size: 11, color: V.C.amber, anchor: 'start' });
        V.text(svg, hx, hy + hh + 14, '0', { size: 10, color: '#94a3b8' }); V.text(svg, hx + hw, hy + hh + 14, '1', { size: 10, color: '#94a3b8' });
        V.text(svg, hx + 60, hy + hh + 30, '■ legitimate', { size: 11, color: '#64748b' }); V.text(svg, hx + 180, hy + hh + 30, '■ fraud', { size: 11, color: V.C.rose });
        // ROC and PR
        const pts = curve;
        const panel = (x0, title, xl, yl, P, cur, diag) => {
            const w = 160, h = 160, y0 = 40;
            V.text(svg, x0 + w / 2, 18, title, { size: 12, weight: 700, color: '#334155' });
            svg.append(V.s('rect', { x: x0, y: y0, width: w, height: h, fill: '#f8fafc', stroke: '#cbd5e1' }));
            if (diag) svg.append(V.s('line', { x1: x0, y1: y0 + h, x2: x0 + w, y2: y0, stroke: '#cbd5e1', 'stroke-dasharray': '4 4' }));
            let d = ''; P.forEach((p, i) => { d += (i ? 'L' : 'M') + (x0 + p[0] * w) + ' ' + (y0 + h - p[1] * h); });
            svg.append(V.s('path', { d, fill: 'none', stroke: V.C.blue, 'stroke-width': 2.2 }));
            svg.append(V.s('circle', { cx: x0 + cur[0] * w, cy: y0 + h - cur[1] * h, r: 6, fill: V.C.amber, stroke: '#fff', 'stroke-width': 2 }));
            V.text(svg, x0 + w / 2, y0 + h + 16, xl, { size: 11, color: '#64748b' });
            const t = V.text(svg, x0 - 12, y0 + h / 2, yl, { size: 11, color: '#64748b' }); t.setAttribute('transform', `rotate(-90 ${x0 - 12} ${y0 + h / 2})`);
        };
        const c = counts(thr), tpr = c.TP / pos.length, fpr = c.FP / neg.length, prec = c.TP + c.FP ? c.TP / (c.TP + c.FP) : NaN;
        const roc = pts.slice().reverse().map(p => [p.fpr, p.tpr]); roc.unshift([0, 0]); roc.push([1, 1]);
        panel(345, 'ROC curve', 'FPR', 'TPR (recall)', roc, [fpr, tpr], true);
        const pr = pts.filter(p => p.tpr > 0).map(p => [p.tpr, p.prec]).sort((a, b) => a[0] - b[0]);
        panel(530, 'Precision-recall curve', 'recall', 'precision', pr, [tpr, Number.isFinite(prec) ? prec : 1], false);
        const prev = pos.length / (pos.length + neg.length);
        svg.append(V.s('line', { x1: 530, y1: 40 + 160 - prev * 160, x2: 690, y2: 40 + 160 - prev * 160, stroke: '#cbd5e1', 'stroke-dasharray': '4 4' }));
        const A = AUC;
        read.innerHTML = `At threshold <b>${thr.toFixed(2)}</b>: TP = ${c.TP}, FN = ${c.FN}, FP = ${c.FP}, TN = ${c.TN}. Recall (TPR) = ${c.TP}/${pos.length} = <b>${(100 * tpr).toFixed(1)}%</b>, FPR = ${c.FP}/${neg.length} = <b>${(100 * fpr).toFixed(1)}%</b>, precision = ${c.TP}/${c.TP + c.FP} = <b>${Number.isFinite(prec) ? (100 * prec).toFixed(1) + '%' : 'undefined'}</b>. ROC-AUC = <b>${A.toFixed(3)}</b> - it summarizes the ranking over every threshold, so moving the slider does not change it. ` +
            (rare ? `With 10,000 legitimate cases, even an FPR of ${(100 * fpr).toFixed(1)}% is <b>${c.FP} false alarms</b> against ${c.TP} true alerts. The ROC curve barely notices; the PR curve (dashed line = prevalence ${(100 * prev).toFixed(1)}%) does.` : 'Lower the threshold: recall and FPR can only rise or stay the same; precision can move either way. Switch to the rare setting and watch precision collapse while the ROC curve hardly changes.');
    }
    gen(); draw();
};

// Build the lecture's ROC curve from five ranked scores, one case at a time
ML_VIS.l11_roc = function (root) {
    const cases = [[0.95, 1], [0.80, 0], [0.70, 1], [0.30, 0], [0.20, 1]];
    const W = 330, H = 300, svg = V.svg(W, H), table = V.h('div', { class: 'vis-table-wrap' }), host = V.h('div');
    const wrap = V.h('div', { class: 'vis-split' }, table, svg);
    root.append(V.h('p', { class: 'vis-note' }, 'Click a label in the table to switch it between positive and negative.'), host);
    function path() {
        const P = cases.filter(c => c[1]).length, N = cases.length - P; let x = 0, y = 0; const pts = [[0, 0]];
        cases.forEach(([, l]) => { if (l) y += 1 / Math.max(1, P); else x += 1 / Math.max(1, N); pts.push([x, y]); });
        let area = 0; for (let i = 1; i < pts.length; i++) area += (pts[i][0] - pts[i - 1][0]) * pts[i][1];
        let good = 0; cases.forEach(([s, l]) => { if (l) cases.forEach(([s2, l2]) => { if (!l2 && s > s2) good++; }); });
        return { P, N, pts, area, good };
    }
    function draw(step) {
        const { P, N, pts, area, good } = path(), fr = (a, b) => b ? (a === 0 ? '0' : a === b ? '1' : a + '/' + b) : '-';
        let up = 0, right = 0; const lbl = [];
        cases.forEach(([, l]) => { if (l) up++; else right++; lbl.push('(' + fr(right, N) + ', ' + fr(up, P) + ')'); });
        table.innerHTML = '<table class="vis-table"><tr><th>Rank</th><th>Score</th><th>Actual</th><th>ROC point</th></tr>' + cases.map(([s, l], i) =>
            `<tr${i + 1 === step ? ' class="vis-hl"' : i + 1 < step ? ' class="vis-hl-soft"' : ''}><td>${i + 1}</td><td>${s.toFixed(2)}</td><td><button type="button" class="vis-chip${l ? ' on' : ''}" data-i="${i}">${l ? 'Positive' : 'Negative'}</button></td><td>${i + 1 <= step ? lbl[i] : ''}</td></tr>`).join('') + '</table>';
        table.querySelectorAll('button[data-i]').forEach(b => b.addEventListener('click', () => { const i = Number(b.dataset.i); cases[i][1] = 1 - cases[i][1]; st.go(st.index); }));
        V.clear(svg);
        const x0 = 50, y0 = 20, s = 240, X = v => x0 + v * s, Y = v => y0 + s - v * s;
        svg.append(V.s('rect', { x: x0, y: y0, width: s, height: s, fill: '#f8fafc', stroke: '#cbd5e1' }));
        for (let k = 1; k < 4; k++) { svg.append(V.s('line', { x1: X(k / 4), y1: y0, x2: X(k / 4), y2: y0 + s, stroke: '#eef2f7' })); svg.append(V.s('line', { x1: x0, y1: Y(k / 4), x2: x0 + s, y2: Y(k / 4), stroke: '#eef2f7' })); }
        svg.append(V.s('line', { x1: X(0), y1: Y(0), x2: X(1), y2: Y(1), stroke: '#94a3b8', 'stroke-dasharray': '5 5' }));
        const shown = pts.slice(0, Math.min(step, cases.length) + 1);
        if (step > cases.length) {
            for (let i = 1; i < pts.length; i++) if (pts[i][0] > pts[i - 1][0]) svg.append(V.s('rect', { x: X(pts[i - 1][0]), y: Y(pts[i][1]), width: X(pts[i][0]) - X(pts[i - 1][0]), height: Y(0) - Y(pts[i][1]), fill: V.C.cyan, opacity: 0.22 }));
        }
        let d = ''; shown.forEach((p, i) => { d += (i ? 'L' : 'M') + X(p[0]) + ' ' + Y(p[1]); });
        svg.append(V.s('path', { d, fill: 'none', stroke: V.C.blue, 'stroke-width': 3 }));
        shown.forEach((p, i) => svg.append(V.s('circle', { cx: X(p[0]), cy: Y(p[1]), r: i === shown.length - 1 ? 6 : 3.5, fill: i === shown.length - 1 ? V.C.amber : V.C.blue })));
        V.text(svg, x0 + s / 2, y0 + s + 22, 'FPR (false alarms / actual negatives)', { size: 11, color: '#64748b' });
        const t = V.text(svg, 18, y0 + s / 2, 'TPR (recall)', { size: 11, color: '#64748b' }); t.setAttribute('transform', `rotate(-90 18 ${y0 + s / 2})`);
        const ro = host.querySelector('.vis-readout');
        if (step === 0) ro.innerHTML = `Sort the cases by score, highest first, and start at $(0,0)$: with the threshold above every score nothing is flagged. There are ${P} positives and ${N} negatives, so each positive moves the curve <b>up</b> by ${fr(1, P)} and each negative moves it <b>right</b> by ${fr(1, N)}.`;
        else if (step <= cases.length) { const [sc, l] = cases[step - 1]; ro.innerHTML = `Lower the cutoff to ${sc.toFixed(2)}: case ${step} is now flagged. It is actually <b>${l ? 'positive' : 'negative'}</b>, so ${l ? 'TPR rises by ' + fr(1, P) + ' (a true positive)' : 'FPR rises by ' + fr(1, N) + ' (a false positive)'}. New point: ${lbl[step - 1]}.`; }
        else ro.innerHTML = `Only horizontal steps add area: AUC = <b>${area.toFixed(3)}</b>. Equivalently, AUC is the fraction of (positive, negative) pairs the model ranks correctly: ${good} of ${P * N} = ${(P * N ? good / (P * N) : 0).toFixed(3)}. ` + (Math.abs(area - 0.5) < 1e-9 ? 'The top case is positive, yet overall the ranking is no better than chance - a curve can have the area of the diagonal without lying on it.' : area > 0.99 ? 'Every positive outranks every negative: a perfect ranking.' : 'Try making case 2 positive and case 3 negative.');
        renderMath(ro);
    }
    const titles = ['Sort and start at (0, 0)', 'Cutoff 0.95', 'Cutoff 0.80', 'Cutoff 0.70', 'Cutoff 0.30', 'Cutoff 0.20', 'Area under the curve'];
    const st = V.stepper(host, titles.map((title, k) => ({ title, text: '', draw: () => draw(k) })), { ms: 2000 });
    host.insertBefore(wrap, host.querySelector('.vis-step-title'));
};

// External cluster validation: homogeneity, completeness and V-measure from real entropies
ML_VIS.l11_clusters = function (root) {
    const COL = { A: V.C.blue, B: V.C.orange, C: V.C.green };
    const SC = {
        perfect: [['A', 'A', 'A', 'A'], ['B', 'B', 'B', 'B'], ['C', 'C', 'C', 'C']],
        split: [['A', 'A'], ['A', 'A'], ['B', 'B', 'B', 'B'], ['C', 'C', 'C', 'C']],
        one: [['A', 'A', 'A', 'A', 'B', 'B', 'B', 'B', 'C', 'C', 'C', 'C']],
        mixed: [['A', 'A', 'A', 'B'], ['B', 'B', 'B', 'C'], ['C', 'C', 'C', 'A']],
        single: 'AAAABBBBCCCC'.split('').map(c => [c]),
    };
    let cl = SC.perfect.map(c => c.slice()), ids = [0, 1, 2];
    const W = 660, H = 320, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    root.append(V.h('div', { class: 'vis-row' }, V.seg([['perfect', 'Perfect'], ['split', 'Split class A'], ['one', 'Everything in one cluster'], ['mixed', 'Mixed'], ['single', 'One point per cluster']], 'perfect', k => { cl = SC[k].map(c => c.slice()); ids = cl.map((_, i) => i); draw(); }),
        V.btn('Renumber the clusters', () => { ids = ids.map((_, i) => i).sort(() => Math.random() - 0.5); draw(); })), svg, read,
        V.h('p', { class: 'vis-note' }, 'Colours are the reference classes; boxes are the clusters. Click a dot to move it to the next cluster.'));
    const ent = ps => -ps.filter(p => p > 0).reduce((s, p) => s + p * Math.log(p), 0);
    function scores() {
        const N = cl.reduce((s, c) => s + c.length, 0), classes = ['A', 'B', 'C'];
        const nc = classes.map(k => cl.reduce((s, c) => s + c.filter(x => x === k).length, 0)), nk = cl.map(c => c.length);
        const HC = ent(nc.map(v => v / N)), HK = ent(nk.map(v => v / N));
        let HCK = 0, HKC = 0;
        cl.forEach((c, j) => classes.forEach((k, i) => { const n = c.filter(x => x === k).length; if (n) { HCK -= n / N * Math.log(n / nk[j]); HKC -= n / N * Math.log(n / nc[i]); } }));
        const h = HC ? 1 - HCK / HC : 1, cpl = HK ? 1 - HKC / HK : 1, v = h + cpl ? 2 * h * cpl / (h + cpl) : 0;
        return { h, c: cpl, v };
    }
    function draw() {
        cl = cl.filter(c => c.length); while (ids.length > cl.length) ids.pop(); while (ids.length < cl.length) ids.push(ids.length);
        V.clear(svg); const rr = V.rng(4), n = cl.length, gap = 10, bw = Math.min(150, (W - 20 - gap * (n - 1)) / n); let bottom = 100;
        cl.forEach((c, j) => {
            const x = 10 + j * (bw + gap), cols = Math.max(1, Math.floor((bw - 12) / 26)), rows = Math.ceil(c.length / cols), bh = Math.max(70, 40 + rows * 26); bottom = Math.max(bottom, 30 + bh);
            V.rrect(svg, x, 30, bw, bh, '#94a3b8', '#f8fafc', rr);
            V.text(svg, x + bw / 2, 16, (n > 8 ? '' : 'cluster ') + ids[j], { size: 12, color: '#475569', weight: 700 });
            c.forEach((k, i) => {
                const cx = x + 18 + (i % cols) * 26, cy = 56 + Math.floor(i / cols) * 26;
                const dot = V.s('circle', { cx, cy, r: 10, fill: COL[k], stroke: '#fff', 'stroke-width': 2, style: 'cursor:pointer' });
                dot.addEventListener('click', () => { c.splice(i, 1); const to = (j + 1) % (n + (n < 12 ? 1 : 0)); if (to >= cl.length) cl.push([]); cl[to].push(k); draw(); });
                svg.append(dot); V.text(svg, cx, cy + 1, k, { size: 10, color: '#fff', weight: 700 });
            });
        });
        const s = scores();
        V.hbars(svg, [{ label: 'Homogeneity', value: s.h, color: V.C.blue, text: s.h.toFixed(3) }, { label: 'Completeness', value: s.c, color: V.C.orange, text: s.c.toFixed(3) }, { label: 'V-measure', value: s.v, color: V.C.cyan, text: s.v.toFixed(3) }], { max: 1, x0: 170, w: 380, rowH: 30, y0: bottom + 18, size: 13 });
        svg.setAttribute('viewBox', `0 0 ${W} ${bottom + 112}`);
        read.innerHTML = `Homogeneity <b>${s.h.toFixed(3)}</b>: is each cluster pure? Completeness <b>${s.c.toFixed(3)}</b>: does each class stay together? V-measure = 2HC/(H + C) = <b>${s.v.toFixed(3)}</b>. ` +
            (s.h > 0.999 && s.c < 0.999 ? 'Every cluster is pure, but a class is spread over several clusters - homogeneity stays perfect while completeness drops.' : s.c > 0.999 && s.h < 0.999 ? 'Each class sits in one cluster, but clusters mix classes - completeness is perfect while homogeneity drops. One giant cluster is the extreme case.' : s.h > 0.999 && s.c > 0.999 ? 'Clusters and classes match one-to-one. Renumbering the clusters changes nothing: the scores compare membership, not ID numbers.' : 'Both suffer: clusters mix classes and classes are split.');
    }
    draw();
};

// Silhouette and CH: click a point to see a and b; compare k = 2...6
ML_VIS.l11_silhouette = function (root) {
    const r = V.rng(33), P = [];
    [[90, 90], [250, 80], [170, 220]].forEach(([cx, cy]) => { for (let i = 0; i < 15; i++) P.push([cx + V.gauss(r) * 26, cy + V.gauss(r) * 26]); });
    let k = 3, sel = 0;
    const W = 680, H = 300, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    root.append(V.h('div', { class: 'vis-row' }, V.slider('number of clusters k', 2, 6, 1, k, v => { k = v; sel = Math.min(sel, P.length - 1); draw(); })), svg, read,
        V.h('p', { class: 'vis-note' }, 'Click any point. Solid lines go to its own cluster (average = a); dashed lines go to the nearest other cluster (average = b).'));
    const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    function kmeans(K) {
        let best = null;
        for (let rep = 0; rep < 8; rep++) {
            const rg = V.rng(100 + rep * 7 + K), C = [P[Math.floor(rg() * P.length)].slice()];
            while (C.length < K) { const dd = P.map(p => Math.min(...C.map(c => d(p, c))) ** 2), tot = dd.reduce((a, b) => a + b, 0); let u = rg() * tot, i = 0; while (u > dd[i]) { u -= dd[i]; i++; } C.push(P[Math.min(i, P.length - 1)].slice()); }
            let lab = [];
            for (let it = 0; it < 30; it++) {
                lab = P.map(p => { let b = 0; C.forEach((c, j) => { if (d(p, c) < d(p, C[b])) b = j; }); return b; });
                C.forEach((c, j) => { const m = P.filter((_, i) => lab[i] === j); if (m.length) { c[0] = V.mean(m.map(p => p[0])); c[1] = V.mean(m.map(p => p[1])); } });
            }
            const inertia = P.reduce((s, p, i) => s + d(p, C[lab[i]]) ** 2, 0);
            if (!best || inertia < best.inertia) best = { lab, C, inertia };
        }
        return best;
    }
    function evaluate(res, K) {
        const { lab, C } = res, N = P.length;
        const sil = P.map((p, i) => {
            const own = P.filter((_, j) => j !== i && lab[j] === lab[i]);
            if (!own.length) return { s: 0, a: 0, b: 0, nb: -1 };
            const a = V.mean(own.map(q => d(p, q)));
            let b = Infinity, nb = -1;
            for (let c = 0; c < K; c++) if (c !== lab[i]) { const m = P.filter((_, j) => lab[j] === c); if (m.length) { const v = V.mean(m.map(q => d(p, q))); if (v < b) { b = v; nb = c; } } }
            return { s: (b - a) / Math.max(a, b), a, b, nb };
        });
        const mu = [V.mean(P.map(p => p[0])), V.mean(P.map(p => p[1]))];
        let B = 0, Wd = 0; C.forEach((c, j) => { const n = lab.filter(l => l === j).length; B += n * d(c, mu) ** 2; });
        P.forEach((p, i) => { Wd += d(p, C[lab[i]]) ** 2; });
        return { sil, S: V.mean(sil.map(x => x.s)), CH: (B / (K - 1)) / (Wd / (N - K)) };
    }
    const all = {}; for (let K = 2; K <= 6; K++) { const res = kmeans(K); all[K] = Object.assign(res, evaluate(res, K)); }
    const COLS = [V.C.blue, V.C.orange, V.C.green, V.C.violet, V.C.rose, V.C.teal];
    function draw() {
        V.clear(svg); const res = all[k], { lab, sil } = res, p = P[sel], info = sil[sel];
        svg.append(V.s('rect', { x: 10, y: 10, width: 340, height: 280, rx: 8, fill: '#f8fafc', stroke: '#e2e8f0' }));
        P.forEach((q, i) => {
            if (i === sel) return;
            if (lab[i] === lab[sel]) svg.append(V.s('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: COLS[lab[sel]], 'stroke-width': 1, opacity: 0.5 }));
            else if (lab[i] === info.nb) svg.append(V.s('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: COLS[info.nb], 'stroke-width': 1, opacity: 0.45, 'stroke-dasharray': '4 3' }));
        });
        P.forEach((q, i) => {
            const c = V.s('circle', { cx: q[0], cy: q[1], r: i === sel ? 8 : 5.5, fill: COLS[lab[i]], stroke: i === sel ? '#0f172a' : '#fff', 'stroke-width': i === sel ? 2.5 : 1.5, style: 'cursor:pointer' });
            c.addEventListener('click', () => { sel = i; draw(); }); svg.append(c);
        });
        // k comparison charts
        const ks = [2, 3, 4, 5, 6], bx = 400, bw = 46;
        const chart = (y0, title, vals, fmt, col) => {
            const mx = Math.max(...vals);
            V.text(svg, bx + 125, y0 - 8, title, { size: 12, weight: 700, color: '#334155' });
            ks.forEach((K, j) => {
                const h = Math.max(2, vals[j] / mx * 80), x = bx + j * (bw + 6);
                svg.append(V.s('rect', { x, y: y0 + 90 - h, width: bw, height: h, rx: 4, fill: K === k ? col : '#cbd5e1' }));
                V.text(svg, x + bw / 2, y0 + 90 - h - 8, fmt(vals[j]), { size: 10, color: '#475569' });
                V.text(svg, x + bw / 2, y0 + 104, 'k=' + K, { size: 10, color: '#64748b' });
            });
        };
        chart(28, 'mean silhouette (higher = better)', ks.map(K => all[K].S), v => v.toFixed(2), V.C.cyan);
        chart(170, 'Calinski-Harabasz (higher = better)', ks.map(K => all[K].CH), v => v.toFixed(0), V.C.violet);
        read.innerHTML = `Selected point: own cluster average distance $a = ${info.a.toFixed(1)}$, nearest other cluster average $b = ${info.b.toFixed(1)}$, so $s = (b-a)/\\max(a,b) = (${info.b.toFixed(1)} - ${info.a.toFixed(1)})/${Math.max(info.a, info.b).toFixed(1)} = ${info.s.toFixed(2)}$. ` +
            (info.s < 0 ? '<b>Negative:</b> another cluster is closer on average - the point is probably misassigned. ' : info.s > 0.5 ? 'It sits comfortably inside its cluster. ' : 'It lies near a boundary. ') +
            `For k = ${k}: mean silhouette <b>${res.S.toFixed(3)}</b> (${sil.filter(x => x.s < 0).length} negative points), CH = <b>${res.CH.toFixed(1)}</b>. Both peak at the k that gives compact, well-separated groups - a candidate to check for stability and meaning, not proof of "true" classes.`;
        renderMath(read);
    }
    draw();
};

// Regression metrics from residuals: drag the predictions
ML_VIS.l11_regression = function (root) {
    const PRE = {
        s80: { y: [100, 200, 300], p: [110, 190, 330], name: 'Slides 80 and 86' },
        s33: { y: [100, 200, 300], p: [110, 190, 315], name: 'Slide 33' },
        s83: { y: [2, 4, 6], p: [3, 4, 5], name: 'Slide 83' },
        s88: { y: [10, 20, 30], p: [12, 18, 33], name: 'Slide 88' },
    };
    let y, p, lo, hi, base = true;
    const W = 640, H = 360, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    function load(k) { y = PRE[k].y.slice(); p = PRE[k].p.slice(); const mn = Math.min(...y), mx = Math.max(...y), sp = mx - mn || 1; lo = mn - sp * 0.35; hi = mx + sp * 0.35; }
    const cb = V.h('input', { type: 'checkbox', checked: 'checked' }); cb.addEventListener('change', () => { base = cb.checked; draw(); });
    root.append(V.h('div', { class: 'vis-row' }, V.seg(Object.entries(PRE).map(([k, v]) => [k, v.name]), 's80', k => { load(k); draw(); })),
        V.h('div', { class: 'vis-row' }, V.btn('Perfect predictions', () => { p = y.slice(); draw(); }), V.btn('Always predict the mean', () => { const m = V.mean(y); p = y.map(() => m); draw(); }), V.btn('One big miss', () => { p[p.length - 1] = y[y.length - 1] + (hi - lo) * 0.28; draw(); }),
            V.btn('Set first actual to 0', () => { y[0] = 0; lo = Math.min(lo, -(hi - lo) * 0.1); draw(); }), V.h('label', {}, cb, ' show the mean baseline')), svg, read,
        V.h('p', { class: 'vis-note' }, 'Drag the diamonds (predictions) up and down. Circles are the actual values.'));
    const Y = v => 250 - (v - lo) / (hi - lo) * 220, inv = py => lo + (250 - py) / 220 * (hi - lo);
    let drag = -1;
    svg.addEventListener('pointermove', e => { if (drag < 0) return; const pt = V.svgPoint(svg, e), step = (hi - lo) > 40 ? 1 : 0.1; p[drag] = Math.round(Math.min(hi, Math.max(lo, inv(pt.y))) / step) * step; draw(); });
    svg.addEventListener('pointerup', () => { drag = -1; }); svg.addEventListener('pointerleave', () => { drag = -1; });
    function draw() {
        V.clear(svg); const n = y.length, X = i => n === 1 ? 340 : 130 + i * (440 / (n - 1)), ybar = V.mean(y);
        svg.append(V.s('line', { x1: 60, y1: 250, x2: 620, y2: 250, stroke: '#cbd5e1' }));
        [lo, (lo + hi) / 2, hi].forEach(v => V.text(svg, 54, Y(v), V.fmt(v, 1), { size: 10, color: '#94a3b8', anchor: 'end' }));
        if (base) {
            svg.append(V.s('line', { x1: 70, y1: Y(ybar), x2: 620, y2: Y(ybar), stroke: '#94a3b8', 'stroke-dasharray': '6 5' }));
            V.text(svg, 616, Y(ybar) - 10, 'mean ȳ = ' + V.fmt(ybar, 2), { size: 11, color: '#64748b', anchor: 'end' });
        }
        y.forEach((a, i) => {
            const x = X(i), e = a - p[i];
            if (base) svg.append(V.s('line', { x1: x - 14, y1: Y(a), x2: x - 14, y2: Y(ybar), stroke: '#94a3b8', 'stroke-width': 3, opacity: 0.6 }));
            svg.append(V.s('line', { x1: x, y1: Y(a), x2: x, y2: Y(p[i]), stroke: e < 0 ? V.C.rose : V.C.green, 'stroke-width': 3 }));
            svg.append(V.s('circle', { cx: x, cy: Y(a), r: 8, fill: V.C.ink }));
            const dm = V.s('path', { d: `M${x} ${Y(p[i]) - 11} L${x + 11} ${Y(p[i])} L${x} ${Y(p[i]) + 11} L${x - 11} ${Y(p[i])} Z`, fill: V.C.cyan, stroke: '#fff', 'stroke-width': 2, style: 'cursor:ns-resize;touch-action:none' });
            dm.addEventListener('pointerdown', ev => { drag = i; svg.setPointerCapture(ev.pointerId); ev.preventDefault(); }); svg.append(dm);
            V.text(svg, x - 22, Y(a), 'y = ' + V.fmt(a, 2), { size: 11, anchor: 'end' });
            V.text(svg, x + 18, Y(p[i]), 'ŷ = ' + V.fmt(p[i], 2), { size: 11, anchor: 'start', color: V.C.cyan });
            V.text(svg, x, 268, 'e = ' + V.fmt(e, 2), { size: 12, weight: 700, color: e < 0 ? V.C.rose : V.C.green });
        });
        const e = y.map((a, i) => a - p[i]), sse = e.reduce((s, v) => s + v * v, 0), sst = y.reduce((s, v) => s + (v - ybar) ** 2, 0);
        const mae = V.mean(e.map(Math.abs)), mse = sse / n, rmse = Math.sqrt(mse), r2 = sst ? 1 - sse / sst : NaN, zero = y.some(v => v === 0), mape = zero ? NaN : 100 * V.mean(e.map((v, i) => Math.abs(v / y[i])));
        const mx = Math.max(sse, sst, 1e-9);
        V.text(svg, 330, 296, 'squared error: model versus always predicting the mean', { size: 11, color: '#64748b' });
        V.hbars(svg, [{ label: 'SSE (model)', value: sse, color: V.C.cyan, text: V.fmt(sse, 2) }, { label: 'SST (mean)', value: sst, color: '#94a3b8', text: V.fmt(sst, 2) }], { max: mx, x0: 200, w: 300, rowH: 26, y0: 302, size: 12 });
        read.innerHTML = `Residuals $e = y - \\hat y$ = [${e.map(v => V.fmt(v, 2)).join(', ')}] (negative = over-prediction). ` +
            `MAE = ${e.map(v => V.fmt(Math.abs(v), 2)).join(' + ')} over ${n} = <b>${V.fmt(mae, 3)}</b> (target units). MSE = SSE/n = ${V.fmt(sse, 2)}/${n} = <b>${V.fmt(mse, 3)}</b> (squared units). RMSE = √MSE = <b>${V.fmt(rmse, 3)}</b>. ` +
            `MAPE = <b>${zero ? 'undefined - an actual value is 0, so |e/y| divides by zero' : V.fmt(mape, 2) + '%'}</b>. ` +
            `$R^2 = 1 - \\text{SSE}/\\text{SST} = 1 - ${V.fmt(sse, 2)}/${V.fmt(sst, 2)} = $ <b>${Number.isFinite(r2) ? V.fmt(r2, 3) : 'undefined (constant target)'}</b>` + (Number.isFinite(r2) ? (r2 < 0 ? ' - negative: the model does worse than always predicting the mean.' : Math.abs(r2) < 1e-9 ? ' - exactly the mean baseline.' : r2 > 0.9999 ? ' - perfect.' : '.') : '') +
            ` RMSE ≥ MAE always; the bigger the gap, the more the error is concentrated in a few large misses.`;
        renderMath(read);
    }
    load('s80'); draw();
};

// Representation, evaluation, optimization: the MSE surface over every candidate line, and gradient descent on it
ML_VIS.l11_stages3d = async function (root) {
    const xs = [-2, -1, 0, 1, 2], ys = [1.2, 2.8, 5.1, 6.9, 9.0];
    let b0 = -1, b1 = -3, lr = 0.15, path = [[b0, b1]], timer = null;
    const mse = (a, b) => V.mean(xs.map((x, i) => (ys[i] - a - b * x) ** 2));
    const BEST = [V.mean(ys), V.mean(xs.map((x, i) => x * ys[i])) / V.mean(xs.map(x => x * x))];
    const svg = V.svg(300, 200), read = V.h('p', { class: 'vis-readout' });
    const stop = () => { clearInterval(timer); timer = null; };
    const stepGD = () => { const e = xs.map((x, i) => ys[i] - b0 - b1 * x); const g0 = -2 * V.mean(e), g1 = -2 * V.mean(e.map((v, i) => v * xs[i])); b0 -= lr * g0; b1 -= lr * g1; path.push([b0, b1]); update(); };
    root.append(V.h('div', { class: 'vis-row' }, V.slider('learning rate', 0.02, 0.6, 0.01, lr, v => { lr = v; }, v => Number(v).toFixed(2)),
        V.btn('One step', () => { stop(); stepGD(); }), V.btn('Run 25 steps', () => { stop(); let n = 0; timer = setInterval(() => { stepGD(); if (++n >= 25 || Math.abs(b0) > 40 || Math.abs(b1) > 40) stop(); }, 140); }),
        V.btn('Reset', () => { stop(); b0 = -1; b1 = -3; path = [[b0, b1]]; update(); })), V.h('div', { class: 'vis-split' }, read, svg));
    const sc = await V.scene3d(root, { radius: 11, phi: 1.0, theta: 0.9, target: [0, 0.9, 0], label: 'MSE surface over candidate lines', autoRotate: false });
    // A0 range for β0 and β1
    const R0 = [-2, 12], R1 = [-5, 9], S = 6, top = 2.6, mmax = Math.max(mse(R0[0], R1[0]), mse(R0[1], R1[1]), mse(R0[0], R1[1]), mse(R0[1], R1[0]));
    const toX = a => ((a - R0[0]) / (R0[1] - R0[0]) - 0.5) * S, toZ = b => ((b - R1[0]) / (R1[1] - R1[0]) - 0.5) * S, toY = m => m / mmax * top;
    let ball = null, line = null, THREE = null;
    if (sc) {
        THREE = sc.THREE; const { scene } = sc, seg = 40;
        const geo = new THREE.PlaneGeometry(S, S, seg, seg); geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position, colors = [];
        for (let i = 0; i < pos.count; i++) {
            const a = R0[0] + (pos.getX(i) / S + 0.5) * (R0[1] - R0[0]), b = R1[0] + (pos.getZ(i) / S + 0.5) * (R1[1] - R1[0]), h = toY(mse(a, b));
            pos.setY(i, h); const c = new THREE.Color().setHSL(0.55 - 0.55 * Math.sqrt(Math.min(1, h / top)), 0.7, 0.55); colors.push(c.r, c.g, c.b);
        }
        geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); geo.computeVertexNormals();
        scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.82 })));
        scene.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x334155, wireframe: true, transparent: true, opacity: 0.12 })));
        ball = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 20), new THREE.MeshLambertMaterial({ color: 0xd97706 })); scene.add(ball);
        const lab = (t, p, c) => { const l = V.label3d(THREE, t, c, 0.3); l.position.set(...p); scene.add(l); };
        lab('β₀ (intercept)', [S / 2 + 0.6, 0, 0], '#475569'); lab('β₁ (slope)', [0, 0, S / 2 + 0.6], '#475569'); lab('MSE', [-S / 2, top * 1.1, -S / 2], '#0e7490');
        const star = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), new THREE.MeshBasicMaterial({ color: 0x059669 })); star.position.set(toX(BEST[0]), toY(mse(...BEST)) + 0.02, toZ(BEST[1])); scene.add(star);
    }
    function update() {
        const m = mse(b0, b1);
        if (sc) {
            const inside = b0 >= R0[0] && b0 <= R0[1] && b1 >= R1[0] && b1 <= R1[1];
            ball.visible = inside; ball.position.set(toX(b0), toY(m) + 0.12, toZ(b1));
            if (line) sc.scene.remove(line);
            line = V.line3d(THREE, path.filter(([a, b]) => a >= R0[0] && a <= R0[1] && b >= R1[0] && b <= R1[1]).map(([a, b]) => [toX(a), toY(mse(a, b)) + 0.05, toZ(b)]), 0xd97706); sc.scene.add(line); sc.dirty();
        }
        V.clear(svg); const X = x => 40 + (x + 2.5) * 50, Yv = v => 180 - (v + 1) / 12 * 170;
        svg.append(V.s('clipPath', { id: 'l11-st-clip' }, V.s('rect', { x: 0, y: 20, width: 300, height: 180 })));
        const g = V.s('g', { 'clip-path': 'url(#l11-st-clip)' }); svg.append(g);
        svg.append(V.s('line', { x1: 20, y1: Yv(0), x2: 295, y2: Yv(0), stroke: '#e2e8f0' }));
        xs.forEach((x, i) => { g.append(V.s('line', { x1: X(x), y1: Yv(ys[i]), x2: X(x), y2: Yv(b0 + b1 * x), stroke: V.C.rose, 'stroke-width': 1.5 })); g.append(V.s('circle', { cx: X(x), cy: Yv(ys[i]), r: 4.5, fill: V.C.ink })); });
        g.append(V.s('line', { x1: X(-2.5), y1: Yv(b0 + b1 * -2.5), x2: X(2.5), y2: Yv(b0 + b1 * 2.5), stroke: V.C.cyan, 'stroke-width': 2.5 }));
        V.text(svg, 150, 12, 'current candidate line ŷ = β₀ + β₁x', { size: 11, color: '#64748b' });
        const div = !Number.isFinite(m) || m > 1e4;
        read.innerHTML = `<b>Representation:</b> straight lines $\\hat y=\\beta_0+\\beta_1x$ - every point on the floor of the 3D plot is one candidate line. <b>Evaluation:</b> the height is that line's MSE. <b>Optimization:</b> gradient descent steps downhill. ` +
            `Step ${path.length - 1}: $\\beta_0=${V.fmt(b0, 3)}$, $\\beta_1=${V.fmt(b1, 3)}$, MSE = <b>${div ? 'diverging' : V.fmt(m, 3)}</b> (best possible ≈ ${V.fmt(mse(...BEST), 3)} at $\\beta_0=${V.fmt(BEST[0], 2)}$, $\\beta_1=${V.fmt(BEST[1], 2)}$, green dot). ` +
            (div || lr > 0.5 ? 'This learning rate is too large: each step overshoots the valley and the error grows.' : lr < 0.05 ? 'A tiny learning rate is safe but slow.' : '');
        renderMath(read);
    }
    update();
};
// Lecture 2 visuals
ML_VIS.l2_impute = function (root) {
    let outlier = 1000, strat = 'median';
    const W = 560, H = 260, svg = V.svg(W, H), table = V.h('div', { class: 'vis-table-wrap' }), read = V.h('p', { class: 'vis-readout' });
    root.append(V.h('div', { class: 'vis-row' }, V.slider('Product E price (RM)', 120, 3000, 10, outlier, v => { outlier = v; draw(); }),
        V.seg([['mean', 'Fill with mean'], ['median', 'Fill with median']], strat, v => { strat = v; draw(); })), svg, read, table);
    function draw() {
        const known = [100, 120, 110, outlier], mean = V.mean(known), med = V.median(known), fill = strat === 'mean' ? mean : med;
        V.clear(svg); const rr = V.rng(2), maxV = Math.max(outlier, mean) * 1.1, sy = v => H - 30 - v / maxV * (H - 60);
        const names = ['A', 'B', 'C (missing)', 'D', 'E'], vals = [100, 120, null, 110, outlier];
        V.rline(svg, 30, H - 30, W - 10, H - 30, '#94a3b8', 1.4, rr);
        vals.forEach((v, i) => {
            const x = 50 + i * 100, val = v ?? fill, y = sy(val);
            V.rrect(svg, x, y, 60, H - 30 - y, v == null ? V.C.amber : V.C.sky, v == null ? V.C.amberS : V.C.skyS, rr);
            V.text(svg, x + 30, H - 14, names[i], { size: 13 });
            V.text(svg, x + 30, y - 12, (v == null ? '≈' : '') + V.fmt(val, 1), { size: 13, weight: 700, color: v == null ? V.C.amber : V.C.ink });
        });
        [[mean, V.C.rose, 'mean ' + V.fmt(mean, 1)], [med, V.C.green, 'median ' + V.fmt(med, 1)]].forEach(([v, c, t], k) => {
            V.rline(svg, 30, sy(v), W - 10, sy(v), c, 1.6, rr, { 'stroke-dasharray': '6 5' });
            V.text(svg, W - 12, sy(v) + (k ? 12 : -10), t, { size: 13, color: c, anchor: 'end' });
        });
        read.innerHTML = `Mean of the known prices = (100 + 120 + 110 + ${outlier}) / 4 = <b>${V.fmt(mean, 1)}</b>; median = <b>${V.fmt(med, 1)}</b>. ` +
            (outlier > 300 ? `The outlier drags the mean ${V.fmt(mean - med, 1)} above the median, so <b>median</b> is the more representative fill.` : 'Without an outlier, mean and median are close - either works.');
        table.innerHTML = `<table class="vis-table"><tr><th>Product</th><th>A</th><th>B</th><th>C</th><th>D</th><th>E</th></tr><tr><td>price</td><td>100</td><td>120</td><td class="hl">${V.fmt(fill, 1)}</td><td>110</td><td>${outlier}</td></tr></table><code class="vis-code">df["price"].fillna(df["price"].${strat}())</code>`;
    }
    draw();
};

ML_VIS.l2_scaling = function (root) {
    const ages = [18, 25, 30, 41, 52, 70], incomes = [20000, 45000, 55000, 80000, 120000, 200000];
    let A = { age: 25, inc: 45000 }, B = { age: 30, inc: 55000 }, mode = 'raw';
    const read = V.h('p', { class: 'vis-readout' }), svg = V.svg(560, 190);
    const sl = (who, key, min, max, step, lab) => V.slider(lab, min, max, step, who[key], v => { who[key] = v; draw(); }, v => key === 'inc' ? 'RM' + v.toLocaleString() : v);
    root.append(V.h('div', { class: 'vis-row' }, sl(A, 'age', 18, 70, 1, 'A age'), sl(A, 'inc', 20000, 200000, 1000, 'A income')),
        V.h('div', { class: 'vis-row' }, sl(B, 'age', 18, 70, 1, 'B age'), sl(B, 'inc', 20000, 200000, 1000, 'B income')),
        V.seg([['raw', 'No scaling'], ['minmax', 'Min-max'], ['z', 'Z-score']], mode, v => { mode = v; draw(); }), svg, read);
    const tf = (v, arr) => mode === 'raw' ? v : mode === 'minmax' ? (v - Math.min(...arr)) / (Math.max(...arr) - Math.min(...arr)) : (v - V.mean(arr)) / V.std(arr);
    function draw() {
        const da = tf(A.age, ages) - tf(B.age, ages), di = tf(A.inc, incomes) - tf(B.inc, incomes);
        const ca = da * da, ci = di * di, tot = ca + ci || 1, dist = Math.sqrt(ca + ci);
        V.clear(svg); const rr = V.rng(4);
        V.text(svg, 10, 22, 'Share of the distance between A and B coming from each feature', { size: 15, anchor: 'start', weight: 700 });
        const wA = 520 * ca / tot;
        V.rrect(svg, 20, 50, Math.max(wA, 2), 56, V.C.sky, V.C.skyS, rr); V.rrect(svg, 20 + wA, 50, Math.max(520 - wA, 2), 56, V.C.amber, V.C.amberS, rr);
        V.text(svg, 20 + Math.max(wA, 60) / 2, 78, `age ${V.fmt(100 * ca / tot, 1)}%`, { size: 14, weight: 700, color: V.C.sky, anchor: wA < 60 ? 'start' : 'middle' });
        V.text(svg, 20 + wA + (520 - wA) / 2, 78, `income ${V.fmt(100 * ci / tot, 1)}%`, { size: 14, weight: 700, color: V.C.amber });
        V.text(svg, 20, 135, `Δage = ${V.fmt(da, 3)}     Δincome = ${V.fmt(di, 3)}     distance = √(Δage² + Δincome²) = ${V.fmt(dist, 3)}`, { size: 14, anchor: 'start' });
        V.text(svg, 20, 165, mode === 'raw' ? 'Raw units: income differences are thousands, age differences are single digits.' : mode === 'minmax' ? "x' = (x - min) / (max - min) puts both on 0-1." : 'z = (x - μ) / σ puts both on "standard deviations from the mean".', { size: 13, anchor: 'start', color: '#64748b' });
        read.innerHTML = mode === 'raw' ? 'Without scaling, income decides almost the whole distance - not because it matters more, only because its units are bigger. Distance-based models (KNN, SVM) would effectively ignore age.' : 'After scaling, both features contribute on comparable footing. The order of customers is unchanged - same pattern, different ruler.';
    }
    draw();
};

ML_VIS.l2_groupby = function (root) {
    const rows = [['New', 100], ['Premium', 500], ['New', 200], ['Premium', 700], ['Returning', 150], ['Returning', 250]];
    const col = { New: V.C.sky, Premium: V.C.violet, Returning: V.C.amber };
    let step = 0, agg = 'mean';
    const stage = V.h('div', { class: 'vis-groupby' }), code = V.h('code', { class: 'vis-code' });
    const aggf = { mean: V.mean, sum: a => a.reduce((x, y) => x + y, 0), max: a => Math.max(...a), count: a => a.length };
    const stepBtn = V.btn('Next step', () => { step = (step + 1) % 4; draw(); }, 'primary');
    root.append(V.h('div', { class: 'vis-row' }, stepBtn, V.seg(Object.keys(aggf).map(k => [k, k + '()']), agg, v => { agg = v; draw(); })), code, stage);
    function draw() {
        code.textContent = `df.groupby("user_type")["price"].${agg}()`;
        const groups = {}; rows.forEach(([g, p]) => (groups[g] = groups[g] || []).push(p));
        const chip = (g, txt) => V.h('span', { class: 'vis-chip', style: { borderColor: col[g], background: col[g] + '18' } }, txt);
        const panel = (title, on, body) => V.h('div', { class: 'vis-panel' + (on ? ' on' : '') }, V.h('b', {}, title), body);
        V.clear(stage);
        stage.append(
            panel('0 · Raw rows', step === 0, V.h('div', {}, rows.map(([g, p]) => chip(g, `${g} · ${p}`)))),
            panel('1 · Split', step === 1, step >= 1 ? V.h('div', {}, Object.entries(groups).map(([g, ps]) => V.h('div', { class: 'vis-group' }, V.h('small', {}, g), ps.map(p => chip(g, p))))) : V.h('i', {}, '...')),
            panel('2 · Apply ' + agg + '()', step === 2, step >= 2 ? V.h('div', {}, Object.entries(groups).map(([g, ps]) => V.h('div', {}, chip(g, `${g}: ${V.fmt(aggf[agg](ps), 1)}`)))) : V.h('i', {}, '...')),
            panel('3 · Combine', step === 3, step >= 3 ? V.h('table', { class: 'vis-table' }, V.h('tr', {}, V.h('th', {}, 'user_type'), V.h('th', {}, agg + ' price')), Object.entries(groups).map(([g, ps]) => V.h('tr', {}, V.h('td', {}, g), V.h('td', {}, V.fmt(aggf[agg](ps), 1))))) : V.h('i', {}, '...')));
        stepBtn.textContent = step === 3 ? '↺ Start again' : 'Next step';
    }
    draw();
};

ML_VIS.l2_chart_picker = function (root) {
    const Q = [['line', 'How did monthly sales change over the year?'], ['bar', 'Which branch sells the most?'], ['hist', 'What do product prices look like?'], ['box', 'Are there unusual ages?'], ['scatter', 'Does advertising relate to sales?']];
    const svg = V.svg(520, 250), read = V.h('p', { class: 'vis-readout' });
    root.append(V.seg(Q.map(([k, q]) => [k, q]), 'line', v => draw(v)), svg, read);
    const why = { line: 'Line chart - a trend over time.', bar: 'Bar chart - compare a quantity across discrete categories.', hist: 'Histogram - the distribution of one numeric variable (skew, long tail).', box: 'Box plot - centre, spread and outliers at a glance.', scatter: 'Scatter plot - the relationship between two numeric variables.' };
    function draw(k) {
        V.clear(svg); const rr = V.rng(8), X0 = 50, Y0 = 215;
        V.arrow(svg, X0, Y0, 500, Y0, '#94a3b8', 1.4, rr); V.arrow(svg, X0, Y0, X0, 15, '#94a3b8', 1.4, rr);
        if (k === 'line') { const ys = [60, 70, 65, 85, 90, 110, 120, 115, 135, 150, 145, 170]; let d = ''; ys.forEach((y, i) => { d += (i ? 'L' : 'M') + (X0 + 20 + i * 36) + ' ' + (Y0 - y); }); svg.append(V.s('path', { d, fill: 'none', stroke: V.C.sky, 'stroke-width': 3 })); ['Jan', 'Jun', 'Dec'].forEach((m, i) => V.text(svg, X0 + 20 + i * 198, Y0 + 15, m, { size: 12 })); }
        if (k === 'bar') [['KL', 160], ['Penang', 95], ['Ipoh', 120], ['Johor', 70]].forEach(([b, v], i) => { V.rrect(svg, X0 + 30 + i * 105, Y0 - v, 70, v, V.C.lime, V.C.limeS, rr); V.text(svg, X0 + 65 + i * 105, Y0 + 14, b, { size: 13 }); });
        if (k === 'hist') [20, 70, 140, 165, 120, 80, 45, 25, 12, 6, 3, 8].forEach((v, i) => { V.rrect(svg, X0 + 10 + i * 36, Y0 - v * 1.1, 36, v * 1.1, V.C.indigo, V.C.indigoS, rr); });
        if (k === 'box') { const y = 120; V.rline(svg, 90, y, 170, y, V.C.ink, 2, rr); V.rrect(svg, 170, y - 35, 160, 70, V.C.rose, V.C.roseS, rr); V.rline(svg, 240, y - 35, 240, y + 35, V.C.ink, 2.5, rr); V.rline(svg, 330, y, 400, y, V.C.ink, 2, rr); [455, 478].forEach(x => svg.append(V.s('circle', { cx: x, cy: y, r: 6, fill: 'none', stroke: V.C.red, 'stroke-width': 2 }))); V.text(svg, 466, y - 24, 'outliers', { size: 13, color: V.C.red }); }
        if (k === 'scatter') { const r = V.rng(9); for (let i = 0; i < 40; i++) { const x = r(); svg.append(V.s('circle', { cx: X0 + 20 + x * 420, cy: Y0 - 20 - (x * 150 + V.gauss(r) * 18), r: 5, fill: V.C.amber, opacity: .8 })); } V.text(svg, 300, Y0 + 14, 'advertising spend →', { size: 12 }); }
        read.innerHTML = '<b>' + why[k] + '</b>';
    }
    draw('line');
};

ML_VIS.l2_leakage = function (root) {
    const train = [10, 20, 30];
    let test = 100, mode = 'train';
    const svg = V.svg(560, 230), read = V.h('p', { class: 'vis-readout' }), code = V.h('pre', { class: 'lesson-code' });
    root.append(V.h('div', { class: 'vis-row' }, V.slider('Test value', 35, 200, 1, test, v => { test = v; draw(); }),
        V.seg([['train', 'Fit scaler on TRAIN only'], ['all', 'Fit scaler on ALL data (leak)']], mode, v => { mode = v; draw(); })), svg, read, code);
    function draw() {
        const all = [...train, test], lo = Math.min(...(mode === 'train' ? train : all)), hi = Math.max(...(mode === 'train' ? train : all));
        const sc = v => (v - lo) / (hi - lo);
        V.clear(svg); const rr = V.rng(3), X = v => 40 + (v + 0.2) / 5 * 480;
        V.text(svg, 20, 24, `learned: min = ${lo}, max = ${hi}`, { size: 15, anchor: 'start', weight: 700, color: mode === 'train' ? V.C.green : V.C.red });
        V.arrow(svg, 30, 120, 540, 120, '#94a3b8', 1.4, rr);
        [0, 1, 2, 3, 4].forEach(t => { V.rline(svg, X(t), 114, X(t), 126, '#94a3b8', 1.2, rr); V.text(svg, X(t), 142, t, { size: 12, color: '#64748b' }); });
        svg.append(V.s('rect', { x: X(0), y: 104, width: X(1) - X(0), height: 32, fill: V.C.greenS, opacity: .6 }));
        train.forEach(v => { svg.append(V.s('circle', { cx: X(sc(v)), cy: 120, r: 8, fill: V.C.sky })); });
        const tx = Math.min(X(sc(test)), 535);
        svg.append(V.s('path', { d: `M${tx} 108 l10 12 l-10 12 l-10 -12 z`, fill: V.C.amber, stroke: V.C.ink }));
        V.text(svg, tx, 92, `test ${test} → ${V.fmt(sc(test), 2)}`, { size: 14, weight: 700, color: V.C.amber });
        V.text(svg, X(0.5), 165, 'training range after scaling', { size: 12, color: V.C.green });
        V.text(svg, 280, 205, mode === 'train' ? 'The test point is scaled with parameters it never influenced.' : 'max came FROM the test point - the scaler already "saw" the exam.', { size: 15, color: mode === 'train' ? V.C.green : V.C.red });
        read.innerHTML = mode === 'train' ? `Train-only fit: (${test} - 10) / (30 - 10) = <b>${V.fmt(sc(test), 2)}</b>. Values outside 0-1 are fine and honest: the test set really is unlike the training data.` : `Leaky fit: the test value set the maximum, so it becomes exactly <b>1</b> and the training data is squashed to ${V.fmt(sc(10), 2)}-${V.fmt(sc(30), 2)}. Test information has entered preprocessing, so evaluation will look better than reality.`;
        code.textContent = mode === 'train' ? 'scaler.fit(X_train)\nX_train = scaler.transform(X_train)\nX_test  = scaler.transform(X_test)   # correct' : 'scaler.fit(X_all)                     # wrong: includes test rows\nX_train = scaler.transform(X_train)\nX_test  = scaler.transform(X_test)';
    }
    draw();
};
// Lecture 3 visuals
ML_VIS.l3_interaction3d = async function (root) {
    let mode = 'both';
    const read = V.h('p', { class: 'vis-readout' });
    root.append(V.seg([['add', 'Additive: a·Attack + b·Defense'], ['inter', 'Interaction: Attack x Defense'], ['both', 'Both']], mode, v => { mode = v; show(); }), read);
    const S = await V.scene3d(root, { radius: 7, phi: 1.0, theta: 0.9, target: [0, 0.6, 0], label: 'Additive plane versus interaction surface' });
    if (!S) return;
    const { THREE, scene } = S, N = 24, sz = 3;
    const surf = (fz, color, opacity) => {
        const g = new THREE.PlaneGeometry(sz, sz, N, N); g.rotateX(-Math.PI / 2);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { const a = (p.getX(i) / sz + 0.5) * 100, d = (p.getZ(i) / sz + 0.5) * 100; p.setY(i, fz(a, d)); }
        g.computeVertexNormals();
        const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity }));
        const w = new THREE.LineSegments(new THREE.WireframeGeometry(g), new THREE.LineBasicMaterial({ color, transparent: true, opacity: .25 }));
        const grp = new THREE.Group(); grp.add(m, w); scene.add(grp); return grp;
    };
    const add = surf((a, d) => (a + d) / 100 * 1.1, 0x0284c7, 0.45), inter = surf((a, d) => a * d / 10000 * 2.2, 0xe11d48, 0.55);
    const o = -sz / 2;
    scene.add(V.line3d(THREE, [[o, 0, o], [-o, 0, o]], 0x64748b), V.line3d(THREE, [[o, 0, o], [o, 0, -o]], 0x64748b), V.line3d(THREE, [[o, 0, o], [o, 2.4, o]], 0x64748b));
    [['Attack →', [0.2, 0, o - 0.35]], ['Defense →', [o - 0.45, 0, 0.2]], ['prediction', [o, 2.65, o]]].forEach(([t, p]) => { const s = V.label3d(THREE, t, '#475569', 0.28); s.position.set(...p); scene.add(s); });
    const px = 49 / 100 * sz + o, pz = 49 / 100 * sz + o, py = 49 * 49 / 10000 * 2.2;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), new THREE.MeshLambertMaterial({ color: 0xd97706 }));
    dot.position.set(px, py, pz); scene.add(dot);
    const lab = V.label3d(THREE, '49 x 49 = 2401', '#b45309', 0.3); lab.position.set(px + 0.2, py + 0.7, pz); scene.add(lab);
    scene.add(V.line3d(THREE, [[px, 0, pz], [px, py, pz]], 0xd97706, true));
    function show() {
        add.visible = mode !== 'inter'; inter.visible = mode !== 'add'; dot.visible = lab.visible = mode !== 'add'; S.dirty();
        read.innerHTML = mode === 'add' ? 'Additive model: raising Attack always adds the same amount, whatever Defense is - a flat, tilted plane.' : mode === 'inter' ? 'Interaction feature: the surface bends upward only when <b>both</b> are high. The engineered column Attack x Defense lets even a simple model capture that.' : 'Compare: the plane (blue) cannot rise faster in the "both high" corner; the interaction surface (red) can.';
    }
    show();
};

ML_VIS.l3_poly_count = function (root) {
    let n = 2, d = 2;
    const read = V.h('div', { class: 'vis-readout' }), svg = V.svg(560, 120);
    root.append(V.h('div', { class: 'vis-row' }, V.slider('original features n', 1, 50, 1, n, v => { n = v; draw(); }), V.slider('degree', 1, 5, 1, d, v => { d = v; draw(); })), read, svg);
    const C = (a, b) => { let r = 1; for (let i = 1; i <= b; i++) r = r * (a - b + i) / i; return Math.round(r); };
    function terms() {
        const out = [], rec = (start, left, cur) => { if (cur.length) out.push(cur.slice()); if (!left) return; for (let i = start; i < n; i++) { cur.push(i); rec(i, left - 1, cur); cur.pop(); } };
        rec(0, d, []);
        return out.map(t => { const c = {}; t.forEach(i => c[i] = (c[i] || 0) + 1); return Object.entries(c).map(([i, p]) => `x<sub>${+i + 1}</sub>${p > 1 ? `<sup>${p}</sup>` : ''}`).join(''); });
    }
    function draw() {
        const count = C(n + d, d) - 1;
        read.innerHTML = `PolynomialFeatures(degree=${d}, include_bias=False) on ${n} feature${n > 1 ? 's' : ''} → <b style="font-size:1.25em">${count.toLocaleString()}</b> features` +
            (count <= 30 ? `<div class="vis-terms">${terms().join(' · ')}</div>` : `<div class="vis-terms">Too many to list - that is <b>feature explosion</b>.</div>`);
        V.clear(svg); const rr = V.rng(6), w = Math.min(540, 20 + Math.log10(count + 1) / 7 * 520);
        V.rrect(svg, 10, 20, w, 44, count > 1000 ? V.C.rose : count > 50 ? V.C.amber : V.C.green, count > 1000 ? V.C.roseS : count > 50 ? V.C.amberS : V.C.greenS, rr);
        V.text(svg, 10, 92, 'bar length on a log scale: 10 · 100 · 1,000 · 10,000 · 100,000 · 1,000,000 features', { size: 13, anchor: 'start', color: '#64748b' });
    }
    draw();
};

function skewedIncome() {
    const r = V.rng(42); return Array.from({ length: 300 }, () => Math.round(Math.exp(10.4 + 0.75 * V.gauss(r)) / 100) * 100);
}

ML_VIS.l3_binning = function (root) {
    const data = skewedIncome().sort((a, b) => a - b), lo = data[0], hi = data[data.length - 1];
    let mode = 'fixed', k = 4;
    const svg = V.svg(560, 300), read = V.h('p', { class: 'vis-readout' }), code = V.h('code', { class: 'vis-code' });
    root.append(V.h('div', { class: 'vis-row' }, V.seg([['fixed', 'Fixed-width (pd.cut)'], ['quantile', 'Quantile (pd.qcut)']], mode, v => { mode = v; draw(); }), V.slider('bins', 2, 10, 1, k, v => { k = v; draw(); })), code, svg, read);
    function draw() {
        const edges = mode === 'fixed' ? Array.from({ length: k + 1 }, (_, i) => lo + (hi - lo) * i / k) : Array.from({ length: k + 1 }, (_, i) => data[Math.min(data.length - 1, Math.round(i / k * (data.length - 1)))]);
        const counts = Array(k).fill(0); data.forEach(v => { let b = edges.findIndex((e, i) => i > 0 && v <= e) - 1; if (b < 0) b = 0; counts[Math.min(k - 1, b)]++; });
        code.textContent = mode === 'fixed' ? `pd.cut(df["income"], bins=${k})   # equal WIDTH` : `pd.qcut(df["income"], q=${k})   # equal COUNT`;
        V.clear(svg); const rr = V.rng(10), X = v => 30 + (v - lo) / (hi - lo) * 510;
        data.forEach((v, i) => svg.append(V.s('circle', { cx: X(v), cy: 40 + (i % 6) * 6, r: 2.2, fill: V.C.slate, opacity: .55 })));
        V.text(svg, 30, 14, 'each dot = one developer income (right-skewed)', { size: 13, anchor: 'start', color: '#64748b' });
        edges.forEach(e => V.rline(svg, X(e), 30, X(e), 260, V.C.indigo, 1.4, rr, { 'stroke-dasharray': '5 4' }));
        const maxC = Math.max(...counts);
        counts.forEach((c, i) => {
            const x0 = X(edges[i]), x1 = X(edges[i + 1]), h = c / maxC * 150;
            V.rrect(svg, x0 + 1, 255 - h, Math.max(x1 - x0 - 2, 3), h, c === 0 ? V.C.red : V.C.indigo, c === 0 ? '#fee2e2' : V.C.indigoS, rr);
            if (x1 - x0 > 26) V.text(svg, (x0 + x1) / 2, 245 - h, c, { size: 13, weight: 700 });
        });
        V.text(svg, 30, 285, 'RM' + Math.round(lo / 1000) + 'k', { size: 12, anchor: 'start', color: '#64748b' });
        V.text(svg, 540, 285, 'RM' + Math.round(hi / 1000) + 'k', { size: 12, anchor: 'end', color: '#64748b' });
        const empty = counts.filter(c => c < 6).length;
        read.innerHTML = mode === 'fixed' ? `Equal widths of about RM${Math.round((hi - lo) / k / 1000)}k. Counts: <b>${counts.join(' · ')}</b>. ${empty ? `${empty} bin(s) are nearly empty - the long tail wastes them.` : ''}` : `Every bin holds about ${Math.round(data.length / k)} people; the widths adapt (narrow where data is dense, wide in the tail). Counts: <b>${counts.join(' · ')}</b>.`;
    }
    draw();
};

ML_VIS.l3_log = function (root) {
    const data = skewedIncome();
    let mode = 'raw';
    const svg = V.svg(560, 250), read = V.h('p', { class: 'vis-readout' });
    root.append(V.seg([['raw', 'Raw income'], ['log', 'log10(income)']], mode, v => { mode = v; draw(); }), svg, read,
        V.h('div', { class: 'vis-terms' }, '10 → 1 · 100 → 2 · 1,000 → 3 · 1,000,000 → 6 - big values shrink far more than small ones'));
    const skew = a => { const m = V.mean(a), s = V.std(a); return V.mean(a.map(x => ((x - m) / s) ** 3)); };
    function draw() {
        const vals = mode === 'raw' ? data : data.map(v => Math.log10(v)), lo = Math.min(...vals), hi = Math.max(...vals), B = 20, counts = Array(B).fill(0);
        vals.forEach(v => counts[Math.min(B - 1, Math.floor((v - lo) / (hi - lo) * B))]++);
        V.clear(svg); const rr = V.rng(12), maxC = Math.max(...counts);
        V.rline(svg, 20, 210, 545, 210, '#94a3b8', 1.4, rr);
        counts.forEach((c, i) => { const h = c / maxC * 170; if (c) V.rrect(svg, 22 + i * 26, 210 - h, 24, h, mode === 'raw' ? V.C.amber : V.C.green, mode === 'raw' ? V.C.amberS : V.C.greenS, rr); });
        const f = v => mode === 'raw' ? 'RM' + Math.round(v / 1000) + 'k' : V.fmt(v, 2);
        V.text(svg, 20, 230, f(lo), { size: 12, anchor: 'start', color: '#64748b' }); V.text(svg, 545, 230, f(hi), { size: 12, anchor: 'end', color: '#64748b' });
        const sk = skew(vals);
        read.innerHTML = `Skewness = <b>${V.fmt(sk, 2)}</b>. ` + (mode === 'raw' ? 'A long right tail: a few very high incomes stretch the scale and dominate.' : 'After log10 the distribution is far more balanced, order is preserved, and the extreme values no longer dominate.');
    }
    draw();
};

ML_VIS.l3_encoder = function (root) {
    let cats = ['Action', 'Adventure', 'Sports'], mode = 'onehot', buckets = 4;
    const inp = V.h('input', { type: 'text', value: cats.join(', '), class: 'vis-input', 'aria-label': 'Categories, comma separated' });
    inp.addEventListener('input', () => { const c = inp.value.split(',').map(s => s.trim()).filter(Boolean); cats = [...new Set(c)].slice(0, 8); if (cats.length) draw(); });
    const out = V.h('div', { class: 'vis-table-wrap' }), read = V.h('p', { class: 'vis-readout' });
    const bucketSl = V.slider('hash buckets k', 2, 8, 1, buckets, v => { buckets = v; draw(); });
    root.append(V.h('div', { class: 'vis-row' }, V.h('label', { class: 'vis-slider' }, V.h('span', {}, 'categories'), inp)),
        V.seg([['label', 'Label'], ['onehot', 'One-hot'], ['dummy', 'Dummy'], ['effect', 'Effect'], ['hash', 'Hashing']], mode, v => { mode = v; draw(); }), bucketSl, out, read);
    const hash = s => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % buckets; };
    function draw() {
        bucketSl.style.display = mode === 'hash' ? '' : 'none';
        let head = [], rows = [];
        if (mode === 'label') { head = ['code']; rows = cats.map((c, i) => [i]); }
        if (mode === 'onehot') { head = cats; rows = cats.map((_, i) => cats.map((_, j) => +(i === j))); }
        if (mode === 'dummy' || mode === 'effect') { head = cats.slice(1); rows = cats.map((_, i) => i === 0 ? head.map(() => mode === 'effect' ? -1 : 0) : head.map((_, j) => +(i === j + 1))); }
        if (mode === 'hash') { head = Array.from({ length: buckets }, (_, i) => 'h' + i); rows = cats.map(c => head.map((_, j) => +(hash(c) === j))); }
        out.innerHTML = `<table class="vis-table"><tr><th>category</th>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map((r, i) => `<tr${(mode === 'dummy' || mode === 'effect') && i === 0 ? ' class="ref"' : ''}><td>${cats[i]}</td>${r.map(v => `<td class="${v === 1 ? 'one' : v === -1 ? 'neg' : ''}">${v}</td>`).join('')}</tr>`).join('')}</table>`;
        const m = cats.length, coll = mode === 'hash' ? m - new Set(cats.map(hash)).size : 0;
        read.innerHTML = {
            label: `1 column. Warning: implies ${cats.join(' &lt; ')} - fine only if the categories are genuinely <b>ordinal</b>.`,
            onehot: `m = ${m} categories → <b>${m}</b> columns, exactly one "hot" per row. No false order. <code>pd.get_dummies(df, columns=["genre"])</code>`,
            dummy: `<b>${m - 1}</b> columns: ${cats[0]} is the reference row (all 0). Avoids the dummy-variable trap. <code>drop_first=True</code>`,
            effect: `<b>${m - 1}</b> columns, but the reference ${cats[0]} is coded -1 everywhere - comparisons are against the overall mean.`,
            hash: `Fixed <b>${buckets}</b> columns whatever the number of categories. ${coll ? `<b style="color:#dc2626">${coll} collision(s)</b>: different categories share a bucket.` : 'No collisions with these categories.'}`
        }[mode];
    }
    draw();
};
// Lecture 4 visuals
const STOP = new Set('a an the is are was were be been am at and or but of to in on for with as by it its this that these those i you he she we they my your our their not no'.split(' '));
const LEMMA = { ran: 'run', running: 'run', runs: 'run', cats: 'cat', mice: 'mouse', better: 'good', best: 'good', studies: 'study', studying: 'study', went: 'go', geese: 'goose', children: 'child', quickly: 'quick', was: 'be', are: 'be', is: 'be' };
function stem(w) {
    for (const [suf, rep] of [['ies', 'i'], ['ing', ''], ['edly', ''], ['ed', ''], ['ly', ''], ['es', ''], ['s', '']]) {
        if (w.length > suf.length + 2 && w.endsWith(suf)) { w = w.slice(0, -suf.length) + rep; break; }
    }
    if (/(.)\1$/.test(w) && !/[lsz]$/.test(w)) w = w.slice(0, -1);
    return w;
}

ML_VIS.l4_text_pipeline = function (root) {
    const inp = V.h('input', { type: 'text', class: 'vis-input', value: 'The cats are running quickly! Machine, machine and MACHINE studies.', 'aria-label': 'Sentence to preprocess' });
    const out = V.h('div', { class: 'vis-pipeline' });
    inp.addEventListener('input', draw);
    root.append(V.h('label', { class: 'vis-slider', style: { width: '100%' } }, V.h('span', {}, 'type a sentence'), inp), out);
    function row(title, toks, note, cls) { return V.h('div', { class: 'vis-prow' }, V.h('b', {}, title), V.h('div', {}, toks.length ? toks.map(t => V.h('span', { class: 'vis-chip ' + (cls ? cls(t) : '') }, t)) : V.h('i', {}, '(empty)')), note ? V.h('small', {}, note) : null); }
    function draw() {
        const tokens = inp.value.match(/[A-Za-z0-9']+|[^\sA-Za-z0-9]/g) || [];
        const lower = tokens.map(t => t.toLowerCase()), clean = lower.filter(t => /[a-z0-9]/.test(t)), nostop = clean.filter(t => !STOP.has(t));
        V.clear(out);
        out.append(
            row('1 · Tokenize', tokens, `${tokens.length} tokens`),
            row('2 · Lowercase', lower, `${new Set(tokens).size} → ${new Set(lower).size} distinct`),
            row('3 · Remove special characters', clean, 'punctuation and symbols dropped'),
            row('4 · Remove stopwords', nostop, 'the, is, are, and ... carry little information', null),
            row('5a · Stemming (heuristic)', nostop.map(stem), 'chops suffixes - may give non-words like "studi"'),
            row('5b · Lemmatization (dictionary)', nostop.map(w => LEMMA[w] || w), 'returns real words: ran → run, mice → mouse'));
    }
    draw();
};

ML_VIS.l4_tfidf = function (root) {
    let docs = ['the machine is running normally', 'the machine has a bearing failure', 'the machine needs oil and the machine is noisy', 'the compressor failure after bearing noise in the machine'];
    let view = 'tfidf', bigrams = false, base = '10', pick = null;
    const areas = V.h('div', { class: 'vis-docs' }), out = V.h('div', { class: 'vis-table-wrap' }), heat = V.h('div', { class: 'vis-table-wrap' }), read = V.h('p', { class: 'vis-readout' });
    // each box grows to fit its text; clear a box to drop that document
    const fit = t => { if (!t.offsetParent) return; t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
    const boxes = docs.map((d, i) => { const t = V.h('textarea', { rows: 2, class: 'vis-input', placeholder: 'empty: this document is left out', 'aria-label': 'Document ' + (i + 1) }); t.value = d; t.addEventListener('input', () => { docs[i] = t.value; fit(t); draw(); }); areas.append(V.h('label', {}, V.h('small', {}, 'Doc ' + (i + 1)), t)); return t; });
    if (window.IntersectionObserver) new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) boxes.forEach(fit); }).observe(areas);
    if (window.ResizeObserver) new ResizeObserver(() => boxes.forEach(fit)).observe(areas);
    root.append(areas, V.h('div', { class: 'vis-row' },
        V.seg([['bow', 'Bag of Words counts'], ['tfidf', 'TF-IDF weights']], view, v => { view = v; draw(); }),
        V.seg([[false, 'unigrams'], [true, '+ bigrams']], false, v => { bigrams = v; draw(); }),
        V.seg([['10', 'log₁₀'], ['e', 'ln']], base, v => { base = v; draw(); })), out, read, heat);
    // click a TF-IDF cell to see its calculation
    out.addEventListener('click', e => { const td = e.target.closest('td[data-t]'); if (!td) return; pick = { t: td.dataset.t, d: +td.dataset.d }; draw(); });
    function draw() {
        // empty documents are dropped: they get no column and do not count towards N
        const all = docs.map(d => { const w = (d.toLowerCase().match(/[a-z0-9_]+/g) || []); return bigrams ? w.concat(w.slice(1).map((x, i) => w[i] + ' ' + x)) : w; });
        const ids = all.map((_, i) => i).filter(i => all[i].length), toks = ids.map(i => all[i]);
        const name = k => 'Doc ' + (ids[k] + 1), N = toks.length;
        if (!N) { out.innerHTML = ''; heat.innerHTML = ''; read.innerHTML = 'Type something into at least one document.'; return; }
        const vocab = [...new Set(toks.flat())].sort();
        const df = Object.fromEntries(vocab.map(t => [t, toks.filter(d => d.includes(t)).length]));
        const LOG = base === '10' ? 'log₁₀' : 'ln';
        const idf = t => base === '10' ? Math.log10(N / df[t]) : Math.log(N / df[t]);
        const count = (d, t) => d.filter(x => x === t).length;
        const mat = toks.map(d => vocab.map(t => { const c = count(d, t); return view === 'bow' ? c : (d.length ? c / d.length : 0) * idf(t); }));
        const max = Math.max(1e-9, ...mat.flat());
        // worked cell: the one clicked, else the first term with a nonzero weight
        if (!pick || ids.indexOf(pick.d) < 0 || !all[pick.d].includes(pick.t)) {
            pick = null;
            for (const t of vocab) { const k = toks.findIndex(x => x.includes(t)); if (k >= 0 && df[t] < N) { pick = { t, d: ids[k] }; break; } }
        }
        // with bigrams, hide all-zero rows, except the terms of the worked cell's document (they make up its TF denominator)
        const inWorked = t => view === 'tfidf' && pick && all[pick.d].includes(t);
        const shown = vocab.filter(t => !bigrams || inWorked(t) || mat.some(r => r[vocab.indexOf(t)] > 0)).slice(0, 40);
        const isPick = (t, i) => view === 'tfidf' && pick && pick.t === t && pick.d === ids[i];
        // the worked cell's document: every term in it is part of the TF denominator
        const inPickDoc = (t, i) => view === 'tfidf' && pick && pick.d === ids[i] && count(toks[i], t) > 0;
        const cellCls = (t, i) => isPick(t, i) ? ' class="tf-pick"' : inPickDoc(t, i) ? ' class="tf-in"' : '';
        const times = (t, i) => inPickDoc(t, i) && count(toks[i], t) > 1 ? `<sup class="tf-times">x${count(toks[i], t)}</sup>` : '';
        out.innerHTML = `<table class="vis-table vis-heat"><tr><th>term</th>${toks.map((_, i) => `<th${view === 'tfidf' && pick && pick.d === ids[i] ? ' class="tf-col"' : ''}>${name(i)}</th>`).join('')}${view === 'tfidf' ? `<th>IDF (${LOG})</th>` : ''}</tr>` +
            shown.map(t => { const j = vocab.indexOf(t); return `<tr><td><b>${t}</b></td>${mat.map((r, i) => `<td data-t="${t}" data-d="${ids[i]}"${cellCls(t, i)} style="background:rgba(225,29,72,${(r[j] / max * 0.75).toFixed(2)});${view === 'tfidf' ? 'cursor:pointer;' : ''}">${view === 'bow' ? r[j] : V.fmt(r[j], 3)}${times(t, i)}</td>`).join('')}${view === 'tfidf' ? `<td class="idf">${V.fmt(idf(t), 3)}</td>` : ''}</tr>`; }).join('') + '</table>' +
            (vocab.length > shown.length ? `<small>showing ${shown.length} of ${vocab.length} terms</small>` : '');
        const everywhere = vocab.filter(t => df[t] === N);
        if (view === 'bow') read.innerHTML = 'Raw counts: frequent generic words such as "the" and "machine" get the biggest numbers.';
        else {
            const unit = bigrams ? 'terms' : 'words';
            let worked = '';
            if (pick) {
                const d = all[pick.d], c = count(d, pick.t), tf = c / d.length, w = idf(pick.t);
                const chips = d.map((x, k) => `<span class="tf-chip${x === pick.t ? ' hit' : ''}"><i>${k + 1}</i>${x}</span>`).join('');
                worked = `<br><b>Worked cell</b> (click any cell to change it): "${pick.t}" in Doc ${pick.d + 1}. TF = <span class="tf-num">${c}</span> / <span class="tf-den">${d.length}</span> ${unit} = ${V.fmt(tf, 3)}.`
                    + ` It appears in df = ${df[pick.t]} of N = ${N} documents, so IDF = ${LOG}(${N} / ${df[pick.t]}) = ${V.fmt(w, 3)}. TF-IDF = ${V.fmt(tf, 3)} x ${V.fmt(w, 3)} = <b>${V.fmt(tf * w, 3)}</b>.`
                    + `<span class="tf-chips-head">Doc ${pick.d + 1} split into its ${d.length} ${unit}: <span class="tf-num">red</span> = "${pick.t}", counted in the numerator (${c}); <span class="tf-den">every chip</span> counts in the denominator (${d.length}). In the table, the dashed cells in the Doc ${pick.d + 1} column are those ${unit}${d.length > new Set(d).size ? ' (x2 = appears twice)' : ''}.</span><span class="tf-chips">${chips}</span>`;
            }
            const dropped = docs.length - N;
            read.innerHTML = `TF = count of the term in the document / number of ${unit} in that document. IDF(t) = ${LOG}(N / df(t)) with N = ${N}${dropped ? ` (${dropped} empty document${dropped > 1 ? 's' : ''} left out)` : ''}. `
                + (everywhere.length ? `<b>${everywhere.join(', ')}</b> appear in every document → IDF = ${LOG}(1) = 0, so their weight vanishes. ` : '')
                + `Rare, distinctive terms get the strongest weights. The slide writes "log" without a base: log₁₀ is the usual choice by hand, while ln makes every IDF 2.303 times bigger. The ranking of terms is the same either way, so just state the base you use.`
                + worked;
        }
        // Cosine similarity
        const vec = toks.map(d => vocab.map(t => count(d, t) * (view === 'tfidf' ? idf(t) : 1)));
        const cos = (a, b) => { const dot = a.reduce((s, x, i) => s + x * b[i], 0), na = Math.hypot(...a), nb = Math.hypot(...b); return na && nb ? dot / na / nb : 0; };
        heat.innerHTML = `<b style="display:block;margin:8px 0 4px">Cosine similarity between documents (${view === 'bow' ? 'counts' : 'TF-IDF'})</b><table class="vis-table vis-heat"><tr><th></th>${toks.map((_, i) => `<th>${name(i)}</th>`).join('')}</tr>` +
            vec.map((a, i) => `<tr><td><b>${name(i)}</b></td>${vec.map(b => { const c = cos(a, b); return `<td style="background:rgba(2,132,199,${(c * 0.7).toFixed(2)})">${V.fmt(c, 2)}</td>`; }).join('')}</tr>`).join('') + '</table>'
            + (view === 'tfidf' ? '<small>Switching log₁₀ / ln does not change these: it multiplies every weight by the same 2.303, and cosine ignores vector length. Dividing by document length (TF) is also a per-document scale, so it cancels too. Removing a document does change them, because N and so every IDF changes.</small>' : '');
    }
    draw();
};

ML_VIS.l4_cosine = function (root) {
    const W = 420, H = 300, O = { x: 60, y: 250 }, svg = V.svg(W, H, 'vis-drag'), read = V.h('p', { class: 'vis-readout' });
    let A = { x: 260, y: 90 }, B = { x: 300, y: 190 }, drag = null;
    let note = '';
    // keep every arrow inside the plot WITHOUT changing its direction: shorten it along its own line
    const MX = W - 12 - O.x, MY = O.y - 14, fitScale = (dx, dy) => Math.min(1, dx > 0 ? MX / dx : 1, dy > 0 ? MY / dy : 1);
    const clamp = p => { let dx = Math.max(0, p.x - O.x), dy = Math.max(0, O.y - p.y); if (dx + dy < 1e-6) dx = 1; const k = fitScale(dx, dy); p.x = O.x + dx * k; p.y = O.y - dy * k; };
    const scaleAbout = (p, k) => ({ x: O.x + (p.x - O.x) * k, y: O.y + (p.y - O.y) * k });
    const twice = () => {
        // if 2B would leave the plot, zoom out first (shrink A and B together), so the angle stays exactly the same
        const k = fitScale(2 * (B.x - O.x), 2 * (O.y - B.y));
        if (Math.hypot(A.x - O.x, A.y - O.y) * k < 26) { note = 'A would become too short to see. Drag B back towards the origin (or A outwards) and try again. '; draw(); return; }
        if (k < 1) { A = scaleAbout(A, k); B = scaleAbout(B, k); note = 'Zoomed out so the longer arrow fits; both arrows shrank by the same factor, so the angle is unchanged. '; } else note = '';
        B = scaleAbout(B, 2); draw();
    };
    const same = () => { const s = Math.hypot(B.x - O.x, B.y - O.y) / Math.hypot(A.x - O.x, A.y - O.y); B = scaleAbout(A, s); clamp(B); note = ''; draw(); };
    root.append(V.h('div', { class: 'vis-row' }, V.btn('Make B twice as long', twice), V.btn('Point B the same way as A', same)), svg, read,
        V.h('p', { class: 'vis-note' }, 'Drag the arrow heads. Each arrow is a document vector (two terms shown). Arrows stay inside the plot: dragging past the edge shortens the arrow along its own direction, so the angle you see is the angle you get.'));
    const pos = e => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); };
    svg.addEventListener('pointerdown', e => { const p = pos(e); drag = Math.hypot(p.x - A.x, p.y - A.y) < Math.hypot(p.x - B.x, p.y - B.y) ? A : B; svg.setPointerCapture(e.pointerId); });
    svg.addEventListener('pointermove', e => { if (!drag) return; const p = pos(e); drag.x = p.x; drag.y = p.y; clamp(drag); note = ''; draw(); });
    svg.addEventListener('pointerup', () => drag = null);
    function draw() {
        V.clear(svg); const rr = V.rng(2);
        V.arrow(svg, O.x, O.y, W - 5, O.y, '#cbd5e1', 1.2, rr); V.arrow(svg, O.x, O.y, O.x, 5, '#cbd5e1', 1.2, rr);
        V.text(svg, W - 40, O.y + 16, '"cat" count', { size: 12, color: '#64748b' }); V.text(svg, O.x + 8, 14, '"dog" count', { size: 12, color: '#64748b', anchor: 'start' });
        const a = [A.x - O.x, O.y - A.y], b = [B.x - O.x, O.y - B.y], c = (a[0] * b[0] + a[1] * b[1]) / Math.hypot(...a) / Math.hypot(...b), th = Math.acos(Math.min(1, Math.max(-1, c))) * 180 / Math.PI;
        const r = 50, aa = Math.atan2(-a[1], a[0]), ab = Math.atan2(-b[1], b[0]);
        svg.append(V.s('path', { d: `M${O.x + r * Math.cos(aa)} ${O.y + r * Math.sin(aa)} A${r} ${r} 0 0 ${ab > aa ? 1 : 0} ${O.x + r * Math.cos(ab)} ${O.y + r * Math.sin(ab)}`, fill: 'none', stroke: V.C.amber, 'stroke-width': 2 }));
        V.arrow(svg, O.x, O.y, A.x, A.y, V.C.sky, 3, rr); V.arrow(svg, O.x, O.y, B.x, B.y, V.C.rose, 3, rr);
        [[A, 'A', V.C.sky], [B, 'B', V.C.rose]].forEach(([p, n, col]) => { svg.append(V.s('circle', { cx: p.x, cy: p.y, r: 9, fill: col, opacity: .25 })); const left = p.x > W - 34, top = p.y < 26; V.text(svg, p.x + (left ? -16 : 14), p.y + (top ? 20 : -10), n, { size: 16, weight: 700, color: col, anchor: left ? 'end' : 'start' }); });
        const unit = 40, la = Math.hypot(...a) / unit, lb = Math.hypot(...b) / unit;
        read.innerHTML = note + `A = (${V.fmt(a[0] / unit, 1)}, ${V.fmt(a[1] / unit, 1)}), B = (${V.fmt(b[0] / unit, 1)}, ${V.fmt(b[1] / unit, 1)}) as (cat, dog) counts; ‖A‖ = ${V.fmt(la, 2)}, ‖B‖ = ${V.fmt(lb, 2)}. θ = <b>${V.fmt(th, 1)}°</b> → cos θ = <b>${V.fmt(c, 3)}</b>. ${c > 0.95 ? 'Very similar documents (same direction) - length does not matter.' : c < 0.2 ? 'Nearly orthogonal: the documents share almost no terms.' : 'Partly similar.'}`;
    }
    draw();
};

ML_VIS.l4_embed3d = async function (root) {
    const W = { king: [1.3, 1.1, 0.2], queen: [1.3, -1.1, 0.2], man: [-0.2, 1.1, 0.3], woman: [-0.2, -1.1, 0.3], prince: [0.7, 0.9, -0.7], princess: [0.7, -0.9, -0.7], cat: [-0.9, 0.1, 1.5], dog: [-0.5, 0.6, 1.8], kitten: [-1.3, -0.4, 1.2], car: [-1.4, 0.2, -1.4], truck: [-1.7, 0.7, -1.2], bus: [-0.9, -0.3, -1.8] };
    const read = V.h('p', { class: 'vis-readout' }, 'Toy 3-D embedding (real ones have 100-300 dimensions). Similar words sit close together.');
    const ctl = V.h('div', { class: 'vis-row' });
    root.append(ctl, read);
    const S = await V.scene3d(root, { radius: 7.5, label: 'Word embedding space' });
    if (!S) return;
    const { THREE, scene } = S, group = { king: 0xd97706, queen: 0xd97706, prince: 0xd97706, princess: 0xd97706, man: 0x0284c7, woman: 0x0284c7, cat: 0x059669, dog: 0x059669, kitten: 0x059669, car: 0x7c3aed, truck: 0x7c3aed, bus: 0x7c3aed };
    V.axes3d(THREE, scene, ['', '', ''], 2);
    const geo = new THREE.SphereGeometry(0.09, 16, 12);
    Object.entries(W).forEach(([w, p]) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: group[w] })); m.position.set(...p); scene.add(m); const l = V.label3d(THREE, w, '#' + group[w].toString(16).padStart(6, '0'), 0.3); l.position.set(p[0], p[1] + 0.25, p[2]); scene.add(l); });
    let extras = [];
    const clear = () => { extras.forEach(o => scene.remove(o)); extras = []; S.dirty(); };
    const add = o => { scene.add(o); extras.push(o); };
    ctl.append(V.btn('king - man + woman = ?', () => {
        clear(); const k = W.king, d = W.woman.map((v, i) => v - W.man[i]), t = k.map((v, i) => v + d[i]);
        add(V.line3d(THREE, [W.man, W.woman], 0x0284c7, true)); add(V.line3d(THREE, [k, t], 0xe11d48));
        const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.15), new THREE.MeshLambertMaterial({ color: 0xe11d48 })); m.position.set(...t); add(m);
        read.innerHTML = 'Take the "man → woman" direction (dashed blue) and apply it to <b>king</b> (red arrow): you land on <b>queen</b>. Directions in the space capture relationships.'; S.dirty();
    }, 'primary'), V.btn('Nearest words to "cat"', () => {
        clear(); const near = Object.entries(W).filter(([w]) => w !== 'cat').map(([w, p]) => [w, Math.hypot(...p.map((v, i) => v - W.cat[i]))]).sort((a, b) => a[1] - b[1]).slice(0, 3);
        near.forEach(([w]) => add(V.line3d(THREE, [W.cat, W[w]], 0x059669, true)));
        read.innerHTML = `Closest to <b>cat</b>: ${near.map(([w, d]) => `${w} (${V.fmt(d, 2)})`).join(', ')}. With one-hot vectors, cat would be exactly as far from car as from dog.`; S.dirty();
    }), V.btn('Clear', () => { clear(); read.textContent = 'Toy 3-D embedding (real ones have 100-300 dimensions). Similar words sit close together.'; }));
};

ML_VIS.l4_timestamp = function (root) {
    const zones = [['8', 'Malaysia (UTC+8)'], ['0', 'London (UTC+0)'], ['-5', 'New York (UTC-5)'], ['9', 'Tokyo (UTC+9)']];
    const dt = V.h('input', { type: 'datetime-local', step: 1, value: '2026-09-23T14:35:22', class: 'vis-input', 'aria-label': 'Local date and time' });
    const tz = V.h('select', { class: 'vis-input', 'aria-label': 'Time zone' }, zones.map(([v, l]) => V.h('option', { value: v }, l)));
    const out = V.h('div', { class: 'vis-featgrid' }), other = V.h('p', { class: 'vis-readout' });
    dt.addEventListener('input', draw); tz.addEventListener('change', draw);
    root.append(V.h('div', { class: 'vis-row' }, V.h('label', { class: 'vis-slider' }, V.h('span', {}, 'local time'), dt), V.h('label', { class: 'vis-slider' }, V.h('span', {}, 'recorded in'), tz)), out, other);
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    function draw() {
        const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(dt.value); if (!m) return;
        const [y, mo, d, h, mi, s] = m.slice(1).map(x => Number(x || 0)), off = Number(tz.value);
        const localMs = Date.UTC(y, mo - 1, d, h, mi, s), utcMs = localMs - off * 3600e3, L = new Date(localMs), U = new Date(utcMs);
        const dow = (L.getUTCDay() + 6) % 7, doy = Math.floor((localMs - Date.UTC(y, 0, 1)) / 864e5) + 1;
        const tod = h < 12 ? 'Morning' : h < 18 ? 'Afternoon' : 'Night', ordinal = Math.floor(localMs / 864e5) + 719163;
        const f = [['year', y], ['month', mo], ['day', d], ['hour', h], ['quarter', 'Q' + Math.ceil(mo / 3)], ['day_of_year', doy], ['dayofweek', `${dow} (${days[dow]})`], ['is_weekend', dow > 4], ['time_of_day', tod],
            ['UTC', U.toISOString().replace('T', ' ').slice(0, 19)], ['epoch seconds', Math.floor(utcMs / 1000).toLocaleString()], ['Gregorian ordinal', ordinal.toLocaleString()]];
        V.clear(out); f.forEach(([k, v], i) => out.append(V.h('div', { class: 'vis-feat' + (i >= 9 ? ' alt' : '') }, V.h('small', {}, k), V.h('b', {}, String(v)))));
        other.innerHTML = 'The <b>same instant</b> elsewhere: ' + zones.filter(([v]) => v !== tz.value).map(([v, l]) => { const t = new Date(utcMs + Number(v) * 3600e3); return `${l.split(' (')[0]} ${t.toISOString().slice(11, 16)}`; }).join(' · ') + '. Without converting to UTC first, a model would think these happened hours apart.';
    }
    draw();
};

ML_VIS.l4_rgb3d = async function (root) {
    const art = ['..yyyy..', '.yyyyyy.', 'yybyybyy', 'yyyyyyyy', 'yryyyyry', 'yyrrrryy', '.yyyyyy.', '..yyyy..'];
    const pal = { '.': [0.55, 0.78, 0.98], y: [0.99, 0.8, 0.15], b: [0.1, 0.1, 0.18], r: [0.85, 0.15, 0.25] };
    const px = art.map(row => [...row].map(c => pal[c]));
    let mode = 'rgb';
    const read = V.h('p', { class: 'vis-readout' });
    root.append(V.seg([['rgb', 'Colour image'], ['split', 'Split channels (8, 8, 3)'], ['gray', 'Grayscale (8, 8)'], ['flat', 'Flatten (64,)']], mode, v => { mode = v; layout(); }), read);
    const S = await V.scene3d(root, { radius: 9, phi: 1.15, theta: 1.2, autoRotate: false, label: 'Image as stacked channel matrices' });
    if (!S) return;
    const { THREE, scene } = S, g = new THREE.PlaneGeometry(0.36, 0.36), tiles = [];
    // Layers: 0 colour, 1-3 R/G/B, 4 gray
    for (let L = 0; L < 5; L++) for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
        const [r, gg, b] = px[i][j], Y = 0.2125 * r + 0.7154 * gg + 0.0721 * b;
        const col = L === 0 ? [r, gg, b] : L === 1 ? [r, 0, 0] : L === 2 ? [0, gg, 0] : L === 3 ? [0, 0, b] : [Y, Y, Y];
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(...col), side: THREE.DoubleSide, transparent: true }));
        m.userData = { L, i, j }; m.position.set(0, 0, 0); scene.add(m); tiles.push(m);
    }
    const labels = ['', 'R', 'G', 'B'].map((t, k) => { if (!t) return null; const s = V.label3d(THREE, t, ['#000', '#dc2626', '#16a34a', '#2563eb'][k], 0.5); scene.add(s); return s; });
    const goal = new Map();
    function layout() {
        tiles.forEach(m => {
            const { L, i, j } = m.userData, x = (j - 3.5) * 0.4, y = (3.5 - i) * 0.4; let p = [0, 0, 0], vis = false, rot = 0;
            if (mode === 'rgb') { vis = L === 0; p = [x, y, 0]; }
            if (mode === 'split') { vis = L >= 1 && L <= 3; p = [x, y, (L - 2) * 1.3]; }
            if (mode === 'gray') { vis = L === 4; p = [x, y, 0]; }
            if (mode === 'flat') { vis = L === 4; const k = i * 8 + j; p = [(k % 16 - 7.5) * 0.4, 1.4 - Math.floor(k / 16) * 0.95, 0]; }
            goal.set(m, { p, vis, rot });
        });
        labels.forEach((s, k) => { if (s) { s.visible = mode === 'split'; s.position.set(-1.9, 1.6, (k - 2) * 1.3); } });
        read.innerHTML = { rgb: 'One colour image = an <b>(m, n, 3)</b> array: every pixel has red, green and blue intensities.', split: 'The same image as <b>three stacked matrices</b> - the R, G and B channels (drag to look from the side).', gray: 'Grayscale: <b>Y = 0.2125R + 0.7154G + 0.0721B</b> collapses three channels into one <b>(m, n)</b> matrix.', flat: 'Flattening: the 8 x 8 matrix becomes one row of <b>64</b> numbers - a feature vector, but neighbours are no longer next to each other.' }[mode];
        S.dirty();
    }
    S.onFrame(() => {
        let moving = false;
        goal.forEach((gl, m) => {
            m.visible = gl.vis || m.material.opacity > 0.05;
            const t = m.position; const dx = gl.p[0] - t.x, dy = gl.p[1] - t.y, dz = gl.p[2] - t.z;
            if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 0.002) { t.x += dx * 0.15; t.y += dy * 0.15; t.z += dz * 0.15; moving = true; }
            const op = gl.vis ? 1 : 0; if (Math.abs(m.material.opacity - op) > 0.02) { m.material.opacity += (op - m.material.opacity) * 0.2; moving = true; }
        });
        return moving;
    });
    layout();
};

ML_VIS.l4_edges = function (root) {
    const N = 48, img = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        let v = 0.15 + 0.03 * Math.sin(x * 0.7) * Math.cos(y * 0.5);
        if ((x - 15) ** 2 + (y - 16) ** 2 < 90) v = 0.9;
        if (x > 26 && x < 42 && y > 24 && y < 40) v = 0.65;
        img.push(v);
    }
    const at = (x, y) => img[Math.min(N - 1, Math.max(0, y)) * N + Math.min(N - 1, Math.max(0, x))];
    const gx = [], gy = [], mag = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const a = -at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1) + at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1);
        const b = -at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1) + at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1);
        gx.push(a); gy.push(b); mag.push(Math.hypot(a, b));
    }
    let thr = 0.6;
    const S = 4, mk = () => { const c = V.h('canvas', { width: N * S, height: N * S, class: 'vis-pix' }); return c; };
    const c1 = mk(), c2 = mk(), c3 = mk();
    root.append(V.slider('edge threshold', 0.1, 2, 0.05, thr, v => { thr = v; draw(); }),
        V.h('div', { class: 'vis-trio' }, V.h('figure', {}, c1, V.h('figcaption', {}, 'pixels (grayscale)')), V.h('figure', {}, c2, V.h('figcaption', {}, 'edges: sharp intensity change')), V.h('figure', {}, c3, V.h('figcaption', {}, 'HOG idea: dominant edge direction per 8x8 cell'))),
        V.h('p', { class: 'vis-readout' }, 'Edges keep shapes and boundaries and ignore flat regions. HOG goes one step further and records which way the edges point in each cell - a compact description of shape.'));
    function draw() {
        const paint = (c, f) => { const ctx = c.getContext('2d'); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = Math.round(255 * f(y * N + x)); ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(x * S, y * S, S, S); } return ctx; };
        paint(c1, i => img[i]);
        paint(c2, i => mag[i] > thr ? 1 : 0);
        const ctx = paint(c3, () => 0.97);
        ctx.strokeStyle = '#e2e8f0'; for (let k = 0; k <= N; k += 8) { ctx.beginPath(); ctx.moveTo(k * S, 0); ctx.lineTo(k * S, N * S); ctx.moveTo(0, k * S); ctx.lineTo(N * S, k * S); ctx.stroke(); }
        for (let cy = 0; cy < N; cy += 8) for (let cx = 0; cx < N; cx += 8) {
            const bins = Array(8).fill(0);
            for (let y = cy; y < cy + 8; y++) for (let x = cx; x < cx + 8; x++) { const i = y * N + x; if (mag[i] < thr * 0.5) continue; let a = Math.atan2(gy[i], gx[i]) + Math.PI / 2; a = ((a % Math.PI) + Math.PI) % Math.PI; bins[Math.floor(a / Math.PI * 8) % 8] += mag[i]; }
            bins.forEach((w, b) => {
                if (w < 0.5) return; const a = (b + 0.5) / 8 * Math.PI, L = Math.min(16, 4 + w * 1.2), mx = (cx + 4) * S, my = (cy + 4) * S;
                ctx.strokeStyle = '#e11d48'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(mx - Math.cos(a) * L, my - Math.sin(a) * L); ctx.lineTo(mx + Math.cos(a) * L, my + Math.sin(a) * L); ctx.stroke();
            });
        }
    }
    draw();
};
// Lecture 5 visuals: feature scaling and feature selection

// Three scalers on the lecture's video-view counts
ML_VIS.l5_scalers = function (root) {
    const base = [1, 5, 25, 300, 1295];
    let viral = 19000, mode = 'all', prev = null;
    const svg = V.svg(620, 330), read = V.h('p', { class: 'vis-readout' }), stats = V.h('div', { class: 'vis-table-wrap' });
    const ticks = [1000, 2500, 5000, 10000, 19000, 40000, 100000, 250000];
    root.append(
        V.h('div', { class: 'vis-row' },
            V.slider('Views of the viral video', 0, ticks.length - 1, 1, 4, v => { viral = ticks[v]; draw(); }, v => ticks[v].toLocaleString('en-US')),
            V.seg([['all', 'All three'], ['std', 'StandardScaler'], ['mm', 'MinMaxScaler'], ['rob', 'RobustScaler']], mode, v => { mode = v; draw(); })),
        svg, read, stats,
        V.h('p', { class: 'vis-note' }, 'Statistics are computed live (population standard deviation and linear-interpolated quartiles, as scikit-learn does).'));
    const scalers = {
        std: { name: 'StandardScaler', color: V.C.sky, f: (x, a) => (x - V.mean(a)) / V.std(a), ref: a => `mean ${V.fmt(V.mean(a), 1)}, SD ${V.fmt(V.std(a), 1)}` },
        mm: { name: 'MinMaxScaler', color: V.C.amber, f: (x, a) => (x - Math.min(...a)) / (Math.max(...a) - Math.min(...a)), ref: a => `min ${V.fmt(Math.min(...a))}, max ${V.fmt(Math.max(...a))}` },
        rob: { name: 'RobustScaler', color: V.C.green, f: (x, a) => (x - V.median(a)) / (V.quantile(a, .75) - V.quantile(a, .25)), ref: a => `median ${V.fmt(V.median(a), 1)}, IQR ${V.fmt(V.quantile(a, .75) - V.quantile(a, .25), 1)}` },
    };
    function rows() { return mode === 'all' ? ['std', 'mm', 'rob'] : [mode]; }
    function draw() {
        const data = base.concat([viral]);
        const next = {};
        rows().forEach(k => { next[k] = data.map(x => scalers[k].f(x, data)); });
        const from = prev && prev.mode === mode ? prev.vals : null;
        prev = { mode, vals: next };
        V.tween(from ? 500 : 1, t => paint(data, from ? lerp(from, next, t) : next));
        read.innerHTML = rows().map(k => {
            const v = next[k], normal = v.slice(0, 5);
            return `<b>${scalers[k].name}</b>: the five ordinary videos spread over <b>${V.fmt(Math.max(...normal) - Math.min(...normal), 3)}</b> scaled units (from ${V.fmt(Math.min(...normal), 2)} to ${V.fmt(Math.max(...normal), 2)}); the viral video lands at <b>${V.fmt(v[5], 2)}</b>.`;
        }).join('<br>') + (mode === 'all' ? '<br>All three rows share one axis from -1 to 2. MinMax crushes the ordinary videos into a sliver; RobustScaler keeps them readable - and every scaler still keeps the outlier.' : '');
        stats.innerHTML = '<table class="vis-table"><tr><th>Views</th>' + rows().map(k => `<th>${scalers[k].name}</th>`).join('') + '</tr>' +
            data.map((x, i) => `<tr${i === 5 ? ' class="ref"' : ''}><td>${x.toLocaleString('en-US')}</td>` + rows().map(k => `<td>${V.fmt(next[k][i], 4)}</td>`).join('') + '</tr>').join('') +
            '<tr><td><i>learned from training data</i></td>' + rows().map(k => `<td><i>${scalers[k].ref(data)}</i></td>`).join('') + '</tr></table>';
    }
    function lerp(a, b, t) { const o = {}; for (const k in b) o[k] = b[k].map((v, i) => a[k] ? a[k][i] + (v - a[k][i]) * t : v); return o; }
    function paint(data, vals) {
        V.clear(svg); const rr = V.rng(7), ks = rows(), rowH = ks.length === 1 ? 220 : 100;
        const lo = -1, hi = 2, sx = x => 40 + (Math.max(lo, Math.min(hi, x)) - lo) / (hi - lo) * 520;
        ks.forEach((k, r) => {
            const v = vals[k], y = 52 + r * rowH + (ks.length === 1 ? 60 : 0);
            V.text(svg, 40, y - 30, scalers[k].name, { size: 15, weight: 700, color: scalers[k].color, anchor: 'start' });
            V.rline(svg, 40, y, 560, y, '#94a3b8', 1.4, rr);
            [-1, -0.5, 0, 0.5, 1, 1.5, 2].forEach(t => {
                svg.append(V.s('line', { x1: sx(t), x2: sx(t), y1: y - 4, y2: y + 4, stroke: '#94a3b8' }));
                V.text(svg, sx(t), y + 18, String(t), { size: 11, color: '#64748b' });
            });
            const nv = v.slice(0, 5), a = sx(Math.min(...nv)), b = sx(Math.max(...nv));
            svg.append(V.s('rect', { x: a - 9, y: y - 17, width: Math.max(18, b - a + 18), height: 30, rx: 9, fill: scalers[k].color, opacity: .1 }));
            v.forEach((val, i) => {
                if (i === 5) return;
                const c = V.s('circle', { cx: sx(val), cy: y - 3 + (i % 2 ? -5 : 5), r: 5.5, fill: scalers[k].color, stroke: '#fff', 'stroke-width': 1.3 });
                c.append(V.s('title', {}, `${data[i].toLocaleString('en-US')} views → ${V.fmt(val, 4)}`));
                svg.append(c);
            });
            const vx = v[5], off = vx > hi;
            const c = V.s('circle', { cx: sx(vx), cy: y - 3, r: 8, fill: V.C.rose, stroke: '#fff', 'stroke-width': 1.5 });
            c.append(V.s('title', {}, `${data[5].toLocaleString('en-US')} views → ${V.fmt(vx, 4)}`)); svg.append(c);
            if (off) { V.arrow(svg, 566, y - 3, 600, y - 3, V.C.rose, 2, rr); V.text(svg, 600, y - 20, 'viral → ' + V.fmt(vx, 2), { size: 12, color: V.C.rose, anchor: 'end', weight: 700 }); }
            V.text(svg, (a + b) / 2, y + 34, `ordinary videos: width ${V.fmt(Math.max(...nv) - Math.min(...nv), 2)}`, { size: 11, color: scalers[k].color });
        });
    }
    draw();
};

// Raw units versus standardized units in 3D: the nearest neighbour changes
ML_VIS.l5_space3d = async function (root) {
    const r = V.rng(17), people = [];
    for (let i = 0; i < 34; i++) {
        const age = 22 + r() * 43, exp = Math.max(0, Math.min(40, age - 22 - r() * 6)), sal = 30000 + exp * 2800 + V.gauss(r) * 12000;
        people.push({ age, exp, sal, name: 'customer ' + (i + 1) });
    }
    const Q = { age: 25, sal: 80000, exp: 3, name: 'new applicant' };
    people.push({ age: 60, sal: 80500, exp: 35, name: 'A: age 60, RM80,500' }, { age: 26, sal: 86000, exp: 4, name: 'B: age 26, RM86,000' });
    const all = people.concat([Q]);
    const stat = k => ({ m: V.mean(all.map(p => p[k])), s: V.std(all.map(p => p[k])) });
    const S = { age: stat('age'), exp: stat('exp'), sal: stat('sal') };
    let mode = 'raw';
    const read = V.h('p', { class: 'vis-readout' });
    root.append(V.seg([['raw', 'Raw units (RM and years)'], ['z', 'Standardized (z-scores)']], mode, v => { mode = v; morph(); }), read);
    const sc = await V.scene3d(root, { radius: 7.5, phi: 1.05, theta: 0.75, label: 'Customers in raw and standardized space' });
    if (!sc) return;
    const { THREE, scene } = sc;
    V.axes3d(THREE, scene, ['age', 'salary', 'experience'], 2.4);
    const pos = (p, m) => m === 'raw'
        ? [(p.age - S.age.m) / S.sal.s * 1.0, (p.sal - S.sal.m) / S.sal.s * 1.0, (p.exp - S.exp.m) / S.sal.s * 1.0]
        : [(p.age - S.age.m) / S.age.s * 0.9, (p.sal - S.sal.m) / S.sal.s * 0.9, (p.exp - S.exp.m) / S.exp.s * 0.9];
    const geo = new THREE.SphereGeometry(0.07, 14, 10);
    const meshes = all.map((p, i) => {
        const col = p === Q ? 0xd97706 : i === all.length - 3 ? 0xe11d48 : i === all.length - 2 ? 0x059669 : 0x0284c7;
        const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: col }));
        if (p === Q || i >= all.length - 3) m.scale.setScalar(1.7);
        m.position.set(...pos(p, 'raw')); scene.add(m); return m;
    });
    let link = null;
    const dist = (a, b, m) => m === 'raw' ? Math.hypot(a.age - b.age, a.sal - b.sal, a.exp - b.exp)
        : Math.hypot((a.age - b.age) / S.age.s, (a.sal - b.sal) / S.sal.s, (a.exp - b.exp) / S.exp.s);
    function nearest(m) { return people.reduce((b, p) => (!b || dist(p, Q, m) < dist(b, Q, m) ? p : b), null); }
    function morph() {
        const from = meshes.map(o => o.position.clone()), to = all.map(p => new THREE.Vector3(...pos(p, mode)));
        V.tween(900, t => { meshes.forEach((o, i) => o.position.lerpVectors(from[i], to[i], t)); if (link) scene.remove(link); link = null; sc.dirty(); }, () => {
            const nn = nearest(mode), i = all.indexOf(nn);
            link = V.line3d(THREE, [meshes[all.length - 1].position.toArray(), meshes[i].position.toArray()], 0xd97706, true); scene.add(link); sc.dirty();
            const dA = nn.age - Q.age, dS = nn.sal - Q.sal, dE = nn.exp - Q.exp;
            read.innerHTML = (mode === 'raw'
                ? 'In raw units the salary axis is thousands of times longer than age or experience, so the cloud collapses onto the salary axis. '
                : 'After standardizing, each axis is measured in its own standard deviations, so all three features shape the distance. ')
                + `Nearest neighbour of the new applicant (age 25, RM80,000, 3 years): <b>${nn.name}</b> (Δage ${V.fmt(dA, 0)}, Δsalary RM${V.fmt(dS, 0)}, Δexperience ${V.fmt(dE, 0)}).`;
        });
    }
    morph();
};

// Curse of dimensionality: edge length needed to capture 10% of uniformly spread data
ML_VIS.l5_curse3d = async function (root) {
    let dim = 3, frac = 0.1;
    const read = V.h('p', { class: 'vis-readout' }), chart = V.svg(560, 200);
    root.append(V.h('div', { class: 'vis-row' },
        V.seg([[1, '1 feature'], [2, '2 features'], [3, '3 features']], dim, v => { dim = v; update(); }),
        V.slider('Share of data to capture', 1, 50, 1, 10, v => { frac = v / 100; update(); }, v => v + '%')), read);
    const sc = await V.scene3d(root, { radius: 6, phi: 1.1, theta: 0.7, target: [0.5, 0.5, 0.5], label: 'Unit cube with a neighbourhood box' });
    root.append(chart, V.h('p', { class: 'vis-note' }, 'Edge length of a neighbourhood that holds the chosen share of uniformly spread data: share^(1/d). With 10 features you need 79% of every feature\'s range just to find the nearest 10% of observations.'));
    const r = V.rng(9), pts = Array.from({ length: 400 }, () => [r(), r(), r()]);
    let box = null, cloud = null, edge = 0, shown = 0;
    if (sc) {
        const { THREE, scene } = sc;
        const g = new THREE.BoxGeometry(1, 1, 1), e = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: 0x94a3b8 }));
        e.position.set(.5, .5, .5); scene.add(e);
        box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0x0d9488, transparent: true, opacity: .25 }));
        scene.add(box);
        const geo = new THREE.BufferGeometry(), colors = new Float32Array(pts.length * 3);
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts.length * 3), 3));
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        cloud = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.045, vertexColors: true }));
        scene.add(cloud);
    }
    function place(k) {
        if (!sc) return;
        const p = cloud.geometry.attributes.position, c = cloud.geometry.attributes.color;
        pts.forEach((q, i) => {
            const v = [q[0], dim > 1 ? q[1] : 0, dim > 2 ? q[2] : 0];
            p.setXYZ(i, v[0], v[1], v[2]);
            const inBox = isIn(q);
            c.setXYZ(i, inBox ? 0.05 : 0.6, inBox ? 0.58 : 0.65, inBox ? 0.53 : 0.72);
        });
        p.needsUpdate = c.needsUpdate = true;
        const s = shown + (edge - shown) * k;
        box.scale.set(s, dim > 1 ? s : 0.02, dim > 2 ? s : 0.02);
        box.position.set(s / 2, dim > 1 ? s / 2 : 0, dim > 2 ? s / 2 : 0);
        sc.dirty();
    }
    function isIn(q) { return q[0] < edge && (dim < 2 || q[1] < edge) && (dim < 3 || q[2] < edge); }
    function update() {
        edge = frac ** (1 / dim);
        const inside = pts.filter(isIn).length;
        V.tween(600, place, () => { shown = edge; });
        read.innerHTML = `With <b>${dim}</b> feature${dim > 1 ? 's' : ''}, a corner box must stretch <b>${V.fmt(100 * edge, 1)}%</b> of every feature's range to hold ${V.fmt(100 * frac, 0)}% of the data (${inside} of ${pts.length} points here). Neighbourhoods stop being local as dimensions grow.`;
        drawChart();
    }
    function drawChart() {
        V.clear(chart); const rr = V.rng(3), sx = d => 50 + (d - 1) / 19 * 480, sy = e => 170 - e * 150;
        V.arrow(chart, 50, 170, 540, 170, '#94a3b8', 1.2, rr); V.arrow(chart, 50, 170, 50, 12, '#94a3b8', 1.2, rr);
        V.text(chart, 300, 192, 'number of features d →', { size: 13, color: '#64748b' });
        V.text(chart, 30, 20, 'edge', { size: 12, color: '#64748b' });
        [0.5, 1].forEach(e => V.text(chart, 40, sy(e), String(e), { size: 11, color: '#64748b', anchor: 'end' }));
        let d = ''; for (let k = 1; k <= 20; k++) d += (k > 1 ? 'L' : 'M') + sx(k) + ' ' + sy(frac ** (1 / k));
        chart.append(V.s('path', { d, fill: 'none', stroke: '#0d9488', 'stroke-width': 3 }));
        for (let k = 1; k <= 20; k++) {
            const c = V.s('circle', { cx: sx(k), cy: sy(frac ** (1 / k)), r: k === dim ? 6 : 3, fill: k === dim ? '#d97706' : '#0d9488' });
            c.append(V.s('title', {}, `${k} features: edge ${V.fmt(frac ** (1 / k), 3)}`)); chart.append(c);
        }
    }
    update();
};

// VarianceThreshold: variance is not predictive relevance
ML_VIS.l5_variance = function (root) {
    const feats = [
        ['Gen 1', 0.1644, 0.10], ['Gen 2', 0.1149, 0.05], ['Gen 3', 0.16, 0.12], ['Gen 4', 0.1282, 0.08],
        ['Gen 5', 0.1637, 0.06], ['Gen 6', 0.0919, 0.04], ['Constant column', 0, 0], ['Rare fraud flag (1% of rows)', 0.0099, 0.62],
    ];
    let thr = 0.15, showRel = false;
    const svg = V.svg(600, 230), read = V.h('p', { class: 'vis-readout' });
    root.append(V.h('div', { class: 'vis-row' },
        V.slider('Variance threshold', 0, 25, 1, 15, v => { thr = v / 100; draw(); }, v => (v / 100).toFixed(2)),
        V.seg([[false, 'Variance only'], [true, '+ association with the target']], showRel, v => { showRel = v; draw(); })), svg, read,
        V.h('p', { class: 'vis-note' }, 'Gen 1-6 use the lecture\'s variances (threshold 0.15 keeps Gen 1, 3 and 5). The two extra rows and the association scores are illustrative.'));
    function draw() {
        V.clear(svg);
        V.hbars(svg, feats.map(([n, v, a]) => ({ label: n, value: v, color: v > thr ? '#0d9488' : '#cbd5e1', dim: v <= thr, text: 'var ' + v.toFixed(4) + (v <= thr ? '  removed' : ''), tip: `${n}: variance ${v}` })),
            { x0: 210, w: showRel ? 170 : 330, max: 0.2, rowH: 26 });
        const x = 210 + (showRel ? 170 : 330) * thr / 0.2;
        svg.append(V.s('line', { x1: x, x2: x, y1: 6, y2: 222, stroke: V.C.rose, 'stroke-width': 2, 'stroke-dasharray': '5 4' }));
        V.text(svg, x + 4, 222, 'threshold', { size: 11, color: V.C.rose, anchor: 'start' });
        if (showRel) {
            V.text(svg, 520, 6 + 4, 'link to target', { size: 11, color: '#64748b' });
            feats.forEach(([n, v, a], k) => {
                const y = 10 + k * 26;
                svg.append(V.s('rect', { x: 470, y: y + 3, width: 110, height: 18, rx: 4, fill: '#f1f5f9' }));
                svg.append(V.s('rect', { x: 470, y: y + 3, width: Math.max(2, 110 * a), height: 18, rx: 4, fill: a > 0.5 ? V.C.amber : '#fcd34d' }));
            });
        }
        const kept = feats.filter(f => f[1] > thr).map(f => f[0]);
        read.innerHTML = `Kept (variance &gt; ${thr.toFixed(2)}): <b>${kept.join(', ') || 'nothing'}</b>. ` + (showRel
            ? 'The rare fraud flag has the lowest variance but the strongest link to the target - VarianceThreshold never looks at the target, so it throws it away.'
            : 'VarianceThreshold is unsupervised: it measures how much a column varies, never whether that variation predicts y.');
    }
    draw();
};

// SelectKBest with chi-square on the real Wisconsin data, plus accuracy versus k
ML_VIS.l5_filter = function (root) {
    const D = L5_DATA, order = D.chi2.map((v, i) => i).sort((a, b) => D.chi2[b] - D.chi2[a]);
    let k = 15;
    const bars = V.svg(600, 30 * 18 + 16), chart = V.svg(600, 220), read = V.h('p', { class: 'vis-readout' });
    root.append(V.slider('k (features to keep)', 1, 30, 1, k, v => { k = v; draw(); }), read, chart, bars,
        V.h('p', { class: 'vis-note' }, 'Real scikit-learn numbers on the Wisconsin breast-cancer data (569 samples, 30 features). Bars use a log scale because chi-square scores range from almost 0 to about 112,600. Accuracy: 5-fold cross-validation with MinMaxScaler + SelectKBest inside each fold - the lecture reports 95.09% (30) and 95.26% (15) with a different setup.'));
    function draw() {
        V.clear(bars); V.clear(chart);
        const lg = v => Math.log10(v + 1e-4) + 4;
        V.hbars(bars, order.map((i, r) => ({ label: D.names[i], value: lg(D.chi2[i]), color: r < k ? '#0d9488' : '#cbd5e1', dim: r >= k, text: V.fmt(D.chi2[i], 2), tip: `${D.names[i]}: chi-square ${D.chi2[i]}` })),
            { x0: 190, w: 330, max: lg(Math.max(...D.chi2)), rowH: 18, size: 11 });
        const rr = V.rng(2), sx = j => 50 + (j - 1) / 29 * 520, lo = Math.min(...D.accByK) - 0.5, hi = Math.max(...D.accByK) + 0.5, sy = a => 180 - (a - lo) / (hi - lo) * 160;
        V.arrow(chart, 50, 180, 585, 180, '#94a3b8', 1.2, rr); V.arrow(chart, 50, 180, 50, 10, '#94a3b8', 1.2, rr);
        V.text(chart, 320, 205, 'k = number of selected features →', { size: 13, color: '#64748b' });
        V.text(chart, 56, 14, 'CV accuracy %', { size: 12, color: '#64748b', anchor: 'start' });
        let d = ''; D.accByK.forEach((a, j) => { d += (j ? 'L' : 'M') + sx(j + 1) + ' ' + sy(a); });
        chart.append(V.s('path', { d, fill: 'none', stroke: '#0d9488', 'stroke-width': 2.5 }));
        D.accByK.forEach((a, j) => { const c = V.s('circle', { cx: sx(j + 1), cy: sy(a), r: j + 1 === k ? 6 : 2.5, fill: j + 1 === k ? '#d97706' : '#0d9488' }); c.append(V.s('title', {}, `k = ${j + 1}: ${a}%`)); chart.append(c); });
        [Math.ceil(lo), Math.floor(hi)].forEach(a => V.text(chart, 44, sy(a), String(a), { size: 11, color: '#64748b', anchor: 'end' }));
        const best = D.accByK.indexOf(Math.max(...D.accByK)) + 1;
        read.innerHTML = `Keeping the top <b>${k}</b> chi-square features gives <b>${D.accByK[k - 1]}%</b> cross-validated accuracy (all 30: ${D.accByK[29]}%, best here: k = ${best}, ${D.accByK[best - 1]}%). ` +
            'Small differences like these are within normal evaluation noise, which is exactly why a 0.17-point gain is not proof that fewer features generalize better.';
    }
    draw();
};

// Recursive feature elimination, animated, then compared with chi-square
ML_VIS.l5_rfe = function (root) {
    const D = L5_DATA, n = 30;
    let remain = 30, timer = null;
    const grid = V.h('div', { class: 'vis-chipgrid' }), read = V.h('p', { class: 'vis-readout' });
    const chips = D.names.map((nm, i) => { const c = V.h('span', { class: 'vis-chip', title: nm }, nm); grid.append(c); return c; });
    const sl = V.slider('Features remaining', 1, 30, 1, 30, v => { stop(); remain = v; draw(); });
    const play = V.btn('Run RFE (30 → 15)', () => {
        if (timer) { stop(); return; }
        if (remain <= 15) remain = 30;
        play.textContent = 'Pause';
        timer = setInterval(() => { remain--; sl.input.value = remain; sl.querySelector('output').textContent = remain; draw(); if (remain <= 15) stop(); }, 450);
    });
    function stop() { clearInterval(timer); timer = null; play.textContent = 'Run RFE (30 → 15)'; }
    let cmp = false;
    root.append(V.h('div', { class: 'vis-row' }, sl, play, V.seg([[false, 'RFE only'], [true, 'Compare with chi-square top 15']], cmp, v => { cmp = v; draw(); })), grid, read,
        V.h('p', { class: 'vis-note' }, 'Real elimination order from RFE(LogisticRegression, step=1) on standardized Wisconsin data. Each step refits the model and drops the lowest-ranked feature.'));
    function draw() {
        const dropped = new Set(D.rfeOrder.slice(0, n - remain)), last = D.rfeOrder[n - remain - 1], chi = new Set(D.chi15);
        chips.forEach((c, i) => {
            c.className = 'vis-chip';
            if (dropped.has(i)) c.classList.add('off');
            if (i === last) c.classList.add('just');
            if (cmp && remain === 15) { if (!dropped.has(i) && chi.has(i)) c.classList.add('both'); else if (!dropped.has(i)) c.classList.add('rfe'); else if (chi.has(i)) c.classList.add('chi'); }
        });
        const both = D.rfe15.filter(i => chi.has(i)).length;
        read.innerHTML = remain === 30 ? 'Step 0: fit Logistic Regression on all 30 features and rank them by coefficient size.'
            : `<b>${remain}</b> features left. Last removed: <b>${D.names[last]}</b> (the weakest after refitting on ${remain + 1} features).` +
            (remain === 15 ? (cmp ? ` Green = chosen by both, violet = RFE only, outlined = chi-square only: they agree on <b>${both} of 15</b> (the lecture's run agreed on 8). They define "useful" differently.` : ' Switch on the comparison to see the overlap with chi-square.') : '');
    }
    draw();
};

// Embedded selection: random forest importance
ML_VIS.l5_importance = function (root) {
    const D = L5_DATA, order = D.importance.map((v, i) => i).sort((a, b) => D.importance[b] - D.importance[a]);
    let view = 'top';
    const svg = V.svg(600, 260), read = V.h('p', { class: 'vis-readout' });
    root.append(V.seg([['top', 'Top 10 features'], ['family', 'Grouped: mean / error / worst']], view, v => { view = v; draw(); }), svg, read);
    function draw() {
        V.clear(svg);
        if (view === 'top') {
            V.hbars(svg, order.slice(0, 10).map((i, r) => ({ label: D.names[i], value: D.importance[i], color: r < 3 ? '#0d9488' : '#5eead4', text: V.fmt(D.importance[i], 3) })), { x0: 190, w: 330, rowH: 24 });
            read.innerHTML = `RandomForestClassifier(random_state=42).feature_importances_: the top three (${order.slice(0, 3).map(i => D.names[i]).join(', ')}) carry ${V.fmt(100 * order.slice(0, 3).reduce((s, i) => s + D.importance[i], 0), 0)}% of the total importance. High importance means "the trees split on it a lot", not "it causes cancer".`;
        } else {
            const fam = { mean: 0, error: 0, worst: 0 };
            D.names.forEach((nm, i) => { fam[nm.startsWith('mean') ? 'mean' : nm.includes('error') ? 'error' : 'worst'] += D.importance[i]; });
            V.hbars(svg, Object.entries(fam).map(([k, v]) => ({ label: k + ' features', value: v, color: '#0d9488', text: V.fmt(100 * v, 1) + '%' })), { x0: 190, w: 330, rowH: 40 });
            read.innerHTML = 'Each nucleus measurement appears three times (mean, standard error, worst). Correlated copies share importance between them - one reason impurity importance is not a ranking of real-world causes.';
        }
    }
    draw();
};
// Lecture 6 visuals: regression, logistic regression, decision trees and random forests

// Shared toy classification data: age (18-70) and monthly income (RM thousands, 1-15) -> buys or not
function l6Data(seed = 4, n = 46) {
    const r = V.rng(seed), pts = [];
    for (let i = 0; i < n; i++) {
        const x = 18 + r() * 52, y = 1 + r() * 14;
        let c = (y > 6 && x > 28) || (y > 11) ? 1 : 0;
        if (r() < 0.1) c = 1 - c;
        pts.push({ x, y, c });
    }
    return pts;
}
const L6X = [18, 70], L6Y = [1, 15];
function l6Gini(pts) { if (!pts.length) return 0; const p = pts.filter(q => q.c).length / pts.length; return 1 - p * p - (1 - p) * (1 - p); }
function l6Candidates(pts, f) { const v = [...new Set(pts.map(p => p[f]))].sort((a, b) => a - b); return v.slice(1).map((x, i) => (x + v[i]) / 2); }
function l6Best(pts, feats) {
    let best = null;
    feats.forEach(f => l6Candidates(pts, f).forEach(t => {
        const L = pts.filter(p => p[f] <= t), R = pts.filter(p => p[f] > t);
        if (!L.length || !R.length) return;
        const g = (L.length * l6Gini(L) + R.length * l6Gini(R)) / pts.length;
        if (!best || g < best.g - 1e-12) best = { f, t, g };
    }));
    return best;
}
function l6Grow(pts, depth, pick, minLeaf = 1) {
    const ones = pts.filter(p => p.c).length, node = { n: pts.length, ones, gini: l6Gini(pts), leaf: true, cls: ones * 2 >= pts.length ? 1 : 0 };
    if (depth === 0 || node.gini === 0 || pts.length < 2 * minLeaf) return node;
    const b = l6Best(pts, pick ? pick() : ['x', 'y']);
    if (!b || b.g >= node.gini - 1e-12) return node;
    Object.assign(node, { leaf: false, f: b.f, t: b.t });
    node.L = l6Grow(pts.filter(p => p[b.f] <= b.t), depth - 1, pick, minLeaf);
    node.R = l6Grow(pts.filter(p => p[b.f] > b.t), depth - 1, pick, minLeaf);
    return node;
}
function l6Predict(node, p) { while (!node.leaf) node = p[node.f] <= node.t ? node.L : node.R; return node.cls; }
function l6Scatter(svg, W, H, pad) {
    const sx = x => pad + (x - L6X[0]) / (L6X[1] - L6X[0]) * (W - pad - 10), sy = y => H - pad + 10 - (y - L6Y[0]) / (L6Y[1] - L6Y[0]) * (H - pad - 10);
    return { sx, sy, ix: px => L6X[0] + (px - pad) / (W - pad - 10) * (L6X[1] - L6X[0]), iy: py => L6Y[0] + (H - pad + 10 - py) / (H - pad - 10) * (L6Y[1] - L6Y[0]) };
}
function l6Points(svg, pts, sx, sy, r = 5) {
    pts.forEach(p => {
        const c = V.s(p.c ? 'circle' : 'rect', p.c ? { cx: sx(p.x), cy: sy(p.y), r, fill: V.C.violet, stroke: '#fff', 'stroke-width': 1.2 }
            : { x: sx(p.x) - r, y: sy(p.y) - r, width: 2 * r, height: 2 * r, fill: V.C.amber, stroke: '#fff', 'stroke-width': 1.2 });
        c.append(V.s('title', {}, `age ${V.fmt(p.x, 0)}, income RM${V.fmt(p.y, 1)}k: ${p.c ? 'buys' : 'does not buy'}`));
        svg.append(c);
    });
}
function l6Axes(svg, W, H, pad, rr) {
    V.arrow(svg, pad, H - pad + 10, W - 4, H - pad + 10, '#94a3b8', 1.2, rr); V.arrow(svg, pad, H - pad + 10, pad, 4, '#94a3b8', 1.2, rr);
    V.text(svg, W - 60, H - 8, 'age →', { size: 12, color: '#64748b' });
    V.text(svg, pad + 6, 12, 'income (RM k)', { size: 12, color: '#64748b', anchor: 'start' });
}

// Least squares: residuals drawn as squares
ML_VIS.l6_residuals = function (root) {
    const pts = [[1, 44], [2, 52], [3, 53], [4, 61], [5, 64], [6, 72], [7, 73], [8, 81]].map(([x, y]) => ({ x, y }));
    let m = 3, c = 50, cancel = null, drag = null;
    const W = 600, H = 330, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    const sx = x => 50 + x / 9 * 520, sy = y => 300 - (y - 30) / 70 * 280, iy = py => 30 + (300 - py) / 280 * 70;
    const sm = V.slider('slope m', 0, 100, 1, m * 10, v => { m = v / 10; draw(); }, v => (v / 10).toFixed(1));
    const scl = V.slider('intercept c', 0, 80, 1, c, v => { c = v; draw(); });
    const ols = () => { const mx = V.mean(pts.map(p => p.x)), my = V.mean(pts.map(p => p.y)); const b = pts.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0) / pts.reduce((s, p) => s + (p.x - mx) ** 2, 0); return [b, my - b * mx]; };
    const sse = (mm, cc) => pts.reduce((s, p) => s + (p.y - (mm * p.x + cc)) ** 2, 0);
    root.append(V.h('div', { class: 'vis-row' }, sm, scl, V.btn('Fit by least squares', () => {
        const [bm, bc] = ols(), m0 = m, c0 = c; if (cancel) cancel();
        cancel = V.tween(1100, t => { m = m0 + (bm - m0) * t; c = c0 + (bc - c0) * t; sync(); draw(); });
    }, 'primary'), V.btn('Lecture line: 5h + 40', () => { m = 5; c = 40; sync(); draw(); })), svg, read,
        V.h('p', { class: 'vis-note' }, 'Drag any student up or down. Each square\'s area is that student\'s squared error; OLS chooses the line with the smallest total area.'));
    function sync() { sm.input.value = Math.round(m * 10); sm.querySelector('output').textContent = m.toFixed(1); scl.input.value = Math.round(c); scl.querySelector('output').textContent = Math.round(c); }
    svg.addEventListener('pointermove', e => { if (drag === null) return; const p = V.svgPoint(svg, e); pts[drag].y = Math.max(32, Math.min(99, iy(p.y))); draw(); });
    svg.addEventListener('pointerup', () => { drag = null; });
    svg.addEventListener('pointerleave', () => { drag = null; });
    function draw() {
        V.clear(svg); const rr = V.rng(8);
        V.arrow(svg, 50, 300, 585, 300, '#94a3b8', 1.2, rr); V.arrow(svg, 50, 300, 50, 12, '#94a3b8', 1.2, rr);
        V.text(svg, 540, 318, 'study hours →', { size: 12, color: '#64748b' }); V.text(svg, 56, 16, 'score', { size: 12, color: '#64748b', anchor: 'start' });
        for (let h = 1; h <= 8; h++) V.text(svg, sx(h), 312, String(h), { size: 11, color: '#94a3b8' });
        pts.forEach(p => {
            const yh = m * p.x + c, e = p.y - yh, side = Math.abs(sy(p.y) - sy(yh));
            svg.append(V.s('rect', { x: sx(p.x), y: Math.min(sy(p.y), sy(yh)), width: side, height: side, fill: e >= 0 ? 'rgba(124,58,237,.16)' : 'rgba(225,29,72,.14)', stroke: e >= 0 ? V.C.violet : V.C.rose, 'stroke-width': 1 }));
            svg.append(V.s('line', { x1: sx(p.x), x2: sx(p.x), y1: sy(p.y), y2: sy(yh), stroke: e >= 0 ? V.C.violet : V.C.rose, 'stroke-width': 2 }));
        });
        svg.append(V.s('line', { x1: sx(0), y1: sy(c), x2: sx(9), y2: sy(m * 9 + c), stroke: V.C.ink, 'stroke-width': 2.5 }));
        pts.forEach((p, i) => {
            const dot = V.s('circle', { cx: sx(p.x), cy: sy(p.y), r: 7, fill: V.C.sky, stroke: '#fff', 'stroke-width': 2, style: 'cursor:ns-resize' });
            dot.append(V.s('title', {}, `${p.x} h, score ${V.fmt(p.y, 1)}, residual ${V.fmt(p.y - (m * p.x + c), 1)}`));
            dot.addEventListener('pointerdown', e => { drag = i; svg.setPointerCapture(e.pointerId); });
            svg.append(dot);
        });
        const [bm, bc] = ols(), cur = sse(m, c), best = sse(bm, bc);
        read.innerHTML = `ŷ = ${m.toFixed(2)}·hours + ${c.toFixed(1)}  ·  SSE = Σ(y - ŷ)² = <b>${V.fmt(cur, 1)}</b> (least-squares minimum: ${V.fmt(best, 1)} at ŷ = ${bm.toFixed(2)}·hours + ${bc.toFixed(1)}). ` +
            `Prediction for 6 hours: ${V.fmt(m * 6 + c, 1)}. Positive residuals (violet) mean the line underpredicts; negative (red) mean it overpredicts - squaring stops them cancelling.`;
    }
    draw();
};

// Multiple regression in 3D: a plane through the slide's car data
ML_VIS.l6_plane3d = async function (root) {
    // The 36-car dataset whose first six rows appear on the slide: [name, volume (cm3), weight (kg), CO2 (g/km)]
    const raw = '1000,790,99;1200,1160,95;1000,929,95;900,865,90;1500,1140,105;1000,929,105;1400,1109,90;1500,1365,92;1500,1112,98;1600,1150,99;1100,980,99;1300,990,101;1000,1112,99;1600,1252,94;1600,1326,97;1600,1330,97;1600,1365,99;2200,1280,104;1600,1119,104;2000,1328,105;1600,1584,94;2000,1428,99;2100,1365,99;1600,1415,99;2000,1415,99;1500,1465,102;2000,1490,104;2000,1725,114;1600,1523,109;2000,1705,114;2100,1605,115;2000,1746,117;1600,1235,104;1600,1390,108;1600,1405,109;2500,1395,120';
    const named = ['Toyota Aygo', 'Mitsubishi Space Star', 'Skoda Citigo', 'Fiat 500', 'Mini Cooper', 'VW Up!'];
    const cars = raw.split(';').map((r, i) => { const [v, w, c] = r.split(',').map(Number); return [named[i] || '', v, w, c]; });
    let mode = 'plane';
    const read = V.h('p', { class: 'vis-readout' });
    root.append(V.seg([['line', 'Volume only (simple regression)'], ['plane', 'Volume + Weight (multiple regression)']], mode, v => { mode = v; show(); }), read);
    const sc = await V.scene3d(root, { radius: 7, phi: 1.15, theta: 0.6, target: [0, 0.2, 0], label: 'Regression plane through car data' });
    if (!sc) return;
    const { THREE, scene } = sc;
    const X = cars.map(r => r[1]), Wt = cars.map(r => r[2]), Y = cars.map(r => r[3]);
    const nx = v => (v - 1700) / 800 * 1.6, nz = v => (v - 1268) / 478 * 1.6, ny = v => (v - 105) / 15 * 1.2;
    const fitPlane = () => {
        const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0];
        cars.forEach((r, i) => { const f = [1, X[i], Wt[i]]; for (let a = 0; a < 3; a++) { b[a] += f[a] * Y[i]; for (let d = 0; d < 3; d++) A[a][d] += f[a] * f[d]; } });
        return solve(A, b);
    };
    const fitLine = () => { const mx = V.mean(X), my = V.mean(Y); const s = X.reduce((t, x, i) => t + (x - mx) * (Y[i] - my), 0) / X.reduce((t, x) => t + (x - mx) ** 2, 0); return [my - s * mx, s]; };
    const P = fitPlane(), Ln = fitLine();
    scene.add(V.line3d(THREE, [[-2, -1.3, -2], [2, -1.3, -2]], 0x94a3b8), V.line3d(THREE, [[-2, -1.3, -2], [-2, -1.3, 2]], 0x94a3b8), V.line3d(THREE, [[-2, -1.3, -2], [-2, 1.6, -2]], 0x94a3b8));
    [['engine volume →', [0.6, -1.3, -2.35]], ['weight →', [-2.4, -1.3, 0.6]], ['CO₂', [-2, 1.85, -2]]].forEach(([t, p]) => { const s = V.label3d(THREE, t, '#475569', 0.26); s.position.set(...p); scene.add(s); });
    const g = new THREE.PlaneGeometry(3.6, 3.6, 8, 8); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) { const vx = pos.getX(i) / 1.6 * 800 + 1700, vz = pos.getZ(i) / 1.6 * 478 + 1268; pos.setY(i, ny(P[0] + P[1] * vx + P[2] * vz)); }
    g.computeVertexNormals();
    const plane = new THREE.Group();
    plane.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x7c3aed, transparent: true, opacity: .28, side: THREE.DoubleSide })),
        new THREE.LineSegments(new THREE.WireframeGeometry(g), new THREE.LineBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: .3 })));
    scene.add(plane);
    const line = V.line3d(THREE, [[nx(900), ny(Ln[0] + Ln[1] * 900), 0], [nx(2500), ny(Ln[0] + Ln[1] * 2500), 0]], 0x7c3aed);
    scene.add(line);
    const dots = [], sticks = [];
    cars.forEach((r, i) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r[0] ? 0.075 : 0.055, 14, 10), new THREE.MeshLambertMaterial({ color: r[0] ? 0xd97706 : 0x0284c7 }));
        scene.add(m); dots.push(m);
        const lab = V.label3d(THREE, r[0] || ' ', '#334155', 0.16); scene.add(lab); dots.push(lab);
    });
    function show() {
        sticks.forEach(s => scene.remove(s)); sticks.length = 0;
        let sse = 0;
        cars.forEach((r, i) => {
            const z = mode === 'plane' ? nz(r[2]) : 0, yh = mode === 'plane' ? P[0] + P[1] * r[1] + P[2] * r[2] : Ln[0] + Ln[1] * r[1];
            dots[2 * i].position.set(nx(r[1]), ny(r[3]), z); dots[2 * i + 1].position.set(nx(r[1]), ny(r[3]) + 0.22, z);
            const s = V.line3d(THREE, [[nx(r[1]), ny(r[3]), z], [nx(r[1]), ny(yh), z]], 0xe11d48); scene.add(s); sticks.push(s);
            sse += (r[3] - yh) ** 2;
        });
        plane.visible = mode === 'plane'; line.visible = mode === 'line'; sc.dirty();
        read.innerHTML = mode === 'plane'
            ? `Fitted plane on 36 cars (amber = the six on the slide): CO₂ = ${V.fmt(P[0], 1)} + ${V.fmt(P[1], 5)}·Volume + ${V.fmt(P[2], 5)}·Weight. Red sticks are residuals (SSE ${V.fmt(sse, 1)}). Each coefficient is the change in predicted CO₂ per unit of its feature while the other is held constant - still a linear model. A 1,300 cm³, 2,300 kg car would be predicted ${V.fmt(P[0] + P[1] * 1300 + P[2] * 2300, 1)} g/km.`
            : `Fitted line: CO₂ = ${V.fmt(Ln[0], 1)} + ${V.fmt(Ln[1], 4)}·Volume (SSE ${V.fmt(sse, 1)}). With one predictor, cars with the same engine but different weights get the same prediction.`;
    }
    show();
};

// Sigmoid and threshold versus a straight regression line on 0/1 labels
ML_VIS.l6_sigmoid = function (root) {
    const r = V.rng(12), pts = [];
    for (let i = 0; i < 22; i++) { const x = r() * 10, c = x + V.gauss(r) * 1.4 > 5.5 ? 1 : 0; pts.push({ x, c }); }
    let w = 1.4, b = -7.7, thr = 0.5, probe = 6;
    const W = 600, H = 300, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    const sx = x => 50 + x / 10 * 520, sy = p => 250 - p * 200;
    const mx = V.mean(pts.map(p => p.x)), my = V.mean(pts.map(p => p.c));
    const lb = pts.reduce((s, p) => s + (p.x - mx) * (p.c - my), 0) / pts.reduce((s, p) => s + (p.x - mx) ** 2, 0), la = my - lb * mx;
    root.append(V.h('div', { class: 'vis-row' },
        V.slider('weight w', 2, 40, 1, 14, v => { w = v / 10; draw(); }, v => (v / 10).toFixed(1)),
        V.slider('bias b', -200, 0, 1, -77, v => { b = v / 10; draw(); }, v => (v / 10).toFixed(1)),
        V.slider('threshold', 10, 90, 5, 50, v => { thr = v / 100; draw(); }, v => (v / 100).toFixed(2)),
        V.slider('new transaction amount', 0, 100, 1, 60, v => { probe = v / 10; draw(); }, v => 'RM' + (v / 10).toFixed(1) + 'k')), svg, read);
    const sig = z => 1 / (1 + Math.exp(-z));
    function draw() {
        V.clear(svg); const rr = V.rng(4);
        svg.append(V.s('rect', { x: 50, y: 10, width: 520, height: 40, fill: 'rgba(225,29,72,.06)' }), V.s('rect', { x: 50, y: 250, width: 520, height: 40, fill: 'rgba(225,29,72,.06)' }));
        V.text(svg, 565, 24, 'impossible probability > 1', { size: 11, color: V.C.rose, anchor: 'end' });
        V.text(svg, 565, 282, 'impossible probability < 0', { size: 11, color: V.C.rose, anchor: 'end' });
        V.arrow(svg, 50, 250, 585, 250, '#94a3b8', 1.2, rr); V.rline(svg, 50, 290, 50, 10, '#94a3b8', 1.2, rr);
        [0, 0.5, 1].forEach(p => V.text(svg, 42, sy(p), String(p), { size: 11, color: '#64748b', anchor: 'end' }));
        V.text(svg, 520, 268, 'transaction amount →', { size: 12, color: '#64748b' });
        svg.append(V.s('line', { x1: 50, x2: 570, y1: sy(thr), y2: sy(thr), stroke: '#94a3b8', 'stroke-dasharray': '5 4' }));
        V.text(svg, 56, sy(thr) - 8, 'threshold ' + thr.toFixed(2), { size: 11, color: '#64748b', anchor: 'start' });
        svg.append(V.s('line', { x1: sx(0), y1: sy(la), x2: sx(10), y2: sy(la + lb * 10), stroke: V.C.slate, 'stroke-width': 2, 'stroke-dasharray': '7 5' }));
        let d = ''; for (let i = 0; i <= 200; i++) { const x = i / 20; d += (i ? 'L' : 'M') + sx(x) + ' ' + sy(sig(w * x + b)); }
        svg.append(V.s('path', { d, fill: 'none', stroke: V.C.violet, 'stroke-width': 3 }));
        let ok = 0;
        pts.forEach(p => {
            const pred = sig(w * p.x + b) >= thr ? 1 : 0; ok += pred === p.c;
            const c = V.s('circle', { cx: sx(p.x), cy: sy(p.c), r: 6, fill: p.c ? V.C.rose : V.C.green, stroke: pred === p.c ? '#fff' : V.C.ink, 'stroke-width': pred === p.c ? 1.5 : 2.5 });
            c.append(V.s('title', {}, `RM${p.x.toFixed(1)}k: actually ${p.c ? 'fraud' : 'legit'}, predicted ${pred ? 'fraud' : 'legit'}`)); svg.append(c);
        });
        const z = w * probe + b, pp = sig(z);
        svg.append(V.s('line', { x1: sx(probe), x2: sx(probe), y1: 250, y2: sy(pp), stroke: V.C.amber, 'stroke-width': 2 }));
        svg.append(V.s('circle', { cx: sx(probe), cy: sy(pp), r: 7, fill: V.C.amber, stroke: '#fff', 'stroke-width': 2 }));
        read.innerHTML = `New transaction: z = w·x + b = ${w.toFixed(1)}x${probe.toFixed(1)} + (${b.toFixed(1)}) = <b>${z.toFixed(2)}</b>, σ(z) = 1/(1+e<sup>-z</sup>) = <b>${pp.toFixed(3)}</b> → <b>${pp >= thr ? 'Fraud' : 'Legitimate'}</b> (threshold ${thr.toFixed(2)}). ` +
            `Training accuracy ${ok}/${pts.length}; outlined points are misclassified. The dashed straight line is linear regression on the same 0/1 labels - it leaves the 0-1 band, so it cannot be a probability.`;
    }
    draw();
};

// Decision tree: explore one split, or grow a tree
ML_VIS.l6_tree = function (root) {
    const pts = l6Data();
    let mode = 'split', feat = 'y', thr = 6.5, depth = 2, cancel = null;
    const W = 340, H = 300, pad = 34, svg = V.svg(W, H), side = V.svg(420, 300), read = V.h('p', { class: 'vis-readout' });
    const { sx, sy } = l6Scatter(svg, W, H, pad);
    const tLabel = t => feat === 'x' ? V.fmt(t, 0) + ' years' : 'RM' + V.fmt(t, 1) + 'k';
    const tSl = V.slider('threshold', 0, 100, 1, 39, v => { const R = feat === 'x' ? L6X : L6Y; thr = R[0] + v / 100 * (R[1] - R[0]); draw(); }, v => { const R = feat === 'x' ? L6X : L6Y; return tLabel(R[0] + v / 100 * (R[1] - R[0])); });
    const dSl = V.slider('max depth', 1, 4, 1, depth, v => { depth = v; draw(); });
    const fSeg = V.seg([['y', 'split on income'], ['x', 'split on age']], feat, v => { feat = v; thr = feat === 'x' ? 40 : 6.5; syncT(); draw(); });
    const best = V.btn('Find best split', () => {
        const cand = l6Candidates(pts, feat); if (cancel) cancel();
        cancel = V.tween(1600, t => { thr = cand[Math.min(cand.length - 1, Math.floor(t * cand.length))]; syncT(); draw(); }, () => { const b = l6Best(pts, [feat]); thr = b.t; syncT(); draw(); });
    }, 'primary');
    const ctrl = V.h('div', { class: 'vis-row' });
    root.append(V.seg([['split', 'Explore one split (Gini)'], ['grow', 'Grow a tree (CART)']], mode, v => { mode = v; draw(); }), ctrl, V.h('div', { class: 'vis-split' }, svg, side), read,
        V.h('p', { class: 'vis-note' }, 'Violet circles buy, amber squares do not. Gini = 1 - Σ pᵢ²; a split is scored by the size-weighted Gini of its two children.'));
    function syncT() { const R = feat === 'x' ? L6X : L6Y; tSl.input.value = Math.round((thr - R[0]) / (R[1] - R[0]) * 100); tSl.querySelector('output').textContent = tLabel(thr); }
    function base() { V.clear(svg); l6Axes(svg, W, H, pad, V.rng(6)); }
    function draw() {
        V.clear(ctrl); V.clear(side);
        if (mode === 'split') {
            ctrl.append(fSeg, tSl, best);
            base();
            const L = pts.filter(p => p[feat] <= thr), R = pts.filter(p => p[feat] > thr), wg = (L.length * l6Gini(L) + R.length * l6Gini(R)) / pts.length;
            if (feat === 'x') svg.append(V.s('line', { x1: sx(thr), x2: sx(thr), y1: 4, y2: H - pad + 10, stroke: V.C.ink, 'stroke-width': 2.5 }));
            else svg.append(V.s('line', { x1: pad, x2: W - 6, y1: sy(thr), y2: sy(thr), stroke: V.C.ink, 'stroke-width': 2.5 }));
            l6Points(svg, pts, sx, sy);
            const cand = l6Candidates(pts, feat), gs = cand.map(t => { const a = pts.filter(p => p[feat] <= t), b = pts.filter(p => p[feat] > t); return (a.length * l6Gini(a) + b.length * l6Gini(b)) / pts.length; });
            const R0 = feat === 'x' ? L6X : L6Y, cx = t => 40 + (t - R0[0]) / (R0[1] - R0[0]) * 360, cy = g => 250 - g / 0.5 * 220, rr = V.rng(2);
            V.arrow(side, 40, 250, 410, 250, '#94a3b8', 1.2, rr); V.arrow(side, 40, 250, 40, 20, '#94a3b8', 1.2, rr);
            V.text(side, 220, 275, (feat === 'x' ? 'age' : 'income') + ' threshold →', { size: 12, color: '#64748b' });
            V.text(side, 46, 18, 'weighted Gini', { size: 12, color: '#64748b', anchor: 'start' });
            [0, 0.25, 0.5].forEach(g => V.text(side, 34, cy(g), String(g), { size: 11, color: '#64748b', anchor: 'end' }));
            side.append(V.s('path', { d: cand.map((t, i) => (i ? 'L' : 'M') + cx(t) + ' ' + cy(gs[i])).join(''), fill: 'none', stroke: V.C.violet, 'stroke-width': 2.2 }));
            side.append(V.s('circle', { cx: cx(thr), cy: cy(wg), r: 6, fill: V.C.amber }));
            const f = feat === 'x' ? 'age' : 'income', fmt = v => feat === 'x' ? V.fmt(v, 1) : 'RM' + V.fmt(v, 1) + 'k';
            read.innerHTML = `Root: ${pts.length} customers, Gini ${V.fmt(l6Gini(pts), 3)}. Split "${f} ≤ ${fmt(thr)}": left ${L.length} (${L.filter(p => p.c).length} buy, Gini ${V.fmt(l6Gini(L), 3)}), right ${R.length} (${R.filter(p => p.c).length} buy, Gini ${V.fmt(l6Gini(R), 3)}). ` +
                `Weighted Gini = ${L.length}/${pts.length}·${V.fmt(l6Gini(L), 3)} + ${R.length}/${pts.length}·${V.fmt(l6Gini(R), 3)} = <b>${V.fmt(wg, 3)}</b>. The tree picks the threshold at the bottom of the curve.`;
        } else {
            ctrl.append(dSl);
            base();
            const tree = l6Grow(pts, depth, null);
            const nX = 34, nY = 28;
            for (let i = 0; i < nX; i++) for (let j = 0; j < nY; j++) {
                const x = L6X[0] + (i + .5) / nX * (L6X[1] - L6X[0]), y = L6Y[0] + (j + .5) / nY * (L6Y[1] - L6Y[0]), cls = l6Predict(tree, { x, y });
                svg.append(V.s('rect', { x: sx(L6X[0] + i / nX * (L6X[1] - L6X[0])), y: sy(L6Y[0] + (j + 1) / nY * (L6Y[1] - L6Y[0])), width: (W - pad - 10) / nX + .5, height: (H - pad - 10) / nY + .5, fill: cls ? 'rgba(124,58,237,.14)' : 'rgba(217,119,6,.12)' }));
            }
            l6Points(svg, pts, sx, sy);
            const acc = pts.filter(p => l6Predict(tree, p) === p.c).length;
            let leaves = 0;
            const lay = (nd, x0, x1, y, d) => {
                const x = (x0 + x1) / 2, span = x1 - x0, fs = Math.max(8, Math.min(11, span / 7));
                if (nd.leaf) {
                    leaves++;
                    const lw = Math.min(44, span - 4);
                    V.rrect(side, x - lw / 2, y - 12, lw, 24, nd.cls ? V.C.violet : V.C.amber, nd.cls ? V.C.violetS : V.C.amberS, V.rng(d + x));
                    V.text(side, x, y, `${nd.ones}/${nd.n - nd.ones}`, { size: fs }); return;
                }
                const yc = y + 62, nw = Math.min(80, span - 4);
                [[nd.L, x0, x], [nd.R, x, x1]].forEach(([c, a, b]) => side.append(V.s('line', { x1: x, y1: y + 12, x2: (a + b) / 2, y2: yc - 12, stroke: '#94a3b8' })));
                V.rrect(side, x - nw / 2, y - 13, nw, 26, V.C.slate, '#fff', V.rng(d * 7 + x));
                V.text(side, x, y, `${nd.f === 'x' ? 'age' : 'inc'} ≤ ${V.fmt(nd.t, 1)}`, { size: fs });
                lay(nd.L, x0, x, yc, d + 1); lay(nd.R, x, x1, yc, d + 1);
            };
            lay(tree, 0, 420, 22, 0);
            read.innerHTML = `Depth ${depth}: ${leaves} leaves, training accuracy ${acc}/${pts.length}. Leaves show buyers/non-buyers. ` +
                (depth >= 4 ? 'Deep trees carve tiny boxes around individual noisy points - perfect on training data, unreliable on new customers (overfitting).' : 'Each level asks one more yes/no question; the shaded regions are the IF-THEN rules.');
        }
    }
    draw();
};

// Random forest: bootstrap samples + random feature choice, then majority vote
ML_VIS.l6_forest = function (root) {
    const pts = l6Data(4), MAXT = 25;
    const r = V.rng(31), forest = [];
    for (let t = 0; t < MAXT; t++) {
        const sample = Array.from({ length: pts.length }, () => pts[Math.floor(r() * pts.length)]);
        const tree = l6Grow(sample, 3, () => [r() < 0.5 ? 'x' : 'y']);
        forest.push({ tree, uniq: new Set(sample).size });
    }
    let nT = 1, probe = { x: 35, y: 7 }, timer = null;
    const W = 340, H = 300, pad = 34, svg = V.svg(W, H), minis = V.h('div', { class: 'vis-minis' }), read = V.h('p', { class: 'vis-readout' });
    const { sx, sy, ix, iy } = l6Scatter(svg, W, H, pad);
    const sl = V.slider('trees in the forest', 1, MAXT, 1, nT, v => { nT = v; draw(); });
    const grow = V.btn('Grow forest', () => {
        if (timer) { clearInterval(timer); timer = null; grow.textContent = 'Grow forest'; return; }
        nT = 0; grow.textContent = 'Pause';
        timer = setInterval(() => { nT++; sl.input.value = nT; sl.querySelector('output').textContent = nT; draw(); if (nT >= MAXT) { clearInterval(timer); timer = null; grow.textContent = 'Grow forest'; } }, 260);
    }, 'primary');
    svg.addEventListener('click', e => { const p = V.svgPoint(svg, e); probe = { x: Math.max(L6X[0], Math.min(L6X[1], ix(p.x))), y: Math.max(L6Y[0], Math.min(L6Y[1], iy(p.y))) }; draw(); });
    root.append(V.h('div', { class: 'vis-row' }, sl, grow), V.h('div', { class: 'vis-split' }, svg, minis), read,
        V.h('p', { class: 'vis-note' }, 'Click the map to place a new customer. Each tree sees a bootstrap sample (drawn with replacement) and may only use one randomly chosen feature at each split. Shading = share of trees voting "buys".'));
    function vote(p, k) { return forest.slice(0, k).filter(f => l6Predict(f.tree, p)).length; }
    function draw() {
        V.clear(svg); l6Axes(svg, W, H, pad, V.rng(6));
        const nX = 34, nY = 28;
        for (let i = 0; i < nX; i++) for (let j = 0; j < nY; j++) {
            const x = L6X[0] + (i + .5) / nX * (L6X[1] - L6X[0]), y = L6Y[0] + (j + .5) / nY * (L6Y[1] - L6Y[0]), s = vote({ x, y }, nT) / nT;
            svg.append(V.s('rect', { x: sx(L6X[0] + i / nX * (L6X[1] - L6X[0])), y: sy(L6Y[0] + (j + 1) / nY * (L6Y[1] - L6Y[0])), width: (W - pad - 10) / nX + .5, height: (H - pad - 10) / nY + .5, fill: s >= .5 ? `rgba(124,58,237,${.06 + .22 * s})` : `rgba(217,119,6,${.06 + .2 * (1 - s)})` }));
        }
        l6Points(svg, pts, sx, sy, 4);
        const v = vote(probe, nT);
        svg.append(V.s('path', { d: `M${sx(probe.x)} ${sy(probe.y) - 10} l10 10 l-10 10 l-10 -10 z`, fill: v * 2 >= nT ? V.C.violet : V.C.amber, stroke: V.C.ink, 'stroke-width': 2 }));
        V.clear(minis);
        forest.slice(0, Math.min(nT, 6)).forEach((f, t) => {
            const m = V.svg(140, 110, 'vis-mini'), mx = x => (x - L6X[0]) / (L6X[1] - L6X[0]) * 140, my = y => 110 - (y - L6Y[0]) / (L6Y[1] - L6Y[0]) * 110;
            for (let i = 0; i < 20; i++) for (let j = 0; j < 16; j++) {
                const x = L6X[0] + (i + .5) / 20 * (L6X[1] - L6X[0]), y = L6Y[0] + (j + .5) / 16 * (L6Y[1] - L6Y[0]), c = l6Predict(f.tree, { x, y });
                m.append(V.s('rect', { x: mx(L6X[0] + i / 20 * (L6X[1] - L6X[0])), y: my(L6Y[0] + (j + 1) / 16 * (L6Y[1] - L6Y[0])), width: 7.5, height: 7.4, fill: c ? '#ddd6fe' : '#fde68a' }));
            }
            const says = l6Predict(f.tree, probe);
            m.append(V.s('circle', { cx: mx(probe.x), cy: my(probe.y), r: 4, fill: says ? V.C.violet : V.C.amber, stroke: V.C.ink }));
            minis.append(V.h('figure', { class: 'vis-minifig' }, m, V.h('figcaption', {}, `Tree ${t + 1}: ${f.uniq} unique of ${pts.length} rows · says ${says ? 'buys' : 'no'}`)));
        });
        const single = l6Predict(forest[0].tree, probe);
        read.innerHTML = `New customer (age ${V.fmt(probe.x, 0)}, RM${V.fmt(probe.y, 1)}k): <b>${v} of ${nT}</b> tree${nT > 1 ? 's' : ''} vote "buys" → forest predicts <b>${v * 2 >= nT ? 'buys' : 'does not buy'}</b> (majority vote). Tree 1 alone says ${single ? 'buys' : 'no'}. ` +
            'For regression the forest would average the trees instead, e.g. (400,000 + 430,000 + 420,000) / 3 = RM416,667. More trees smooth the boundary because their individual mistakes differ.';
    }
    draw();
};
// Lecture 7 visuals: SVM, kernels, Naive Bayes, KNN and neural networks

// Linear soft-margin SVM (dual coordinate descent), draggable points and a C slider
ML_VIS.l7_svm = function (root) {
    const pts = [
        [6.2, 7.1, 1], [7.4, 6.0, 1], [8.1, 8.2, 1], [6.8, 8.8, 1], [8.8, 6.6, 1], [5.6, 8.4, 1], [7.6, 4.9, 1], [4.6, 6.1, 1],
        [2.2, 3.1, -1], [3.4, 2.0, -1], [1.6, 4.6, -1], [3.9, 3.8, -1], [2.6, 1.4, -1], [4.4, 1.9, -1], [1.2, 2.2, -1], [5.6, 4.7, -1],
    ].map(([x, y, c]) => ({ x, y, c }));
    let C = 1, model = null, drag = null, cancel = null;
    const W = 560, H = 340, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    const sx = x => 40 + x / 10 * 500, sy = y => 320 - y / 10 * 300, ix = px => (px - 40) / 500 * 10, iy = py => (320 - py) / 300 * 10;
    const Cs = [0.01, 0.03, 0.1, 0.3, 1, 3, 10, 100];
    root.append(V.slider('C (penalty for margin violations)', 0, Cs.length - 1, 1, 4, v => { C = Cs[v]; retrain(); }, v => String(Cs[v])), svg, read,
        V.h('p', { class: 'vis-note' }, 'Drag any point. Solid line: w·x + b = 0. Dashed: the margins w·x + b = ±1. Ringed points are support vectors (α > 0); red outlines violate the margin.'));
    function train() {
        const B = 5, X = pts.map(p => [p.x, p.y, B]), a = new Array(pts.length).fill(0), w = [0, 0, 0];
        const Q = X.map(x => x[0] * x[0] + x[1] * x[1] + x[2] * x[2]);
        for (let pass = 0; pass < 800; pass++) {
            let maxPG = 0;
            for (let i = 0; i < pts.length; i++) {
                const y = pts[i].c, G = y * (w[0] * X[i][0] + w[1] * X[i][1] + w[2] * X[i][2]) - 1;
                const PG = a[i] === 0 ? Math.min(G, 0) : a[i] === C ? Math.max(G, 0) : G;
                maxPG = Math.max(maxPG, Math.abs(PG));
                if (Math.abs(PG) > 1e-12) { const old = a[i]; a[i] = Math.min(Math.max(a[i] - G / Q[i], 0), C); const d = (a[i] - old) * y; w[0] += d * X[i][0]; w[1] += d * X[i][1]; w[2] += d * X[i][2]; }
            }
            if (maxPG < 1e-6) break;
        }
        return { w: [w[0], w[1]], b: w[2] * B, a };
    }
    function retrain() {
        const next = train(), prev = model;
        if (cancel) cancel();
        if (!prev) { model = next; draw(); return; }
        cancel = V.tween(450, t => { model = { w: [prev.w[0] + (next.w[0] - prev.w[0]) * t, prev.w[1] + (next.w[1] - prev.w[1]) * t], b: prev.b + (next.b - prev.b) * t, a: next.a }; draw(); });
    }
    svg.addEventListener('pointermove', e => { if (drag === null) return; const p = V.svgPoint(svg, e); pts[drag].x = Math.max(0.2, Math.min(9.8, ix(p.x))); pts[drag].y = Math.max(0.2, Math.min(9.8, iy(p.y))); model = train(); draw(); });
    svg.addEventListener('pointerup', () => { drag = null; }); svg.addEventListener('pointerleave', () => { drag = null; });
    const lineAt = (w, b, k) => {
        // points of w·x + b = k clipped to the 0..10 box
        const out = [];
        if (Math.abs(w[1]) > 1e-9) [0, 10].forEach(x => { const y = (k - b - w[0] * x) / w[1]; if (y >= 0 && y <= 10) out.push([x, y]); });
        if (Math.abs(w[0]) > 1e-9) [0, 10].forEach(y => { const x = (k - b - w[1] * y) / w[0]; if (x >= 0 && x <= 10) out.push([x, y]); });
        return out.slice(0, 2);
    };
    function draw() {
        V.clear(svg); const { w, b, a } = model, rr = V.rng(3), nw = Math.hypot(w[0], w[1]);
        for (let i = 0; i < 25; i++) for (let j = 0; j < 15; j++) {
            const x = (i + .5) / 25 * 10, y = (j + .5) / 15 * 10, s = w[0] * x + w[1] * y + b;
            svg.append(V.s('rect', { x: sx(i / 25 * 10), y: sy((j + 1) / 15 * 10), width: 20.5, height: 20.5, fill: s >= 0 ? 'rgba(2,132,199,.07)' : 'rgba(225,29,72,.06)' }));
        }
        V.rline(svg, 40, 320, 545, 320, '#94a3b8', 1.2, rr); V.rline(svg, 40, 320, 40, 15, '#94a3b8', 1.2, rr);
        V.text(svg, 490, 334, 'income →', { size: 12, color: '#64748b' }); V.text(svg, 46, 14, 'savings', { size: 12, color: '#64748b', anchor: 'start' });
        [[-1, '5 4'], [1, '5 4'], [0, null]].forEach(([k, dash]) => {
            const seg = lineAt(w, b, k); if (seg.length < 2) return;
            svg.append(V.s('line', Object.assign({ x1: sx(seg[0][0]), y1: sy(seg[0][1]), x2: sx(seg[1][0]), y2: sy(seg[1][1]), stroke: k ? '#64748b' : V.C.ink, 'stroke-width': k ? 1.6 : 3 }, dash ? { 'stroke-dasharray': dash } : {})));
        });
        let sv = 0, viol = 0, err = 0;
        pts.forEach((p, i) => {
            const m = p.c * (w[0] * p.x + w[1] * p.y + b), isSV = a[i] > 1e-6;
            sv += isSV; viol += m < 1 - 1e-6; err += m < 0;
            if (isSV) svg.append(V.s('circle', { cx: sx(p.x), cy: sy(p.y), r: 12, fill: 'none', stroke: V.C.amber, 'stroke-width': 2.5 }));
            const dot = V.s('circle', { cx: sx(p.x), cy: sy(p.y), r: 7, fill: p.c > 0 ? V.C.sky : V.C.rose, stroke: m < 1 - 1e-6 ? V.C.red : '#fff', 'stroke-width': m < 1 - 1e-6 ? 3 : 1.5, style: 'cursor:grab' });
            dot.append(V.s('title', {}, `${p.c > 0 ? 'repaid' : 'defaulted'} · y(w·x+b) = ${m.toFixed(2)}${isSV ? ' · support vector' : ''}`));
            dot.addEventListener('pointerdown', e => { drag = i; svg.setPointerCapture(e.pointerId); });
            svg.append(dot);
        });
        read.innerHTML = `C = ${C}: margin width 2/‖w‖ = <b>${V.fmt(2 / nw, 2)}</b> units, <b>${sv}</b> support vectors, ${viol} margin violation${viol === 1 ? '' : 's'}, ${err} training error${err === 1 ? '' : 's'}. ` +
            (C >= 10 ? 'Large C punishes every violation, so the margin shrinks to fit the training points - risk of fitting noise.' : C <= 0.1 ? 'Small C tolerates violations, so the margin widens and more points become support vectors - a more regularized boundary.' : 'Only the ringed support vectors decide where the boundary sits; move any other point and nothing changes.');
    }
    retrain();
};

// Kernel idea in 3D: lift concentric circles with z = x² + y²
ML_VIS.l7_kernel3d = async function (root) {
    const r = V.rng(5), pts = [];
    for (let i = 0; i < 70; i++) { const a = r() * 2 * Math.PI, d = Math.sqrt(r()) * 0.42; pts.push({ x: d * Math.cos(a), y: d * Math.sin(a), c: 0 }); }
    for (let i = 0; i < 110; i++) { const a = r() * 2 * Math.PI, d = 0.72 + r() * 0.28; pts.push({ x: d * Math.cos(a), y: d * Math.sin(a), c: 1 }); }
    let lifted = 0, target = 1;
    const read = V.h('p', { class: 'vis-readout' });
    const btn = V.btn('Lift with z = x² + y²', () => { target = target ? 0 : 1; btn.textContent = target ? 'Drop back to 2D' : 'Lift with z = x² + y²'; animate(); }, 'primary');
    root.append(V.h('div', { class: 'vis-row' }, btn), read);
    const sc = await V.scene3d(root, { radius: 6.4, phi: 1.12, theta: 0.6, target: [0, 0.7, 0], label: 'Circles lifted into 3D' });
    if (!sc) return;
    const { THREE, scene } = sc, S = 1.6, H = 2.0;
    const floor = []; for (let k = 0; k <= 64; k++) { const a = k / 64 * 2 * Math.PI; floor.push([1.75 * Math.cos(a), 0, 1.75 * Math.sin(a)]); }
    scene.add(V.line3d(THREE, floor, 0xcbd5e1));
    const meshes = pts.map(p => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshLambertMaterial({ color: p.c ? 0xe11d48 : 0x0284c7 })); scene.add(m); return m; });
    const level = 0.33;
    const plane = new THREE.Mesh(new THREE.CircleGeometry(1.75, 48), new THREE.MeshLambertMaterial({ color: 0xc026d3, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    plane.rotation.x = -Math.PI / 2; plane.position.y = level * H; scene.add(plane);
    const ring = []; for (let k = 0; k <= 64; k++) { const a = k / 64 * 2 * Math.PI; ring.push([Math.sqrt(level) * S * Math.cos(a), 0.01, Math.sqrt(level) * S * Math.sin(a)]); }
    const circ = V.line3d(THREE, ring, 0xc026d3); scene.add(circ);
    function place() {
        pts.forEach((p, i) => meshes[i].position.set(p.x * S, lifted * (p.x * p.x + p.y * p.y) * H, p.y * S));
        plane.material.opacity = Math.max(0, lifted - 0.4) * 0.32; circ.visible = lifted > 0.6 || lifted < 0.05; sc.dirty();
        read.innerHTML = lifted > 0.5
            ? 'Lifted: every point gets height z = x² + y² (its squared distance from the centre). The blue inner disc sits low, the red ring sits high - one flat plane now separates them. Seen from above, that plane is the purple circle: a curved boundary in the original 2D space.'
            : 'Flat 2D view: the blue disc is surrounded by the red ring, so no straight line can separate them. Press Lift to add a third coordinate.';
    }
    function animate() { const from = lifted; V.tween(1400, t => { lifted = from + (target - from) * t; place(); }); }
    lifted = 0; place(); animate();
};

// Naive Bayes calculator on the lecture's customer-buying data (slide 74)
ML_VIS.l7_bayes = function (root) {
    const F = ['Weather', 'Temperature', 'Humidity', 'Wind', 'Day', 'Promotion'];
    const VALS = [['Sunny', 'Cloudy', 'Rainy'], ['Hot', 'Mild', 'Cool'], ['High', 'Normal'], ['Weak', 'Strong'], ['Weekday', 'Weekend'], ['Yes', 'No']];
    const rows = [
        ['Sunny', 'Hot', 'High', 'Weak', 'Weekday', 'Yes', 'No'], ['Sunny', 'Hot', 'High', 'Strong', 'Weekend', 'No', 'No'],
        ['Cloudy', 'Mild', 'High', 'Weak', 'Weekday', 'Yes', 'Yes'], ['Rainy', 'Cool', 'Normal', 'Weak', 'Weekend', 'Yes', 'Yes'],
        ['Rainy', 'Cool', 'Normal', 'Strong', 'Weekday', 'No', 'No'], ['Cloudy', 'Cool', 'Normal', 'Strong', 'Weekend', 'No', 'Yes'],
        ['Sunny', 'Mild', 'High', 'Weak', 'Weekend', 'Yes', 'No'], ['Sunny', 'Cool', 'Normal', 'Weak', 'Weekday', 'Yes', 'Yes'],
        ['Rainy', 'Mild', 'High', 'Weak', 'Weekend', 'No', 'Yes'], ['Cloudy', 'Hot', 'Normal', 'Strong', 'Weekday', 'Yes', 'Yes'],
    ];
    const x = ['Sunny', 'Cool', 'High', 'Weak', 'Weekend', 'Yes'];
    let laplace = false, shown = null;
    const pick = V.h('div', { class: 'vis-row' }), table = V.h('div', { class: 'vis-table-wrap' }), svg = V.svg(560, 110), read = V.h('p', { class: 'vis-readout' });
    F.forEach((f, j) => {
        const sel = V.h('select', { class: 'vis-input', 'aria-label': f });
        VALS[j].forEach(v => sel.append(V.h('option', v === x[j] ? { value: v, selected: 'selected' } : { value: v }, v)));
        sel.addEventListener('change', () => { x[j] = sel.value; draw(); });
        pick.append(V.h('label', { class: 'vis-slider' }, V.h('span', {}, f), sel));
    });
    root.append(pick, V.seg([[false, 'Plain counts'], [true, 'Laplace (add-one) smoothing']], laplace, v => { laplace = v; draw(); }), table, svg, read,
        V.h('p', { class: 'vis-note' }, 'Counts come from the ten rows on slide 74. Try Weather = Cloudy: no "No" customer was cloudy, so the plain No-score becomes exactly 0.'));
    function draw() {
        const res = ['Yes', 'No'].map(cls => {
            const sub = rows.filter(r => r[6] === cls), n = sub.length, prior = n / rows.length;
            const terms = x.map((v, j) => { const k = sub.filter(r => r[j] === v).length; return laplace ? [k + 1, n + VALS[j].length] : [k, n]; });
            const score = terms.reduce((s, [a, b]) => s * a / b, prior);
            return { cls, n, prior, terms, score };
        });
        const tot = res[0].score + res[1].score;
        table.innerHTML = '<table class="vis-table"><tr><th>Class</th><th>Prior</th>' + F.map((f, j) => `<th>P(${x[j]} | class)</th>`).join('') + '<th>Score</th></tr>' +
            res.map(r => `<tr><td><b>Buy = ${r.cls}</b></td><td>${r.n}/10</td>` + r.terms.map(([a, b]) => `<td${a === 0 ? ' class="neg"' : ''}>${a}/${b}</td>`).join('') + `<td><b>${r.score.toFixed(5)}</b></td></tr>`).join('') + '</table>';
        const post = res.map(r => tot ? r.score / tot : 0.5);
        const from = shown || post; shown = post;
        V.tween(500, t => {
            V.clear(svg);
            res.forEach((r, k) => {
                const v = from[k] + (post[k] - from[k]) * t, y = 14 + k * 46;
                V.text(svg, 110, y + 15, `P(Buy = ${r.cls} | X)`, { size: 13, anchor: 'end' });
                svg.append(V.s('rect', { x: 120, y, width: 380, height: 28, rx: 6, fill: '#f1f5f9' }), V.s('rect', { x: 120, y, width: Math.max(2, 380 * v), height: 28, rx: 6, fill: r.cls === 'Yes' ? V.C.green : V.C.rose }));
                V.text(svg, 126 + 380 * v, y + 15, (100 * v).toFixed(1) + '%', { size: 13, anchor: 'start', weight: 700 });
            });
        });
        const win = res[0].score >= res[1].score ? 'Yes' : 'No';
        read.innerHTML = `Score(C) = P(C) x Π P(xᵢ | C): Yes ${res[0].score.toFixed(5)}, No ${res[1].score.toFixed(5)} → predict <b>Buy = ${win}</b>. ` +
            `Normalizing (dividing by the sum, which plays the role of P(X)) gives the posteriors. ` +
            (res.some(r => r.score === 0) ? '<b>Zero-frequency problem:</b> one zero count wipes out the whole class - switch on Laplace smoothing.' : laplace ? 'Smoothing adds 1 to every count and K (the number of values) to every denominator, so nothing is exactly zero.' : 'For the default customer this reproduces the recount: Yes ≈ 0.00370, No ≈ 0.00703.');
        if (walk) walk.go(walk.index);
    }

    // Step-by-step walkthrough on the original ten-row table (follows the selects and the Laplace toggle above)
    const COLS = [...F, 'Buy'], wHost = V.h('div', { class: 'nb-walk' }), wTable = V.h('div', { class: 'vis-table-wrap' });    root.append(V.h('h4', { class: 'nb-walk-head' }, 'Walk through it on the original table'), wHost);
    function stats(cls) {
        const sub = rows.filter(r => r[6] === cls), n = sub.length;
        const terms = x.map((v, j) => { const k = sub.filter(r => r[j] === v).length; return laplace ? [k + 1, n + VALS[j].length, k] : [k, n, k]; });
        return { n, terms, score: terms.reduce((s, [a, b]) => s * a / b, n / rows.length) };
    }
    function frac(a, b) { return a + '/' + b; }
    function paint(step) {
        // step 0: dataset, 1: priors, 2..7: feature j = step-2, 8: multiply, 9: normalize
        const j = step >= 2 && step <= 7 ? step - 2 : -1;
        let h = '<table class="vis-table nb-table"><tr><th>#</th>' + COLS.map((c, k) => `<th${k === j || (step === 1 && k === 6) ? ' class="nb-col"' : ''}>${c}</th>`).join('') + '</tr>';
        rows.forEach((r, i) => {
            const cls = r[6] === 'Yes' ? 'nb-yes' : 'nb-no';
            h += `<tr><td>${i + 1}</td>` + r.map((v, k) => {
                let c = '';
                if (step === 1 && k === 6) c = cls;
                else if (j >= 0 && k === j) c = v === x[j] ? cls + ' nb-match' : 'nb-dim';
                else if (j >= 0 && k === 6) c = r[j] === x[j] ? cls : 'nb-dim';
                else if (j >= 0 || step === 1) c = 'nb-dim';
                return `<td${c ? ` class="${c}"` : ''}>${v}</td>`;
            }).join('') + '</tr>';
        });
        h += '<tr class="nb-new"><td>New</td>' + x.map((v, k) => `<td${k === j ? ' class="nb-match"' : ''}>${v}</td>`).join('') + '<td>?</td></tr></table>';
        wTable.innerHTML = h;
        const Y = stats('Yes'), N = stats('No'), add = laplace ? ' (Laplace: +1 on top, +K below)' : '';
        let t;
        if (step === 0) t = `Ten past customers, each with six features and a known <b>Buy</b> label. The bottom row is the new customer we want to classify. Naive Bayes only needs <b>counts</b> from this table.`;
        else if (step === 1) t = `<b>Priors.</b> Count the Buy column: <span class="nb-tag nb-yes">Yes = ${Y.n}</span> and <span class="nb-tag nb-no">No = ${N.n}</span>, so P(Yes) = ${Y.n}/10 and P(No) = ${N.n}/10. These are the class frequencies before looking at any feature.`;
        else if (j >= 0) {
            const [ya, yb, yk] = Y.terms[j], [na, nb, nk] = N.terms[j];
            t = `<b>${F[j]} = ${x[j]}.</b> Look only at the highlighted cells. Among the ${Y.n} <span class="nb-tag nb-yes">Yes</span> rows, ${yk} have ${F[j]} = ${x[j]} → P(${x[j]} | Yes) = <b>${frac(ya, yb)}</b>. Among the ${N.n} <span class="nb-tag nb-no">No</span> rows, ${nk} do → P(${x[j]} | No) = <b>${frac(na, nb)}</b>${add}.` +
                (ya === 0 || na === 0 ? ' <b>A zero count</b> - this one factor will make the whole class score 0.' : '') +
                ' The "naive" step: each feature is counted on its own, ignoring the others.';
        } else if (step === 8) {
            const line = (S, c) => `${c}: ${S.n}/10 x ` + S.terms.map(([a, b]) => frac(a, b)).join(' x ') + ` = <b>${S.score.toFixed(5)}</b>`;
            t = `<b>Multiply.</b> Score = prior x the six likelihoods.<br>${line(Y, 'Yes')}<br>${line(N, 'No')}`;
        } else {
            const tot = Y.score + N.score, py = tot ? Y.score / tot : 0.5, win = Y.score >= N.score ? 'Yes' : 'No';
            const ys = Y.score.toFixed(5), ns = N.score.toFixed(5), ts = tot.toFixed(5);
            t = `<b>Normalize and predict.</b><br>` +
                `<b>1. What the scores are.</b> Bayes' theorem says P(Yes | X) = P(X | Yes) x P(Yes) / P(X). The score from the previous step is the top half, P(X | Yes) x P(Yes) = ${ys}; likewise P(X | No) x P(No) = ${ns}. The missing piece is the denominator P(X).<br>` +
                `<b>2. Find P(X).</b> The new customer must be either a Yes or a No buyer, so P(X) = P(X | Yes) P(Yes) + P(X | No) P(No) - the two scores added: ${ys} + ${ns} = <b>${ts}</b>.` + (rows.some(r => x.every((v, k) => r[k] === v)) ? ' (We build P(X) from the per-feature counts rather than counting exact matches, which would be far too few to trust.)' : ' (We can\'t count P(X) straight from the table: no past customer matches all six values, so a direct count would give 0.)') + `<br>` +
                `<b>3. Divide.</b> P(Yes | X) = ${ys} / ${ts} = <b>${(100 * py).toFixed(1)}%</b>, P(No | X) = ${ns} / ${ts} = <b>${(100 * (1 - py)).toFixed(1)}%</b>. They add to 100%, as they must.<br>` +
                `<b>4. Predict.</b> The larger posterior wins → <b>Buy = ${win}</b>. P(X) is the same for both classes, so dividing by it can't change the winner - that's why many worked examples just compare the two scores and skip this step.`;
        }
        wHost.querySelector('.vis-readout').innerHTML = t;
    }
    const titles = ['The dataset', 'Count the priors'].concat(F.map(f => 'Likelihood: ' + f), ['Multiply the factors', 'Normalize and predict']);
    let walk = null;
    walk = V.stepper(wHost, titles.map((title, k) => ({ title, text: '', draw: () => paint(k) })), { ms: 2600 });
    wHost.insertBefore(wTable, wHost.querySelector('.vis-step-title'));
    draw();
};

// KNN decision regions: small K is jagged, large K is smooth; unscaled features distort the geometry
ML_VIS.l7_knn_k = function (root) {
    const r = V.rng(8), pts = [];
    for (let i = 0; i < 34; i++) pts.push({ x: 0.32 + V.gauss(r) * 0.15, y: 0.62 + V.gauss(r) * 0.16, c: 0 });
    for (let i = 0; i < 34; i++) pts.push({ x: 0.66 + V.gauss(r) * 0.15, y: 0.38 + V.gauss(r) * 0.16, c: 1 });
    pts.forEach(p => { p.x = Math.min(.98, Math.max(.02, p.x)); p.y = Math.min(.98, Math.max(.02, p.y)); });
    let K = 1, unscaled = false, probe = { x: 0.5, y: 0.5 };
    const W = 560, H = 330, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    const sx = x => 40 + x * 510, sy = y => 315 - y * 300;
    root.append(V.h('div', { class: 'vis-row' }, V.slider('K (neighbours that vote)', 0, 15, 1, 0, v => { K = 2 * v + 1; draw(); }, v => String(2 * v + 1)),
        V.seg([[false, 'Scaled features'], [true, 'Unscaled: x in RM, y in years']], unscaled, v => { unscaled = v; draw(); })), svg, read,
        V.h('p', { class: 'vis-note' }, 'Click to place a new customer. Shading shows what KNN would predict everywhere; dashed lines join the new customer to its K neighbours.'));
    svg.addEventListener('click', e => { const p = V.svgPoint(svg, e); probe = { x: Math.min(1, Math.max(0, (p.x - 40) / 510)), y: Math.min(1, Math.max(0, (315 - p.y) / 300)) }; draw(); });
    const d2 = (a, b) => unscaled ? ((a.x - b.x) * 25) ** 2 + (a.y - b.y) ** 2 : (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
    const knn = (q, k, skip) => pts.filter(p => p !== skip).map(p => [d2(p, q), p]).sort((a, b) => a[0] - b[0]).slice(0, k);
    const predict = (q, k, skip) => knn(q, k, skip).filter(n => n[1].c).length * 2 > k ? 1 : 0;
    function draw() {
        V.clear(svg);
        const nX = 56, nY = 30;
        for (let i = 0; i < nX; i++) for (let j = 0; j < nY; j++) {
            const q = { x: (i + .5) / nX, y: (j + .5) / nY };
            svg.append(V.s('rect', { x: sx(i / nX), y: sy((j + 1) / nY), width: 510 / nX + .4, height: 300 / nY + .4, fill: predict(q, K) ? 'rgba(192,38,211,.16)' : 'rgba(2,132,199,.13)' }));
        }
        const near = knn(probe, K);
        near.forEach(([, p]) => svg.append(V.s('line', { x1: sx(probe.x), y1: sy(probe.y), x2: sx(p.x), y2: sy(p.y), stroke: '#64748b', 'stroke-dasharray': '4 3' })));
        pts.forEach(p => svg.append(V.s('circle', { cx: sx(p.x), cy: sy(p.y), r: 5, fill: p.c ? '#c026d3' : V.C.sky, stroke: '#fff', 'stroke-width': 1.3 })));
        const pr = predict(probe, K);
        svg.append(V.s('path', { d: `M${sx(probe.x)} ${sy(probe.y) - 11} l11 11 l-11 11 l-11 -11 z`, fill: pr ? '#c026d3' : V.C.sky, stroke: V.C.ink, 'stroke-width': 2 }));
        const trainAcc = pts.filter(p => predict(p, K) === p.c).length, loo = pts.filter(p => predict(p, K, p) === p.c).length;
        read.innerHTML = `K = ${K}: ${near.filter(n => n[1].c).length} of ${K} neighbours are magenta → predict <b>${pr ? 'magenta' : 'blue'}</b>. Accuracy on the stored points: ${trainAcc}/${pts.length}; leave-one-out (each point predicted from the others): <b>${loo}/${pts.length}</b>. ` +
            (unscaled ? 'Without scaling, the x-axis numbers are 25x larger, so distance is almost all x: the regions become vertical stripes and y is ignored.' : K === 1 ? 'K = 1 memorizes: every stored point is "correct", but the boundary wraps around noise (overfitting).' : K >= 21 ? 'Large K smooths everything into a broad split and can ignore local structure (underfitting).' : 'Moderate K averages over a few neighbours, smoothing out individual noisy points.');
    }
    draw();
};

// One artificial neuron: weighted sum, bias and activation
ML_VIS.l7_neuron = function (root) {
    let x1 = 3, x2 = 4, w1 = 2, w2 = -1, b = 1, act = 'sigmoid', pulse = 1;
    const W = 600, H = 250, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    const f = { step: z => (z >= 0 ? 1 : 0), sigmoid: z => 1 / (1 + Math.exp(-z)), tanh: z => Math.tanh(z), relu: z => Math.max(0, z) };
    const sl = (lab, min, max, step, v, set) => V.slider(lab, min, max, step, v, nv => { set(nv); fire(); }, nv => Number(nv).toFixed(1));
    root.append(V.h('div', { class: 'vis-row' }, sl('x₁', -5, 5, 0.5, x1, v => { x1 = v; }), sl('x₂', -5, 5, 0.5, x2, v => { x2 = v; }), sl('bias b', -5, 5, 0.5, b, v => { b = v; })),
        V.h('div', { class: 'vis-row' }, sl('w₁', -3, 3, 0.5, w1, v => { w1 = v; }), sl('w₂', -3, 3, 0.5, w2, v => { w2 = v; }),
            V.seg([['step', 'step'], ['sigmoid', 'sigmoid'], ['tanh', 'tanh'], ['relu', 'ReLU']], act, v => { act = v; fire(); })), svg, read);
    function fire() { V.tween(700, t => { pulse = t; draw(); }); }
    function draw() {
        V.clear(svg); const rr = V.rng(2), z = w1 * x1 + w2 * x2 + b, a = f[act](z);
        const inputs = [[70, 60, 'x₁', x1, w1], [70, 140, 'x₂', x2, w2], [70, 215, '1', 1, b]];
        inputs.forEach(([x, y, lab, v, w]) => {
            const col = w >= 0 ? V.C.sky : V.C.rose;
            svg.append(V.s('line', { x1: x + 24, y1: y, x2: 296, y2: 130, stroke: col, 'stroke-width': 1.5 + Math.abs(w) * 1.6, opacity: .75 }));
            const px = x + 24 + (296 - x - 24) * pulse, py = y + (130 - y) * pulse;
            if (pulse < 1) svg.append(V.s('circle', { cx: px, cy: py, r: 5, fill: V.C.amber }));
            V.rrect(svg, x - 24, y - 18, 48, 36, V.C.slate, '#fff', rr);
            V.text(svg, x, y - 2, lab, { size: 15, weight: 700 }); V.text(svg, x, y + 12, lab === '1' ? 'bias' : V.fmt(v, 1), { size: 11, color: '#64748b' });
            V.text(svg, (x + 24 + 296) / 2 - 10, (y + 130) / 2 - 8, (lab === '1' ? 'b = ' : 'w = ') + V.fmt(w, 1), { size: 12, color: col, weight: 700 });
        });
        svg.append(V.s('circle', { cx: 320, cy: 130, r: 26, fill: V.C.violetS, stroke: V.C.violet, 'stroke-width': 2.5 }));
        V.text(svg, 320, 124, 'Σ', { size: 20, weight: 700, color: V.C.violet }); V.text(svg, 320, 144, 'z = ' + V.fmt(z, 1), { size: 11 });
        V.arrow(svg, 348, 130, 392, 130, V.C.ink, 2, rr);
        V.rrect(svg, 396, 70, 120, 120, V.C.slate, '#fff', rr);
        const gx = v => 404 + (v + 6) / 12 * 104, gy = v => 178 - (act === 'relu' ? v / 6 : act === 'tanh' ? (v + 1) / 2 : v) * 96;
        let d = ''; for (let i = 0; i <= 60; i++) { const zz = -6 + i / 5; d += (i ? 'L' : 'M') + gx(zz) + ' ' + gy(Math.min(6, f[act](zz))); }
        svg.append(V.s('path', { d, fill: 'none', stroke: V.C.violet, 'stroke-width': 2.2 }));
        const zc = Math.max(-6, Math.min(6, z));
        svg.append(V.s('circle', { cx: gx(zc), cy: gy(Math.min(6, f[act](zc))), r: 5, fill: V.C.amber, stroke: '#fff' }));
        V.text(svg, 456, 62, 'a = f(z)', { size: 13, weight: 700 });
        V.arrow(svg, 518, 130, 552, 130, V.C.ink, 2, rr);
        V.text(svg, 575, 124, 'a', { size: 15, weight: 700 }); V.text(svg, 575, 142, V.fmt(a, 3), { size: 13, color: V.C.violet, weight: 700 });
        read.innerHTML = `z = w₁x₁ + w₂x₂ + b = (${w1})(${x1}) + (${w2})(${x2}) + (${b}) = <b>${V.fmt(z, 2)}</b>; ${act}(z) = <b>${V.fmt(a, 3)}</b>. ` +
            (act === 'step' ? 'A step neuron is the original perceptron: it outputs 1 or 0, which gives no gradient to learn from.' : act === 'relu' ? 'ReLU passes positive z unchanged and turns every negative z into 0.' : act === 'tanh' ? 'tanh squashes z into (-1, 1) and is zero-centred.' : 'Sigmoid squashes z into (0, 1); with the defaults this is the lecture\'s example: z = 3, σ(3) ≈ 0.953.') +
            ' Thicker lines are larger |w|; blue weights push z up, red weights push it down.';
    }
    draw(); fire();
};

// XOR forward pass with the lecture's weights (slides 105-108)
ML_VIS.l7_xor = function (root) {
    const Wt = { a1: -4.8, b1: 5.1, c1: -2.6, a2: 4.6, b2: -5.2, c2: -3.2, o1: 5.9, o2: 5.2, co: -2.7 };
    const sig = z => 1 / (1 + Math.exp(-z));
    let inp = [0, 1], step = 0;
    const net = V.svg(380, 260), space = V.svg(220, 260), host = V.h('div');
    root.append(V.seg([['00', 'x = (0, 0)'], ['01', 'x = (0, 1)'], ['10', 'x = (1, 0)'], ['11', 'x = (1, 1)']], '01', v => { inp = [Number(v[0]), Number(v[1])]; st.go(st.index); }),
        V.h('div', { class: 'vis-split' }, net, space), host);
    const calc = () => {
        const [x1, x2] = inp, z1 = Wt.a1 * x1 + Wt.b1 * x2 + Wt.c1, z2 = Wt.a2 * x1 + Wt.b2 * x2 + Wt.c2, h1 = sig(z1), h2 = sig(z2);
        const zo = Wt.o1 * h1 + Wt.o2 * h2 + Wt.co, y = sig(zo);
        return { x1, x2, z1, z2, h1, h2, zo, y };
    };
    function drawNet(k) {
        V.clear(net); const rr = V.rng(9), v = calc();
        const N = { x1: [50, 70], x2: [50, 190], h1: [190, 70], h2: [190, 190], y: [320, 130] };
        const edges = [['x1', 'h1', Wt.a1, 1], ['x2', 'h1', Wt.b1, 1], ['x1', 'h2', Wt.a2, 2], ['x2', 'h2', Wt.b2, 2], ['h1', 'y', Wt.o1, 3], ['h2', 'y', Wt.o2, 3]];
        edges.forEach(([a, b, w, s]) => {
            const on = k === s || (k === 4 && s === 3) || k >= 5, A = N[a], B = N[b];
            net.append(V.s('line', { x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: w >= 0 ? V.C.sky : V.C.rose, 'stroke-width': on ? 3.2 : 1.4, opacity: on ? 1 : .35, class: on ? 'vis-flow' : '' }));
            V.text(net, A[0] + (B[0] - A[0]) * .38, A[1] + (B[1] - A[1]) * .38 - 8, String(w), { size: 11, color: w >= 0 ? V.C.sky : V.C.rose, weight: 700 });
        });
        const node = (key, label, val, hot) => {
            const [x, y] = N[key];
            net.append(V.s('circle', { cx: x, cy: y, r: 25, fill: hot ? V.C.amberS : '#fff', stroke: hot ? V.C.amber : V.C.slate, 'stroke-width': hot ? 3 : 1.8 }));
            V.text(net, x, y - 6, label, { size: 14, weight: 700 }); if (val !== null) V.text(net, x, y + 10, val, { size: 11, color: '#475569' });
        };
        node('x1', 'x₁', String(v.x1), k === 0); node('x2', 'x₂', String(v.x2), k === 0);
        node('h1', 'H₁', k >= 1 ? v.h1.toFixed(4) : null, k === 1); node('h2', 'H₂', k >= 2 ? v.h2.toFixed(5) : null, k === 2);
        node('y', 'Y', k >= 4 ? v.y.toFixed(4) : k === 3 ? 'z=' + v.zo.toFixed(2) : null, k >= 3);
        V.text(net, 190, 30, 'bias -2.6', { size: 11, color: '#64748b' }); V.text(net, 190, 232, 'bias -3.2', { size: 11, color: '#64748b' }); V.text(net, 320, 92, 'bias -2.7', { size: 11, color: '#64748b' });
    }
    const clip = 'xorclip' + Math.floor(Math.random() * 1e6);
    function drawSpace() {
        V.clear(space); const rr = V.rng(4), s = v => 30 + v * 160, t = v => 210 - v * 160;
        space.append(V.s('defs', {}, V.s('clipPath', { id: clip }, V.s('rect', { x: 8, y: 14, width: 210, height: 214 }))));
        V.rline(space, 20, 210, 210, 210, '#94a3b8', 1.2, rr); V.rline(space, 30, 220, 30, 20, '#94a3b8', 1.2, rr);
        V.text(space, 200, 226, 'x₁', { size: 12, color: '#64748b' }); V.text(space, 16, 28, 'x₂', { size: 12, color: '#64748b' });
        const line = (a, b, c, col) => { const p = []; [-0.2, 1.2].forEach(x => p.push([x, -(a * x + c) / b])); space.append(V.s('line', { x1: s(p[0][0]), y1: t(p[0][1]), x2: s(p[1][0]), y2: t(p[1][1]), stroke: col, 'stroke-width': 2, 'stroke-dasharray': '6 4', 'clip-path': 'url(#' + clip + ')' })); };
        line(Wt.a1, Wt.b1, Wt.c1, V.C.violet); line(Wt.a2, Wt.b2, Wt.c2, V.C.green);
        [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([a, b]) => {
            const on = a === inp[0] && b === inp[1], xor = a ^ b;
            space.append(V.s('circle', { cx: s(a), cy: t(b), r: on ? 11 : 8, fill: xor ? V.C.amber : '#fff', stroke: V.C.ink, 'stroke-width': on ? 3 : 1.5 }));
        });
        V.text(space, 110, 246, 'H₁ line (violet), H₂ line (green)', { size: 11, color: '#64748b' });
    }
    const steps = [
        { title: 'Inputs', text: () => `x₁ = ${inp[0]}, x₂ = ${inp[1]}. XOR should output ${inp[0] ^ inp[1]}.` },
        { title: 'Hidden neuron H₁', text: () => { const v = calc(); return `net = (${inp[0]})(-4.8) + (${inp[1]})(5.1) + (-2.6) = <b>${v.z1.toFixed(1)}</b>; H₁ = σ(${v.z1.toFixed(1)}) = <b>${v.h1.toFixed(4)}</b>.`; } },
        { title: 'Hidden neuron H₂', text: () => { const v = calc(); return `net = (${inp[0]})(4.6) + (${inp[1]})(-5.2) + (-3.2) = <b>${v.z2.toFixed(1)}</b>; H₂ = σ(${v.z2.toFixed(1)}) = <b>${v.h2.toFixed(5)}</b>.`; } },
        { title: 'Output weighted sum', text: () => { const v = calc(); return `net_Y = ${v.h1.toFixed(4)}(5.9) + ${v.h2.toFixed(5)}(5.2) + (-2.7) = <b>${v.zo.toFixed(4)}</b>.`; } },
        { title: 'Output activation and class', text: () => { const v = calc(); return `Y = σ(${v.zo.toFixed(4)}) = <b>${v.y.toFixed(4)}</b> → class <b>${v.y >= 0.5 ? 1 : 0}</b> (threshold 0.5). Expected XOR(${inp[0]}, ${inp[1]}) = ${inp[0] ^ inp[1]}, so the network is right.`; } },
        { title: 'Why the hidden layer matters', text: () => 'Each hidden neuron draws one straight line in input space (right). H₁ fires only above the violet line, H₂ only below the green one, and the output fires when either does - two lines together isolate the opposite corners (0, 1) and (1, 0), which no single line can do.' },
    ];
    const st = V.stepper(host, steps.map((s, k) => ({ title: s.title, text: '', draw: () => { drawNet(k); drawSpace(); host.querySelector('.vis-readout').innerHTML = s.text(); } })), { ms: 2200 });
};

// Learning rate on a one-dimensional loss curve
ML_VIS.l7_lr = function (root) {
    const L = w => (w - 3) ** 2 + 1, dL = w => 2 * (w - 3);
    let eta = 0.1, path = [-2], timer = null;
    const W = 560, H = 300, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    const sx = w => 40 + (w + 4) / 14 * 500, sy = l => 280 - Math.min(l, 70) / 70 * 260;
    const sl = V.slider('learning rate η', 2, 110, 1, 10, v => { eta = v / 100; reset(); }, v => (v / 100).toFixed(2));
    const run = V.btn('Take 12 steps', () => {
        reset(); let k = 0;
        timer = setInterval(() => { const w = path[path.length - 1]; path.push(w - eta * dL(w)); draw(); if (++k >= 12 || Math.abs(path[path.length - 1]) > 1e4) { clearInterval(timer); timer = null; } }, 280);
    }, 'primary');
    root.append(V.h('div', { class: 'vis-row' }, sl, run, V.btn('Reset', reset)), svg, read);
    function reset() { if (timer) { clearInterval(timer); timer = null; } path = [-2]; draw(); }
    function draw() {
        V.clear(svg); const rr = V.rng(6);
        V.arrow(svg, 40, 280, 548, 280, '#94a3b8', 1.2, rr); V.rline(svg, 40, 280, 40, 14, '#94a3b8', 1.2, rr);
        V.text(svg, 520, 294, 'weight w →', { size: 12, color: '#64748b' }); V.text(svg, 46, 14, 'loss L(w)', { size: 12, color: '#64748b', anchor: 'start' });
        let d = ''; for (let i = 0; i <= 140; i++) { const w = -4 + i / 10; d += (i ? 'L' : 'M') + sx(w) + ' ' + sy(L(w)); }
        svg.append(V.s('path', { d, fill: 'none', stroke: V.C.violet, 'stroke-width': 3 }));
        svg.append(V.s('circle', { cx: sx(3), cy: sy(1), r: 5, fill: V.C.green })); V.text(svg, sx(3), sy(1) + 16, 'minimum', { size: 11, color: V.C.green });
        path.forEach((w, i) => {
            const cw = Math.max(-4, Math.min(10, w));
            if (i) { const p = Math.max(-4, Math.min(10, path[i - 1])); svg.append(V.s('line', { x1: sx(p), y1: sy(L(p)), x2: sx(cw), y2: sy(L(cw)), stroke: V.C.amber, 'stroke-width': 2 })); }
            svg.append(V.s('circle', { cx: sx(cw), cy: sy(L(cw)), r: i === path.length - 1 ? 7 : 4, fill: V.C.amber, stroke: '#fff' }));
        });
        const w = path[path.length - 1], kind = eta < 0.5 ? (eta < 0.06 ? 'too small: each step barely moves, so training is slow' : 'steps shrink smoothly towards the minimum')
            : eta < 1 ? 'each step overshoots to the other side, but the bounces shrink (oscillating convergence)' : eta === 1 ? 'every step jumps exactly across the valley and never settles' : 'too large: every overshoot is bigger than the last, so the loss explodes (divergence)';
        read.innerHTML = `Update: w ← w - η·dL/dw with L(w) = (w - 3)² + 1. Step ${path.length - 1}: w = ${V.fmt(w, 3)}, loss = ${V.fmt(L(w), 3)}. With η = ${eta.toFixed(2)}, ${kind}.`;
    }
    draw();
};

// Gradient descent on a 3D loss surface
ML_VIS.l7_loss3d = async function (root) {
    const A = 0.5, Bc = 2.5, L = (u, v) => A * u * u + Bc * v * v, start = [-2.6, 1.3];
    let eta = 0.15;
    const read = V.h('p', { class: 'vis-readout' });
    root.append(V.h('div', { class: 'vis-row' }, V.slider('learning rate η', 2, 42, 1, 15, v => { eta = v / 100; run(); }, v => (v / 100).toFixed(2))), read);
    const sc = await V.scene3d(root, { radius: 9.5, phi: 0.9, theta: 0.85, target: [0, 1.2, 0], label: 'Loss surface with a descent path' });
    if (!sc) return;
    const { THREE, scene } = sc, Hs = 0.22;
    const g = new THREE.PlaneGeometry(6, 4, 40, 28); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, L(p.getX(i), p.getZ(i)) * Hs);
    g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x7c3aed, transparent: true, opacity: .33, side: THREE.DoubleSide })),
        new THREE.LineSegments(new THREE.WireframeGeometry(g), new THREE.LineBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: .18 })));
    const s1 = V.label3d(THREE, 'w₁', '#475569', .3); s1.position.set(3.3, 0, 0); scene.add(s1);
    const s2 = V.label3d(THREE, 'w₂', '#475569', .3); s2.position.set(0, 0, 2.3); scene.add(s2);
    const min = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 10), new THREE.MeshLambertMaterial({ color: 0x059669 })); scene.add(min);
    let group = null, cancel = null;
    function run() {
        if (cancel) cancel();
        if (group) scene.remove(group);
        group = new THREE.Group(); scene.add(group);
        const path = [start.slice()];
        for (let k = 0; k < 25; k++) { const [u, v] = path[path.length - 1]; path.push([u - eta * 2 * A * u, v - eta * 2 * Bc * v]); }
        const P = path.map(([u, v]) => { const cu = Math.max(-3, Math.min(3, u)), cv = Math.max(-2, Math.min(2, v)); return [cu, L(cu, cv) * Hs + 0.04, cv]; });
        cancel = V.tween(2200, t => {
            while (group.children.length) group.remove(group.children[0]);
            const n = Math.max(1, Math.round(t * (P.length - 1)));
            group.add(V.line3d(THREE, P.slice(0, n + 1), 0xd97706));
            P.slice(0, n + 1).forEach(q => { const m = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), new THREE.MeshLambertMaterial({ color: 0xd97706 })); m.position.set(...q); group.add(m); });
            sc.dirty();
        });
        const end = path[path.length - 1], diverge = Math.abs(end[1]) > 2 || !Number.isFinite(end[1]);
        read.innerHTML = `L(w₁, w₂) = 0.5·w₁² + 2.5·w₂² is a valley that is steep across w₂ and shallow along w₁. With η = ${eta.toFixed(2)}: ` +
            (diverge ? '<b>diverges</b> - the steep direction overshoots more on every step.' : eta > 0.2 ? 'it <b>zig-zags</b> across the steep sides while creeping along the valley floor.' : eta < 0.06 ? 'it moves very <b>slowly</b>: 25 steps are not enough to reach the bottom.' : 'it descends steadily towards the green minimum.') +
            ` After 25 steps the loss is ${Number.isFinite(L(...end)) ? V.fmt(L(...end), 4) : '∞'}.`;
    }
    run();
};
// Lecture 8 - unsupervised learning widgets
const L8_COLORS = ['#059669', '#2563eb', '#e11d48', '#d97706', '#7c3aed', '#0891b2', '#475569', '#c026d3'];

// Shared toy data for the clustering widgets (coordinates 0..10)
function l8Data(kind, seed) {
    const r = V.rng(seed), pts = [];
    const blob = (cx, cy, s, n) => { for (let i = 0; i < n; i++) pts.push([cx + V.gauss(r) * s, cy + V.gauss(r) * s]); };
    if (kind === 'blobs') { blob(2.6, 2.8, 0.75, 22); blob(7.4, 3.2, 0.8, 22); blob(5, 7.6, 0.8, 22); }
    else if (kind === 'uneven') { blob(3.4, 5, 1.7, 46); blob(8.2, 7.8, 0.35, 10); blob(8.3, 2.2, 0.35, 10); }
    else {
        for (let i = 0; i < 34; i++) { const a = Math.PI * i / 33; pts.push([3.2 + 2.6 * Math.cos(a) + V.gauss(r) * .18, 4.2 + 2.6 * Math.sin(a) + V.gauss(r) * .18]); }
        for (let i = 0; i < 34; i++) { const a = Math.PI * i / 33; pts.push([5.8 - 2.6 * Math.cos(a) + V.gauss(r) * .18, 5.6 - 2.6 * Math.sin(a) + V.gauss(r) * .18]); }
    }
    return pts.map(([x, y]) => [Math.max(.2, Math.min(9.8, x)), Math.max(.2, Math.min(9.8, y))]);
}
function l8Kmeans(pts, cents, iters = 100) {
    let lab = [];
    for (let it = 0; it < iters; it++) {
        const nl = pts.map(p => { let b = 0, bd = Infinity; cents.forEach((c, j) => { const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2; if (d < bd) { bd = d; b = j; } }); return b; });
        const same = nl.every((v, i) => v === lab[i]); lab = nl;
        cents = cents.map((c, j) => { const m = pts.filter((_, i) => lab[i] === j); return m.length ? [V.mean(m.map(p => p[0])), V.mean(m.map(p => p[1]))] : c; });
        if (same) break;
    }
    const inertia = pts.reduce((s, p, i) => s + (p[0] - cents[lab[i]][0]) ** 2 + (p[1] - cents[lab[i]][1]) ** 2, 0);
    return { lab, cents, inertia };
}

// K-means step by step, with an elbow chart
ML_VIS.l8_kmeans = function (root) {
    let kind = 'blobs', K = 3, seed = 3, pts = l8Data(kind, 11), cents, lab, phase, iter, trail, timer = null, elbow = null;
    const W = 760, H = 360, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    const sx = x => 30 + x / 10 * 330, sy = y => 340 - y / 10 * 320;
    let esvg = null;
    const stop = () => { if (timer) { clearInterval(timer); timer = null; runB.textContent = 'Run to convergence'; } };
    const init = () => {
        stop(); const r = V.rng(seed * 97 + K), idx = [];
        while (idx.length < K) { const i = Math.floor(r() * pts.length); if (!idx.includes(i)) idx.push(i); }
        cents = idx.map(i => pts[i].slice()); lab = pts.map(() => -1); phase = 'assign'; iter = 0; trail = cents.map(c => [c.slice()]); draw('Random start: K points picked as initial centroids. Press Step.');
    };
    const inertia = () => lab[0] < 0 ? NaN : pts.reduce((s, p, i) => s + (p[0] - cents[lab[i]][0]) ** 2 + (p[1] - cents[lab[i]][1]) ** 2, 0);
    function step() {
        if (phase === 'assign') {
            const nl = pts.map(p => { let b = 0, bd = Infinity; cents.forEach((c, j) => { const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2; if (d < bd) { bd = d; b = j; } }); return b; });
            const changed = nl.filter((v, i) => v !== lab[i]).length; lab = nl; phase = 'update'; iter++;
            if (!changed && iter > 1) { phase = 'done'; stop(); draw(`Converged after ${iter - 1} update rounds: no point changed cluster. Inertia = ${V.fmt(inertia(), 2)}.`); return; }
            draw(`Assignment step ${iter}: every point joins its nearest centroid (${changed} point${changed === 1 ? '' : 's'} changed). Inertia = ${V.fmt(inertia(), 2)}.`);
        } else if (phase === 'update') {
            let moved = 0;
            cents = cents.map((c, j) => { const m = pts.filter((_, i) => lab[i] === j); if (!m.length) return c; const n = [V.mean(m.map(p => p[0])), V.mean(m.map(p => p[1]))]; moved = Math.max(moved, Math.hypot(n[0] - c[0], n[1] - c[1])); return n; });
            cents.forEach((c, j) => trail[j].push(c.slice())); phase = 'assign';
            draw(`Update step ${iter}: each centroid moves to the mean of its points (largest move ${V.fmt(moved, 2)}). Inertia = ${V.fmt(inertia(), 2)}.`);
        }
    }
    const runB = V.btn('Run to convergence', () => { if (timer) { stop(); return; } if (phase === 'done') init(); runB.textContent = 'Pause'; timer = setInterval(() => { if (phase === 'done') stop(); else step(); }, 650); }, 'primary');
    const kSl = V.slider('K', 1, 6, 1, K, v => { K = v; init(); });
    root.append(
        V.h('div', { class: 'vis-row' }, V.seg([['blobs', 'Three blobs'], ['uneven', 'Uneven sizes'], ['moons', 'Curved shapes']], kind, v => { kind = v; pts = l8Data(kind, 11); elbow = null; init(); })),
        V.h('div', { class: 'vis-row' }, kSl, V.btn('Step', () => { stop(); if (phase === 'done') return; step(); }), runB, V.btn('New random start', () => { seed++; init(); }), V.btn('Elbow chart', showElbow)),
        svg, read);
    function showElbow() {
        elbow = [];
        for (let k = 1; k <= 8; k++) {
            let best = Infinity;
            for (let s = 0; s < 10; s++) { const r = V.rng(s * 31 + k), idx = []; while (idx.length < k) { const i = Math.floor(r() * pts.length); if (!idx.includes(i)) idx.push(i); } best = Math.min(best, l8Kmeans(pts, idx.map(i => pts[i].slice())).inertia); }
            elbow.push(best);
        }
        drawElbow();
    }
    function drawElbow() {
        if (esvg) esvg.remove(); esvg = V.s('g', { transform: 'translate(555 0)' }); svg.append(esvg); const rr = V.rng(2);
        V.text(esvg, 100, 16, 'Best inertia, 10 starts', { size: 12, color: '#64748b' });
        if (!elbow) { V.text(esvg, 100, 180, 'Press "Elbow chart"', { size: 13, color: '#94a3b8' }); return; }
        const mx = elbow[0], ex = k => 30 + (k - 1) / 7 * 155, ey = v => 320 - v / mx * 270;
        V.rline(esvg, 30, 320, 190, 320, '#94a3b8', 1.2, rr); V.rline(esvg, 30, 320, 30, 40, '#94a3b8', 1.2, rr);
        let d = ''; elbow.forEach((v, i) => { d += (i ? 'L' : 'M') + ex(i + 1) + ' ' + ey(v); });
        esvg.append(V.s('path', { d, fill: 'none', stroke: V.C.green, 'stroke-width': 2.5 }));
        elbow.forEach((v, i) => { esvg.append(V.s('circle', { cx: ex(i + 1), cy: ey(v), r: i + 1 === K ? 6 : 3.5, fill: i + 1 === K ? V.C.amber : V.C.green })); V.text(esvg, ex(i + 1), 336, String(i + 1), { size: 11, color: '#64748b' }); });
        V.text(esvg, 110, 352, 'K', { size: 12, color: '#64748b' });
    }
    function draw(msg) {
        V.clear(svg); const rr = V.rng(5);
        V.rline(svg, 30, 340, 365, 340, '#94a3b8', 1.2, rr); V.rline(svg, 30, 340, 30, 15, '#94a3b8', 1.2, rr);
        V.text(svg, 360, 354, 'feature 1 (scaled)', { size: 11, color: '#64748b', anchor: 'end' });
        V.text(svg, 36, 12, 'feature 2 (scaled)', { size: 11, color: '#64748b', anchor: 'start' });
        pts.forEach((p, i) => {
            if (lab[i] >= 0 && phase !== 'assign') svg.append(V.s('line', { x1: sx(p[0]), y1: sy(p[1]), x2: sx(cents[lab[i]][0]), y2: sy(cents[lab[i]][1]), stroke: L8_COLORS[lab[i]], 'stroke-width': .6, opacity: .35 }));
            svg.append(V.s('circle', { cx: sx(p[0]), cy: sy(p[1]), r: 4.5, fill: lab[i] >= 0 ? L8_COLORS[lab[i]] : '#cbd5e1', stroke: '#fff', 'stroke-width': 1 }));
        });
        trail.forEach((tr, j) => { if (tr.length > 1) svg.append(V.s('polyline', { points: tr.map(c => sx(c[0]) + ',' + sy(c[1])).join(' '), fill: 'none', stroke: L8_COLORS[j], 'stroke-width': 1.5, 'stroke-dasharray': '4 3' })); });
        cents.forEach((c, j) => {
            const x = sx(c[0]), y = sy(c[1]);
            svg.append(V.s('path', { d: `M${x - 9} ${y - 9}L${x + 9} ${y + 9}M${x + 9} ${y - 9}L${x - 9} ${y + 9}`, stroke: '#0f172a', 'stroke-width': 6, 'stroke-linecap': 'round' }));
            svg.append(V.s('path', { d: `M${x - 9} ${y - 9}L${x + 9} ${y + 9}M${x + 9} ${y - 9}L${x - 9} ${y + 9}`, stroke: L8_COLORS[j], 'stroke-width': 3.5, 'stroke-linecap': 'round' }));
        });
        V.text(svg, 465, 40, 'X = centroid', { size: 13, color: '#334155' });
        V.text(svg, 465, 62, 'dashed = its path', { size: 13, color: '#334155' });
        V.text(svg, 465, 110, 'Inertia', { size: 13, color: '#64748b' });
        V.text(svg, 465, 136, Number.isFinite(inertia()) ? V.fmt(inertia(), 1) : '-', { size: 22, color: V.C.green, weight: 700 });
        V.text(svg, 465, 160, 'sum of squared distances', { size: 11, color: '#64748b' });
        V.text(svg, 465, 176, 'to own centroid', { size: 11, color: '#64748b' });
        const note = kind === 'moons' ? ['K-means cuts curved shapes', 'with straight boundaries.'] : kind === 'uneven' ? ['A wide cluster steals points;', 'means sit between groups.'] : ['Compact, similar-sized', 'groups suit K-means.'];
        V.text(svg, 465, 230, note[0], { size: 12, color: V.C.rose }); V.text(svg, 465, 248, note[1], { size: 12, color: V.C.rose });
        read.innerHTML = msg;
        drawElbow();
    }
    init();
};

// Hierarchical clustering: build a dendrogram and cut it
ML_VIS.l8_dendro = function (root) {
    const P = [[1.2, 1.5], [1.8, 1.1], [2.0, 2.2], [6.2, 1.6], [7.0, 1.2], [6.6, 2.4], [4.2, 6.6], [5.0, 7.4]];
    const names = 'ABCDEFGH'.split('');
    const GREY = '#94a3b8', NEW = V.C.amber;
    let link = 'single', merges, cut, maxH, shown = null;
    const W = 640, H = 340, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const centre = M => [V.mean(M.map(i => P[i][0])), V.mean(M.map(i => P[i][1]))];
    const setName = M => '{' + M.map(i => names[i]).sort().join(', ') + '}';
    // distance between two clusters under the chosen linkage, plus the points that explain it
    function dist(A, B) {
        if (link === 'single' || link === 'complete') {
            let best = null;
            A.forEach(a => B.forEach(b => { const v = d(P[a], P[b]); if (!best || (link === 'single' ? v < best.v : v > best.v)) best = { v, pair: [a, b] }; }));
            return best;
        }
        if (link === 'average') return { v: V.mean(A.flatMap(a => B.map(b => d(P[a], P[b])))) };
        return { v: Math.sqrt(2 * A.length * B.length / (A.length + B.length)) * d(centre(A), centre(B)) };
    }
    function build() {
        let cl = P.map((p, i) => ({ id: i, members: [i], h: 0 }));
        merges = []; let next = P.length;
        while (cl.length > 1) {
            let best = null;
            for (let i = 0; i < cl.length; i++) for (let j = i + 1; j < cl.length; j++) {
                const r = dist(cl[i].members, cl[j].members);
                if (!best || r.v < best.v - 1e-9) best = Object.assign({ i, j }, r);
            }
            const a = cl[best.i], b = cl[best.j];
            const n = { id: next++, idx: merges.length, members: a.members.concat(b.members), h: best.v, pair: best.pair, kids: [a, b] };
            merges.push(n); cl = cl.filter((_, k) => k !== best.i && k !== best.j).concat([n]);
        }
        maxH = merges[merges.length - 1].h;
        cut = maxH * 0.55; cutSl.input.max = (maxH * 1.08).toFixed(2); cutSl.input.value = cut.toFixed(2);
        cutSl.querySelector('output').textContent = cut.toFixed(2);
        draw();
    }
    const stepping = () => shown !== null;
    const go = k => { shown = Math.max(0, Math.min(merges.length, k)); draw(); };
    const cutSl = V.slider('cut height', 0, 10, 0.01, 3, v => { cut = v; shown = null; draw(); }, v => Number(v).toFixed(2));
    const counter = V.h('span', { class: 'vis-step-count' });
    const backB = V.btn('← Back', () => go((stepping() ? shown : merges.length) - 1));
    const stepB = V.btn('Step →', () => go(stepping() ? shown + 1 : 0), 'primary');
    const allB = V.btn('Show full tree', () => { shown = null; draw(); });
    root.append(
        V.h('div', { class: 'vis-row' }, V.seg([['single', 'Single'], ['complete', 'Complete'], ['average', 'Average'], ['ward', 'Ward']], link, v => { link = v; build(); }), cutSl),
        V.h('div', { class: 'vis-row' }, stepB, backB, allB, counter),
        svg, read);
    function draw() {
        V.clear(svg); const rr = V.rng(8);
        const step = stepping(), latest = step && shown > 0 ? merges[shown - 1] : null;
        const kept = n => step ? n.idx < shown : n.h <= cut;
        // the clusters that exist at this moment
        const root_ = merges[merges.length - 1], groups = [];
        const walk = n => { if (!n.kids || kept(n)) groups.push(n.members); else n.kids.forEach(walk); };
        walk(root_);
        const gOf = i => groups.findIndex(g => g.includes(i));
        const colOf = i => step && groups[gOf(i)].length === 1 ? GREY : L8_COLORS[gOf(i) % 8];
        // scatter (left)
        const sx = x => 20 + x / 8 * 240, sy = y => 300 - y / 8 * 270;
        V.rrect(svg, 10, 20, 260, 300, '#cbd5e1', null, rr, 1);
        groups.forEach((g, k) => {
            if (g.length < 2) return;
            const xs = g.map(i => sx(P[i][0])), ys = g.map(i => sy(P[i][1])), cx = V.mean(xs), cy = V.mean(ys);
            const rx = Math.max(...xs.map(x => Math.abs(x - cx))) + 18, ry = Math.max(...ys.map(y => Math.abs(y - cy))) + 18;
            const isNew = latest && g.length === latest.members.length && g.every(i => latest.members.includes(i));
            svg.append(V.s('ellipse', { cx, cy, rx, ry, fill: L8_COLORS[k % 8], 'fill-opacity': .12, stroke: isNew ? NEW : L8_COLORS[k % 8], 'stroke-width': isNew ? 3 : 1, 'stroke-dasharray': isNew ? 'none' : '4 3' }));
        });
        if (latest) {
            // show what the linkage measured for the newest merge
            const [a, b] = latest.kids;
            const [p, q] = latest.pair ? latest.pair.map(i => P[i]) : [centre(a.members), centre(b.members)];
            svg.append(V.s('line', { x1: sx(p[0]), y1: sy(p[1]), x2: sx(q[0]), y2: sy(q[1]), stroke: NEW, 'stroke-width': 2.4, 'stroke-dasharray': '5 4' }));
            if (!latest.pair) [p, q].forEach(c => svg.append(V.s('path', { d: `M${sx(c[0]) - 5} ${sy(c[1]) - 5}l10 10m0 -10l-10 10`, stroke: NEW, 'stroke-width': 2.4 })));
            // label sits just above the new cluster so it never hides a point
            const xs = latest.members.map(i => sx(P[i][0])), ys = latest.members.map(i => sy(P[i][1]));
            const mx = Math.max(40, Math.min(240, V.mean(xs))), my = Math.max(34, Math.min(...ys) - 36);
            svg.append(V.s('rect', { x: mx - 19, y: my - 10, width: 38, height: 20, rx: 5, fill: '#fff', stroke: NEW }));
            V.text(svg, mx, my + 1, V.fmt(latest.h, 2), { size: 12, weight: 700, color: NEW });
        }
        P.forEach((p, i) => { svg.append(V.s('circle', { cx: sx(p[0]), cy: sy(p[1]), r: 7, fill: colOf(i) })); V.text(svg, sx(p[0]) + 13, sy(p[1]) - 9, names[i], { size: 13, weight: 700 }); });
        // dendrogram (right) with a numbered height axis
        const order = []; const leafs = n => { if (!n.kids) order.push(n.id); else n.kids.forEach(leafs); }; leafs(root_);
        const top = maxH * 1.08, lx = id => 330 + order.indexOf(id) * 40, hy = h => 300 - h / top * 270;
        const tick = [0.25, 0.5, 1, 2, 5, 10, 20].find(t => top / t <= 6);
        for (let t = 0; t <= top + 1e-9; t += tick) {
            svg.append(V.s('line', { x1: 306, y1: hy(t), x2: 630, y2: hy(t), stroke: '#e2e8f0', 'stroke-width': 1 }));
            svg.append(V.s('line', { x1: 300, y1: hy(t), x2: 306, y2: hy(t), stroke: '#94a3b8', 'stroke-width': 1.2 }));
            V.text(svg, 296, hy(t), V.fmt(t, 2), { size: 11, color: '#64748b', anchor: 'end' });
        }
        V.rline(svg, 306, 300, 306, 22, '#94a3b8', 1.2, rr); V.text(svg, 300, 12, 'merge height (cluster distance)', { size: 11, color: '#64748b', anchor: 'start' });
        const pos = {}; P.forEach((_, i) => { pos[i] = [lx(i), hy(0)]; });
        merges.forEach(n => {
            const [a, b] = n.kids, pa = pos[a.id], pb = pos[b.id], y = hy(n.h);
            pos[n.id] = [(pa[0] + pb[0]) / 2, y];
            if (step && n.idx >= shown) return;
            const isNew = n === latest;
            const col = isNew ? NEW : step ? L8_COLORS[gOf(n.members[0]) % 8] : n.h <= cut ? L8_COLORS[gOf(n.members[0]) % 8] : '#475569';
            svg.append(V.s('path', { d: `M${pa[0]} ${pa[1]}V${y}H${pb[0]}V${pb[1]}`, fill: 'none', stroke: col, 'stroke-width': isNew ? 3.6 : 2.4 }));
            if (step) V.text(svg, pos[n.id][0], y - 9, String(n.idx + 1), { size: 11, weight: 700, color: col });
        });
        order.forEach(id => V.text(svg, lx(id), 316, names[id], { size: 13, weight: 700, color: colOf(id) }));
        if (latest) {
            const y = hy(latest.h);
            svg.append(V.s('line', { x1: 306, y1: y, x2: Math.min(pos[latest.kids[0].id][0], pos[latest.kids[1].id][0]), y2: y, stroke: NEW, 'stroke-width': 1.6, 'stroke-dasharray': '3 3' }));
        }
        if (!step) {
            const cy = hy(cut);
            svg.append(V.s('line', { x1: 306, y1: cy, x2: 630, y2: cy, stroke: V.C.rose, 'stroke-width': 2, 'stroke-dasharray': '6 4' }));
            V.text(svg, 628, cy - 9, 'cut', { size: 12, color: V.C.rose, anchor: 'end' });
        }
        // controls and explanation
        const total = merges.length;
        counter.textContent = step ? `Merge ${shown} of ${total}` : `Full tree · ${total} merges`;
        backB.disabled = step && shown === 0;
        stepB.disabled = step && shown === total;
        const L = link[0].toUpperCase() + link.slice(1), list = groups.map(setName).join(' ');
        if (step && shown === 0) {
            read.innerHTML = `<b>Start:</b> all ${P.length} points are separate clusters (grey), so nothing is drawn in the tree yet. Each press of <b>Step</b> finds the two closest clusters under <b>${L}</b> linkage and merges them.`;
        } else if (step) {
            const [a, b] = latest.kids, A = setName(a.members), B = setName(b.members);
            const how = link === 'single' ? `the <b>closest</b> pair of points between them, ${names[latest.pair[0]]}-${names[latest.pair[1]]}`
                : link === 'complete' ? `the <b>farthest</b> pair of points between them, ${names[latest.pair[0]]}-${names[latest.pair[1]]}`
                : link === 'average' ? `the <b>mean</b> of all ${a.members.length} x ${b.members.length} point-to-point distances`
                : `Ward's cost of joining them: how much the within-cluster spread would grow, which depends on the distance between their centres (marked x) and on their sizes`;
            read.innerHTML = `<b>Merge ${shown}:</b> ${A} + ${B} at height <b>${V.fmt(latest.h, 2)}</b>. ${L} linkage measures ${how}, and no other pair of clusters is closer. In the tree this merge is the <b style="color:${NEW}">amber bar</b>, drawn at that height. ${groups.length} cluster${groups.length === 1 ? '' : 's'} now: ${list}.`
                + (shown === total ? ' Everything is merged. Press <b>Show full tree</b> to get the cut line back.' : '');
        } else {
            const n = groups.length;
            read.innerHTML = `${L} linkage. Merge heights: ${merges.map(m => V.fmt(m.h, 2)).join(', ')}. The cut at ${cut.toFixed(2)} undoes every merge above it and crosses <b>${n}</b> vertical branch${n === 1 ? '' : 'es'}, giving ${n} cluster${n === 1 ? '' : 's'}: ${list}. Press <b>Step</b> to rebuild the tree one merge at a time. Leaf order can change without changing the merges.`;
        }
    }
    build();
};

// Association rules: count baskets, then support, confidence and lift; Apriori levels
ML_VIS.l8_rules = function (root) {
    const DATA = {
        five: [['milk', 'bread'], ['butter'], ['beer', 'diaper'], ['milk', 'bread', 'butter'], ['bread']],
        eight: [['apple', 'beer', 'rice', 'meat'], ['apple', 'beer', 'rice'], ['apple', 'beer'], ['apple', 'pear'], ['milk', 'beer', 'rice', 'meat'], ['milk', 'beer', 'rice'], ['milk', 'beer'], ['milk', 'pear']]
    };
    let ds = 'five', X = ['milk'], Y = 'bread', minSup = 0.4;
    const box = V.h('div'), read = V.h('p', { class: 'vis-readout' }), apr = V.h('div'), aread = V.h('p', { class: 'vis-readout' });
    const supSl = V.slider('minimum support', 0.1, 0.8, 0.05, minSup, v => { minSup = v; drawApriori(); }, v => Number(v).toFixed(2));
    root.append(V.h('div', { class: 'vis-row' }, V.seg([['five', 'Five baskets (slides 41-45)'], ['eight', 'Eight baskets (slide 46)']], ds, v => { ds = v; X = ds === 'five' ? ['milk'] : ['apple']; Y = ds === 'five' ? 'bread' : 'beer'; draw(); drawApriori(); })),
        box, read, V.h('h4', { class: 'vis-step-title' }, 'Apriori: grow only from frequent itemsets'), V.h('div', { class: 'vis-row' }, supSl), apr, aread);
    const items = () => [...new Set(DATA[ds].flat())].sort();
    const count = set => DATA[ds].filter(b => set.every(i => b.includes(i))).length;
    function draw() {
        V.clear(box);
        const T = DATA[ds], N = T.length;
        const xrow = V.h('div', { class: 'vis-row' }, V.h('b', {}, 'IF basket has'),
            ...items().map(it => { const on = X.includes(it); return V.h('button', { type: 'button', class: 'vis-chip' + (on ? ' on' : ''), onclick: () => { if (it === Y) return; X = on ? X.filter(x => x !== it) : X.concat([it]); if (!X.length) X = [it]; draw(); } }, it); }));
        const ysel = V.h('select', { class: 'vis-input', onchange: e => { Y = e.target.value; X = X.filter(x => x !== Y); if (!X.length) X = [items().find(i => i !== Y)]; draw(); } }, ...items().map(it => V.h('option', Object.assign({ value: it }, it === Y ? { selected: 'selected' } : {}), it)));
        const yrow = V.h('div', { class: 'vis-row' }, V.h('b', {}, 'THEN it also has'), ysel, V.btn('Reverse the rule', () => { if (X.length !== 1) return; const t = X[0]; X = [Y]; Y = t; draw(); }));
        const tb = V.h('tbody');
        T.forEach((b, i) => {
            const hasX = X.every(x => b.includes(x)), hasXY = hasX && b.includes(Y);
            tb.append(V.h('tr', { class: hasXY ? 'vis-hl' : hasX ? 'vis-hl-soft' : '' }, V.h('td', {}, 'T' + (i + 1)), V.h('td', {}, '{' + b.join(', ') + '}'), V.h('td', {}, hasX ? 'yes' : ''), V.h('td', {}, hasXY ? 'yes' : '')));
        });
        box.append(xrow, yrow, V.h('div', { class: 'vis-table-wrap' }, V.h('table', { class: 'vis-table' }, V.h('thead', {}, V.h('tr', {}, V.h('th', {}, 'ID'), V.h('th', {}, 'Items'), V.h('th', {}, 'has X'), V.h('th', {}, 'has X and Y'))), tb)));
        const nX = count(X), nY = count([Y]), nXY = count(X.concat([Y]));
        const sXY = nXY / N, sX = nX / N, sY = nY / N, conf = nX ? nXY / nX : NaN, lift = nX && nY ? conf / sY : NaN;
        const lhs = '{' + X.join(', ') + '}';
        const verdict = !Number.isFinite(lift) ? 'undefined (the antecedent never occurs)' : lift > 1.0001 ? 'above 1: Y is more common in X baskets than overall' : lift < 0.9999 ? 'below 1: Y is less common in X baskets than overall' : 'exactly 1: X baskets contain Y at the base rate - no association';
        read.innerHTML = `${lhs} → {${Y}}: N = ${N}, n(X) = ${nX}, n(Y) = ${nY}, n(X ∪ Y) = ${nXY}.<br>` +
            `Support = ${nXY}/${N} = <b>${V.fmt(sXY, 3)}</b> · Confidence = ${nXY}/${nX} = <b>${V.fmt(conf, 3)}</b> · Lift = ${V.fmt(conf, 3)} / ${V.fmt(sY, 3)} = <b>${V.fmt(lift, 3)}</b> - ${verdict}.` +
            (nXY === 1 ? ' <b>Only one joint basket</b> supports this rule, so treat any large lift as fragile.' : '');
    }
    function drawApriori() {
        V.clear(apr);
        const N = DATA[ds].length, its = items(), levels = [];
        let frequent = its.map(i => [i]).filter(s => count(s) / N >= minSup - 1e-9);
        const L1 = its.map(i => [i]); levels.push({ cand: L1, freq: frequent, pruned: 0 });
        let k = 2;
        while (frequent.length && k <= 4) {
            const cands = [], keys = new Set();
            let pruned = 0;
            for (let a = 0; a < frequent.length; a++) for (let b = a + 1; b < frequent.length; b++) {
                const u = [...new Set(frequent[a].concat(frequent[b]))].sort();
                if (u.length !== k || keys.has(u.join())) continue;
                keys.add(u.join());
                const subsOk = u.every((_, i) => frequent.some(f => f.join() === u.filter((__, j) => j !== i).join()));
                if (subsOk) cands.push(u); else pruned++;
            }
            const fk = cands.filter(s => count(s) / N >= minSup - 1e-9);
            levels.push({ cand: cands, freq: fk, pruned });
            frequent = fk; k++;
        }
        levels.forEach((lv, i) => {
            if (!lv.cand.length && !lv.pruned) return;
            apr.append(V.h('div', { class: 'vis-row' }, V.h('b', {}, `${i + 1}-itemsets`),
                ...lv.cand.map(s => { const f = lv.freq.some(x => x.join() === s.join()); return V.h('span', { class: 'vis-chip ' + (f ? 'both' : 'off'), title: `support ${count(s)}/${N}` }, `{${s.join(', ')}} ${count(s)}/${N}`); }),
                lv.pruned ? V.h('span', { class: 'vis-note' }, `${lv.pruned} candidate${lv.pruned === 1 ? '' : 's'} pruned without counting (an infrequent subset)`) : null));
        });
        aread.innerHTML = `Green = frequent (support ≥ ${minSup.toFixed(2)}), grey = counted but infrequent. Apriori builds k-itemsets only from frequent (k-1)-itemsets, because a superset can never be more frequent than any of its subsets. FP-Growth reaches the same frequent itemsets from a compressed tree, without generating candidates.`;
    }
    draw(); drawApriori();
};

// PCA in 2D: rotate a candidate axis and watch the captured variance
ML_VIS.l8_pca = function (root) {
    let mode = 'scaled', theta = 0, cancel = null;
    const r = V.rng(21), base = [];
    for (let i = 0; i < 60; i++) { const a = V.gauss(r) * 1.9, b = V.gauss(r) * 0.6; base.push([a * Math.cos(0.6) - b * Math.sin(0.6), a * Math.sin(0.6) + b * Math.cos(0.6)]); }
    const W = 560, H = 360, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    const thSl = V.slider('candidate axis angle', 0, 179, 1, 0, v => { theta = v * Math.PI / 180; draw(); }, v => v + '°');
    const data = () => { const d = base.map(p => mode === 'scaled' ? p : [p[0] * 3.2, p[1] * 0.6]); const mx = V.mean(d.map(p => p[0])), my = V.mean(d.map(p => p[1])); return d.map(p => [p[0] - mx, p[1] - my]); };
    function pc1(d) { const sxx = V.mean(d.map(p => p[0] * p[0])), syy = V.mean(d.map(p => p[1] * p[1])), sxy = V.mean(d.map(p => p[0] * p[1])); return 0.5 * Math.atan2(2 * sxy, sxx - syy); }
    const snap = V.btn('Snap to PC1', () => {
        const target = ((pc1(data()) % Math.PI) + Math.PI) % Math.PI, start = theta;
        if (cancel) cancel();
        cancel = V.tween(900, k => { theta = start + (target - start) * k; thSl.input.value = Math.round(theta * 180 / Math.PI); thSl.querySelector('output').textContent = Math.round(theta * 180 / Math.PI) + '°'; draw(); });
    }, 'primary');
    root.append(V.h('div', { class: 'vis-row' }, V.seg([['scaled', 'Comparable units'], ['raw', 'x in large units']], mode, v => { mode = v; draw(); }), thSl, snap), svg, read);
    function draw() {
        V.clear(svg); const rr = V.rng(4), d = data();
        const S = mode === 'scaled' ? 48 : 30, cx = 210, cy = 180, X = x => cx + x * S, Y = y => cy - y * S;
        V.rline(svg, 20, cy, 400, cy, '#cbd5e1', 1, rr); V.rline(svg, cx, 20, cx, 340, '#cbd5e1', 1, rr);
        const u = [Math.cos(theta), Math.sin(theta)];
        const proj = d.map(p => p[0] * u[0] + p[1] * u[1]);
        d.forEach((p, i) => { const q = [proj[i] * u[0], proj[i] * u[1]]; svg.append(V.s('line', { x1: X(p[0]), y1: Y(p[1]), x2: X(q[0]), y2: Y(q[1]), stroke: V.C.amber, 'stroke-width': .8, opacity: .55 })); });
        svg.append(V.s('line', { x1: X(-u[0] * 9), y1: Y(-u[1] * 9), x2: X(u[0] * 9), y2: Y(u[1] * 9), stroke: V.C.green, 'stroke-width': 3 }));
        d.forEach(p => svg.append(V.s('circle', { cx: X(p[0]), cy: Y(p[1]), r: 4, fill: V.C.blue, opacity: .8 })));
        proj.forEach(t => svg.append(V.s('circle', { cx: X(t * u[0]), cy: Y(t * u[1]), r: 2.6, fill: V.C.green })));
        const tot = V.mean(d.map(p => p[0] * p[0] + p[1] * p[1])), va = V.mean(proj.map(t => t * t)), share = va / tot;
        const ang = pc1(d), best = V.mean(d.map(p => (p[0] * Math.cos(ang) + p[1] * Math.sin(ang)) ** 2)) / tot;
        // bars
        const bx = 430; V.text(svg, 490, 30, 'variance along the axis', { size: 12, color: '#64748b' });
        svg.append(V.s('rect', { x: bx, y: 50, width: 40, height: 260, fill: '#f1f5f9', rx: 4 }));
        svg.append(V.s('rect', { x: bx, y: 310 - 260 * share, width: 40, height: 260 * share, fill: V.C.green, rx: 4 }));
        svg.append(V.s('rect', { x: bx + 60, y: 50, width: 40, height: 260, fill: '#f1f5f9', rx: 4 }));
        svg.append(V.s('rect', { x: bx + 60, y: 310 - 260 * best, width: 40, height: 260 * best, fill: '#94a3b8', rx: 4 }));
        V.text(svg, bx + 20, 326, 'your axis', { size: 11 }); V.text(svg, bx + 80, 326, 'PC1', { size: 11 });
        V.text(svg, bx + 20, 300 - 260 * share, Math.round(share * 100) + '%', { size: 13, weight: 700, color: V.C.green });
        V.text(svg, bx + 80, 300 - 260 * best, Math.round(best * 100) + '%', { size: 13, weight: 700, color: '#475569' });
        read.innerHTML = `Projecting the centred points onto the green axis keeps <b>${Math.round(share * 100)}%</b> of the total variance. PC1 is the direction that keeps the most (${Math.round(best * 100)}%); PC2 is perpendicular to it and keeps the remaining ${Math.round((1 - best) * 100)}%.` +
            (mode === 'raw' ? ' With x measured in large units, PC1 swings towards the x-axis simply because x has the bigger numbers - scale first when the units are not comparable.' : '');
    }
    draw();
};

// Small symmetric 3x3 eigen solver (Jacobi)
function l8Eig3(A) {
    let a = A.map(r => r.slice()), v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    for (let sweep = 0; sweep < 30; sweep++) {
        for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
            if (Math.abs(a[p][q]) < 1e-12) continue;
            const th = 0.5 * Math.atan2(2 * a[p][q], a[q][q] - a[p][p]), c = Math.cos(th), s = Math.sin(th);
            for (let k = 0; k < 3; k++) { const akp = a[k][p], akq = a[k][q]; a[k][p] = c * akp - s * akq; a[k][q] = s * akp + c * akq; }
            for (let k = 0; k < 3; k++) { const apk = a[p][k], aqk = a[q][k]; a[p][k] = c * apk - s * aqk; a[q][k] = s * apk + c * aqk; }
            for (let k = 0; k < 3; k++) { const vkp = v[k][p], vkq = v[k][q]; v[k][p] = c * vkp - s * vkq; v[k][q] = s * vkp + c * vkq; }
        }
    }
    return [0, 1, 2].map(i => ({ val: a[i][i], vec: [v[0][i], v[1][i], v[2][i]] })).sort((x, y) => y.val - x.val);
}

// PCA in 3D: a tilted pancake, its principal axes, and the projection onto PC1-PC2
ML_VIS.l8_pca3d = async function (root) {
    const r = V.rng(33), pts = [];
    const R = (p) => { const [x, y, z] = p, a = 0.5, b = 0.35; const y1 = y * Math.cos(a) - z * Math.sin(a), z1 = y * Math.sin(a) + z * Math.cos(a); return [x * Math.cos(b) - z1 * Math.sin(b), y1, x * Math.sin(b) + z1 * Math.cos(b)]; };
    for (let i = 0; i < 160; i++) pts.push(R([V.gauss(r) * 1.25, V.gauss(r) * 0.18, V.gauss(r) * 0.7]));
    const m = [0, 1, 2].map(k => V.mean(pts.map(p => p[k]))), c = pts.map(p => p.map((v, k) => v - m[k]));
    const C = [0, 1, 2].map(i => [0, 1, 2].map(j => V.mean(c.map(p => p[i] * p[j]))));
    const eig = l8Eig3(C), tot = eig.reduce((s, e) => s + e.val, 0);
    const read = V.h('p', { class: 'vis-readout' });
    let flat = false, cancel = null;
    const btn = V.btn('Project onto the PC1-PC2 plane', () => toggle(), 'primary');
    root.append(V.h('div', { class: 'vis-row' }, btn), read);
    read.innerHTML = `Three measured features, but the cloud is almost flat. Explained variance: PC1 <b>${Math.round(eig[0].val / tot * 100)}%</b>, PC2 <b>${Math.round(eig[1].val / tot * 100)}%</b>, PC3 <b>${Math.round(eig[2].val / tot * 100)}%</b>. Keeping two components keeps ${Math.round((eig[0].val + eig[1].val) / tot * 100)}% and drops the thin direction.`;
    const sc = await V.scene3d(root, { radius: 6.5, phi: 1.1, theta: 0.6, label: 'Three-dimensional PCA' });
    if (!sc) return;
    const { THREE, scene } = sc;
    V.axes3d(THREE, scene, ['x₁', 'x₂', 'x₃'], 2.4);
    const geo = new THREE.SphereGeometry(0.045, 8, 6), mat = new THREE.MeshLambertMaterial({ color: 0x2563eb });
    const meshes = c.map(p => { const s = new THREE.Mesh(geo, mat); s.position.set(...p); scene.add(s); return s; });
    const cols = [0x059669, 0xd97706, 0xe11d48];
    eig.forEach((e, i) => { const L = 2.2 * Math.sqrt(e.val / eig[0].val) + .25, v = e.vec; scene.add(V.line3d(THREE, [[-v[0] * L, -v[1] * L, -v[2] * L], [v[0] * L, v[1] * L, v[2] * L]], cols[i])); const s = V.label3d(THREE, 'PC' + (i + 1), ['#059669', '#d97706', '#e11d48'][i], .3); s.position.set(v[0] * (L + .3), v[1] * (L + .3), v[2] * (L + .3)); scene.add(s); });
    const u1 = eig[0].vec, u2 = eig[1].vec, n3 = [u1[1] * u2[2] - u1[2] * u2[1], u1[2] * u2[0] - u1[0] * u2[2], u1[0] * u2[1] - u1[1] * u2[0]];
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 3.4), new THREE.MeshBasicMaterial({ color: 0x059669, transparent: true, opacity: .12, side: THREE.DoubleSide, depthWrite: false }));
    const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(...u1), new THREE.Vector3(...u2), new THREE.Vector3(...n3));
    plane.quaternion.setFromRotationMatrix(basis); scene.add(plane);
    const dots = c.map(p => p[0] * n3[0] + p[1] * n3[1] + p[2] * n3[2]);
    function toggle() {
        flat = !flat; btn.textContent = flat ? 'Restore the third dimension' : 'Project onto the PC1-PC2 plane';
        if (cancel) cancel();
        const from = meshes.map(s => s.position.toArray());
        cancel = V.tween(1200, k => { meshes.forEach((s, i) => { const t = flat ? 1 : 0, tgt = c[i].map((v, j) => v - t * dots[i] * n3[j]); s.position.set(...from[i].map((v, j) => v + (tgt[j] - v) * k)); }); sc.dirty(); });
    }
};

// A curved manifold: straight-line distance versus distance along the surface
ML_VIS.l8_manifold3d = async function (root) {
    const N = 26, M = 7, pts = [];
    const roll = (t, h) => [0.17 * t * Math.cos(t), 0.17 * t * Math.sin(t), h * 1.3];
    const flatP = (t, h) => [(t - 3 * Math.PI) * 0.42, -2.2, h * 1.3];
    for (let i = 0; i < N * 3; i++) for (let j = 0; j < M; j++) { const t = 1.5 * Math.PI + i / (N * 3 - 1) * 3 * Math.PI, h = -1 + j / (M - 1) * 2; pts.push({ t, h }); }
    const tA = 1.5 * Math.PI + 0.35, tB = tA + 2 * Math.PI, hA = 0;
    const arc = (t0, t1) => { let s = 0; const n = 400; for (let k = 0; k < n; k++) { const t = t0 + (t1 - t0) * (k + .5) / n; s += 0.17 * Math.sqrt(t * t + 1) * (t1 - t0) / n; } return s; };
    const A = roll(tA, hA), B = roll(tB, hA), eu = Math.hypot(A[0] - B[0], A[1] - B[1]), geo = arc(tA, tB);
    const read = V.h('p', { class: 'vis-readout' });
    let flat = false, cancel = null;
    const btn = V.btn('Unroll the surface (the Isomap idea)', () => toggle(), 'primary');
    root.append(V.h('div', { class: 'vis-row' }, btn), read);
    read.innerHTML = `A and B sit on neighbouring layers of a rolled-up sheet. Straight through the air (Euclidean, red) they are ${V.fmt(eu, 2)} apart; along the surface (green) they are ${V.fmt(geo, 2)} apart. Isomap approximates the along-surface distance with paths through nearest neighbours; PCA, which uses straight-line geometry, would put them close together.`;
    const sc = await V.scene3d(root, { radius: 9, phi: 1.25, theta: 1.25, target: [0, -0.3, 0], label: 'Swiss roll manifold' });
    if (!sc) return;
    const { THREE, scene } = sc;
    const geoS = new THREE.SphereGeometry(0.045, 6, 5);
    const col = t => new THREE.Color().setHSL(0.62 - (t - 1.5 * Math.PI) / (3 * Math.PI) * 0.62, 0.7, 0.5);
    const meshes = pts.map(p => { const s = new THREE.Mesh(geoS, new THREE.MeshLambertMaterial({ color: col(p.t) })); s.position.set(...roll(p.t, p.h)); scene.add(s); return s; });
    const mk = (p, c) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), new THREE.MeshLambertMaterial({ color: c })); s.position.set(...p); scene.add(s); return s; };
    const sA = mk(A, 0x0f172a), sB = mk(B, 0x0f172a);
    const lA = V.label3d(THREE, 'A', '#0f172a', .35), lB = V.label3d(THREE, 'B', '#0f172a', .35); scene.add(lA, lB);
    let straight = null, along = null;
    function lines(k) {
        if (straight) scene.remove(straight); if (along) scene.remove(along);
        const P = (t, h) => { const a = roll(t, h), b = flatP(t, h); return a.map((v, j) => v + (b[j] - v) * k); };
        const pa = P(tA, hA), pb = P(tB, hA);
        sA.position.set(...pa); sB.position.set(...pb); lA.position.set(pa[0], pa[1] + .3, pa[2]); lB.position.set(pb[0], pb[1] + .3, pb[2]);
        straight = V.line3d(THREE, [pa, pb], 0xe11d48); scene.add(straight);
        const path = []; for (let s = 0; s <= 60; s++) path.push(P(tA + (tB - tA) * s / 60, hA + 0.02));
        along = V.line3d(THREE, path, 0x059669); scene.add(along);
        meshes.forEach((m, i) => m.position.set(...P(pts[i].t, pts[i].h)));
        sc.dirty();
    }
    lines(0);
    function toggle() {
        flat = !flat; btn.textContent = flat ? 'Roll it back up' : 'Unroll the surface (the Isomap idea)';
        if (cancel) cancel();
        cancel = V.tween(1600, k => lines(flat ? k : 1 - k));
    }
};
// Lecture 9 - reinforcement learning widgets

// Discounted return: how gamma weighs later rewards
ML_VIS.l9_return = function (root) {
    const PRESETS = { taxi: [-1, -1, -1, -1, -1, 20], illegal: [-1, -1, -10, -1, -1, -1, 20], delayed: [-1, -1, -1, -1, -1, -1, -1, -1, -1, 100], slide: [-1, 20] };
    let key = 'taxi', gamma = 0.9;
    const W = 600, H = 300, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    root.append(V.h('div', { class: 'vis-row' }, V.seg([['slide', '-1 then +20'], ['taxi', 'Taxi delivery'], ['illegal', 'With an illegal action'], ['delayed', 'Delayed +100']], key, v => { key = v; draw(); }),
        V.slider('discount γ', 0, 1, 0.01, gamma, v => { gamma = v; draw(); }, v => Number(v).toFixed(2))), svg, read);
    function draw() {
        V.clear(svg); const R = PRESETS[key], n = R.length, rr = V.rng(3);
        const mx = Math.max(...R.map(Math.abs)), bw = Math.min(46, 500 / n - 10), x = k => 70 + k * (520 / n), y0 = 150, sc = 110 / mx;
        V.rline(svg, 50, y0, 590, y0, '#94a3b8', 1.2, rr);
        let G = 0;
        R.forEach((r, k) => {
            const w = gamma ** k, d = r * w; G += d;
            svg.append(V.s('rect', { x: x(k), y: r >= 0 ? y0 - r * sc : y0, width: bw, height: Math.abs(r) * sc, fill: '#e2e8f0', rx: 3 }));
            svg.append(V.s('rect', { x: x(k) + bw * .2, y: d >= 0 ? y0 - d * sc : y0, width: bw * .6, height: Math.max(1, Math.abs(d) * sc), fill: d >= 0 ? V.C.green : V.C.rose, rx: 3 }));
            V.text(svg, x(k) + bw / 2, r >= 0 ? y0 - r * sc - 12 : y0 + Math.abs(r) * sc + 12, String(r), { size: 12, color: '#475569' });
            V.text(svg, x(k) + bw / 2, 290, 'γ^' + k + '=' + V.fmt(w, 2), { size: 10.5, color: '#64748b' });
            V.text(svg, x(k) + bw / 2, 274, 'r' + (k + 1), { size: 11, color: '#334155' });
        });
        V.text(svg, 20, 20, 'grey = reward as received · coloured = its discounted contribution γ^k r', { size: 12, color: '#64748b', anchor: 'start' });
        const undisc = R.reduce((a, b) => a + b, 0);
        read.innerHTML = `$G_t=\\sum_k \\gamma^k r_{t+k+1}$ = ${R.map((r, k) => (k ? (r < 0 ? ' - ' : ' + ') : (r < 0 ? '-' : '')) + V.fmt(Math.abs(r) * gamma ** k, 3)).join('')} = <b>${V.fmt(G, 3)}</b> (undiscounted sum ${undisc}). ` +
            (gamma === 0 ? 'With γ = 0 only the first reward counts: a myopic agent.' : gamma > 0.95 ? 'With γ near 1 distant rewards count almost fully: a far-sighted agent.' : 'Each step further away is worth γ times less.');
        renderMath(read);
    }
    draw();
};

// One Q-learning update, with a number line
ML_VIS.l9_update = function (root) {
    let q = 0, r = -1, a = 0.9, g = 0.75, next = [8, 2, -1, 0, 3, 1], term = false;
    const W = 600, H = 170, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    const inp = V.h('input', { class: 'vis-input', value: next.join(', '), size: 18, 'aria-label': 'Next-state Q-values' });
    inp.addEventListener('input', () => { const v = inp.value.split(/[ ,;]+/).map(Number).filter(Number.isFinite); if (v.length) { next = v; draw(); } });
    const tm = V.h('input', { type: 'checkbox' }); tm.addEventListener('change', () => { term = tm.checked; draw(); });
    const preset = (o) => { q = o[0]; r = o[1]; a = o[2]; g = o[3]; next = o[4]; inp.value = next.join(', '); sliders.forEach((s, i) => { s.input.value = o[i]; s.querySelector('output').textContent = Number(o[i]).toFixed(i >= 2 ? 2 : 1); }); draw(); };
    const sliders = [V.slider('old Q(s,a)', -10, 20, 0.5, q, v => { q = v; draw(); }, v => Number(v).toFixed(1)), V.slider('reward r', -10, 20, 0.5, r, v => { r = v; draw(); }, v => Number(v).toFixed(1)),
        V.slider('α', 0, 1, 0.05, a, v => { a = v; draw(); }, v => Number(v).toFixed(2)), V.slider('γ', 0, 1, 0.05, g, v => { g = v; draw(); }, v => Number(v).toFixed(2))];
    root.append(V.h('div', { class: 'vis-row' }, V.btn('Slide 40 example', () => preset([0, -1, 0.9, 0.75, [8, 2, -1, 0, 3, 1]])), V.btn('Slide 41 exercise', () => preset([3, 2, 0.5, 0.8, [1, 6, -2]]))),
        V.h('div', { class: 'vis-row' }, ...sliders), V.h('div', { class: 'vis-row' }, V.h('label', {}, 'next-state row Q(s′, ·): ', inp), V.h('label', {}, tm, ' transition truly terminates')), svg, read);
    function draw() {
        const best = Math.max(...next), target = r + (term ? 0 : g * best), td = target - q, nq = q + a * td;
        V.clear(svg); const lo = Math.min(q, target, nq, 0) - 1, hi = Math.max(q, target, nq, 0) + 1, X = v => 40 + (v - lo) / (hi - lo) * 520, rr = V.rng(2);
        V.rline(svg, 30, 100, 570, 100, '#94a3b8', 1.4, rr);
        for (let v = Math.ceil(lo); v <= hi; v++) if ((hi - lo) < 30 || v % 5 === 0) { svg.append(V.s('line', { x1: X(v), y1: 96, x2: X(v), y2: 104, stroke: '#94a3b8' })); V.text(svg, X(v), 118, String(v), { size: 10, color: '#94a3b8' }); }
        const mark = (v, c, lab, up) => { svg.append(V.s('circle', { cx: X(v), cy: 100, r: 7, fill: c })); V.text(svg, X(v), up ? 74 : 140, lab, { size: 12.5, color: c, weight: 700 }); };
        svg.append(V.s('path', { d: `M${X(q)} 100 Q ${(X(q) + X(target)) / 2} 50 ${X(target)} 100`, fill: 'none', stroke: '#cbd5e1', 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }));
        if (Math.abs(nq - q) > 1e-9) V.arrow(svg, X(q), 88, X(nq), 88, V.C.orange, 2.6, rr);
        mark(q, '#475569', 'old ' + V.fmt(q, 2), false); mark(target, V.C.green, 'target ' + V.fmt(target, 2), true); mark(nq, V.C.orange, 'new ' + V.fmt(nq, 3), false);
        V.text(svg, 300, 16, `the update moves ${Math.round(a * 100)}% of the way from the old value to the target`, { size: 12, color: '#64748b' });
        read.innerHTML = `Target $=r+\\gamma\\max_{a'}Q(s',a')$ = ${V.fmt(r, 2)} + ${term ? '0 (terminal: no future)' : V.fmt(g, 2) + ' x ' + V.fmt(best, 2)} = <b>${V.fmt(target, 3)}</b>. TD error = ${V.fmt(target, 3)} - ${V.fmt(q, 2)} = <b>${V.fmt(td, 3)}</b>. New $Q$ = ${V.fmt(q, 2)} + ${V.fmt(a, 2)} x ${V.fmt(td, 3)} = <b>${V.fmt(nq, 3)}</b>.` +
            (r < 0 && nq > q ? ' A negative reward still raised the value, because the next state looks promising.' : '') + (a === 0 ? ' With α = 0 nothing is learned.' : a === 1 ? ' With α = 1 the old value is replaced by the target.' : '');
        renderMath(read);
    }
    draw();
};

// Epsilon-greedy probabilities and a decay schedule
ML_VIS.l9_epsilon = function (root) {
    let eps = 0.3, m = 6, decay = 0.995;
    const W = 600, H = 250, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    root.append(V.h('div', { class: 'vis-row' }, V.slider('ε', 0, 1, 0.01, eps, v => { eps = v; draw(); }, v => Number(v).toFixed(2)), V.slider('actions m', 2, 8, 1, m, v => { m = v; draw(); }),
        V.slider('decay per episode', 0.98, 0.999, 0.001, decay, v => { decay = v; draw(); }, v => Number(v).toFixed(3))), svg, read);
    function draw() {
        V.clear(svg); const rr = V.rng(9), pg = 1 - eps + eps / m, po = eps / m;
        V.text(svg, 140, 16, 'probability of each action', { size: 12, color: '#64748b' });
        for (let k = 0; k < m; k++) { const p = k === 0 ? pg : po, x = 20 + k * (240 / m), h = p * 190; svg.append(V.s('rect', { x, y: 220 - h, width: 240 / m - 8, height: h, fill: k === 0 ? V.C.orange : '#cbd5e1', rx: 3 })); V.text(svg, x + (240 / m - 8) / 2, 234, k === 0 ? 'best' : 'a' + k, { size: 11 }); V.text(svg, x + (240 / m - 8) / 2, 210 - h, V.fmt(p, 3), { size: 10.5, color: '#475569' }); }
        V.rline(svg, 320, 220, 590, 220, '#94a3b8', 1.2, rr); V.rline(svg, 320, 220, 320, 30, '#94a3b8', 1.2, rr);
        V.text(svg, 455, 16, 'ε over 1,000 episodes (floor 0.01)', { size: 12, color: '#64748b' });
        let d = ''; for (let e = 0; e <= 1000; e += 10) { const v = Math.max(0.01, 1 * decay ** e); d += (e ? 'L' : 'M') + (320 + e / 1000 * 270) + ' ' + (220 - v * 180); }
        svg.append(V.s('path', { d, fill: 'none', stroke: V.C.orange, 'stroke-width': 2.5 }));
        V.text(svg, 325, 36, '1.0', { size: 10, color: '#94a3b8', anchor: 'start' }); V.text(svg, 590, 236, 'episode 1,000', { size: 10, color: '#94a3b8', anchor: 'end' });
        read.innerHTML = `With probability $1-\\epsilon$ the agent takes the best-known action; with probability $\\epsilon$ it picks uniformly among all ${m} actions - which can also be the best one. So P(best) = ${V.fmt(1 - eps, 2)} + ${V.fmt(eps, 2)}/${m} = <b>${V.fmt(pg, 3)}</b> and each other action gets ${V.fmt(po, 3)}. Decaying ε explores a lot early and exploits more as the table becomes trustworthy; evaluation uses the frozen greedy policy (ε = 0).`;
        renderMath(read);
    }
    draw();
};

// A small grid world: train tabular Q-learning live
function l9Grid() {
    const R = 5, C = 6, walls = new Set(['1,1', '2,1', '3,3', '1,4']), goal = [0, 5], pit = [2, 3], start = [4, 0];
    const D = [[-1, 0], [1, 0], [0, 1], [0, -1]]; // N S E W
    const key = (r, c) => r + ',' + c;
    function step(s, a) {
        const [r, c] = s, nr = r + D[a][0], nc = c + D[a][1];
        const ok = nr >= 0 && nr < R && nc >= 0 && nc < C && !walls.has(key(nr, nc)), ns = ok ? [nr, nc] : [r, c];
        if (ns[0] === goal[0] && ns[1] === goal[1]) return [ns, 20, true];
        if (ns[0] === pit[0] && ns[1] === pit[1]) return [ns, -10, true];
        return [ns, -1, false];
    }
    const newQ = () => { const q = {}; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) q[key(r, c)] = [0, 0, 0, 0]; return q; };
    function episode(Q, eps, alpha, gamma, rnd, maxSteps = 100) {
        let s = start.slice(), G = 0, path = [s.slice()];
        for (let t = 0; t < maxSteps; t++) {
            const row = Q[key(...s)], best = Math.max(...row), greedy = row.map((v, i) => v === best ? i : -1).filter(i => i >= 0);
            const a = rnd() < eps ? Math.floor(rnd() * 4) : greedy[Math.floor(rnd() * greedy.length)];
            const [ns, r, done] = step(s, a); G += r;
            const target = r + (done ? 0 : gamma * Math.max(...Q[key(...ns)]));
            row[a] += alpha * (target - row[a]);
            s = ns; path.push(s.slice());
            if (done) break;
        }
        return { G, path };
    }
    return { R, C, walls, goal, pit, start, key, step, newQ, episode, D };
}

ML_VIS.l9_grid = function (root) {
    const g = l9Grid();
    let Q = g.newQ(), eps = 0.2, alpha = 0.5, gamma = 0.9, n = 0, hist = [], last = null, rnd = V.rng(5), timer = null;
    const W = 600, H = 340, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' });
    const cs = 52, ox = 20, oy = 20;
    root.append(V.h('div', { class: 'vis-row' }, V.slider('ε', 0, 1, 0.05, eps, v => { eps = v; }, v => Number(v).toFixed(2)), V.slider('α', 0.05, 1, 0.05, alpha, v => { alpha = v; }, v => Number(v).toFixed(2)), V.slider('γ', 0, 0.99, 0.01, gamma, v => { gamma = v; }, v => Number(v).toFixed(2))),
        V.h('div', { class: 'vis-row' }, V.btn('Run 1 episode (animated)', () => animate(), 'primary'), V.btn('Train 50 episodes', () => { stop(); for (let i = 0; i < 50; i++) { const e = g.episode(Q, eps, alpha, gamma, rnd); hist.push(e.G); n++; last = e; } draw(); }),
            V.btn('Show greedy route', () => { stop(); const e = g.episode(JSON.parse(JSON.stringify(Q)), 0, 0, gamma, V.rng(1), 40); last = e; draw('Greedy policy (ε = 0, no learning) from the start: return ' + e.G + ' in ' + (e.path.length - 1) + ' steps.'); }), V.btn('Reset table', () => { stop(); Q = g.newQ(); n = 0; hist = []; last = null; draw(); })), svg, read);
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function animate() {
        stop(); const e = g.episode(Q, eps, alpha, gamma, rnd); hist.push(e.G); n++; let k = 1;
        timer = setInterval(() => { last = { path: e.path.slice(0, k + 1), G: e.G }; draw(); if (++k >= e.path.length) stop(); }, 140);
    }
    function draw(msg) {
        V.clear(svg);
        let lo = 0, hi = 0; for (const k in Q) { const m = Math.max(...Q[k]); lo = Math.min(lo, m); hi = Math.max(hi, m); }
        for (let r = 0; r < g.R; r++) for (let c = 0; c < g.C; c++) {
            const x = ox + c * cs, y = oy + r * cs, k = g.key(r, c);
            let fill = '#fff';
            if (g.walls.has(k)) fill = '#334155';
            else if (r === g.goal[0] && c === g.goal[1]) fill = '#bbf7d0';
            else if (r === g.pit[0] && c === g.pit[1]) fill = '#fecdd3';
            else { const m = Math.max(...Q[k]); if (m > 0 && hi > 0) fill = `rgba(234,88,12,${0.08 + 0.55 * m / hi})`; else if (m < 0 && lo < 0) fill = `rgba(71,85,105,${0.05 + 0.25 * m / lo})`; }
            svg.append(V.s('rect', { x, y, width: cs - 2, height: cs - 2, fill, stroke: '#cbd5e1', rx: 4 }));
            if (g.walls.has(k)) continue;
            if (r === g.goal[0] && c === g.goal[1]) { V.text(svg, x + cs / 2, y + cs / 2, '+20', { size: 15, weight: 700, color: V.C.green }); continue; }
            if (r === g.pit[0] && c === g.pit[1]) { V.text(svg, x + cs / 2, y + cs / 2, '-10', { size: 15, weight: 700, color: V.C.rose }); continue; }
            const row = Q[k], m = Math.max(...row);
            if (row.some(v => v !== 0)) {
                const a = row.indexOf(m), [dr, dc] = g.D[a], cx = x + cs / 2, cy = y + cs / 2 + 6;
                V.arrow(svg, cx - dc * 10, cy - dr * 10, cx + dc * 12, cy + dr * 12, '#7c2d12', 2);
                V.text(svg, x + cs / 2, y + 11, V.fmt(m, 1), { size: 10, color: '#475569' });
            }
            if (r === g.start[0] && c === g.start[1]) V.text(svg, x + 9, y + cs - 10, 'S', { size: 12, weight: 700, color: V.C.blue });
        }
        if (last && last.path) {
            const pts = last.path.map(([r, c]) => (ox + c * cs + cs / 2) + ',' + (oy + r * cs + cs / 2)).join(' ');
            svg.append(V.s('polyline', { points: pts, fill: 'none', stroke: V.C.blue, 'stroke-width': 2.5, opacity: .7 }));
            const [r, c] = last.path[last.path.length - 1];
            svg.append(V.s('circle', { cx: ox + c * cs + cs / 2, cy: oy + r * cs + cs / 2, r: 9, fill: V.C.blue, stroke: '#fff', 'stroke-width': 2 }));
        }
        // returns chart
        const x0 = 350, y0 = 300, w = 230, h = 240, rr = V.rng(4);
        V.rline(svg, x0, y0, x0 + w, y0, '#94a3b8', 1.2, rr); V.rline(svg, x0, y0, x0, y0 - h, '#94a3b8', 1.2, rr);
        V.text(svg, x0 + w / 2, 14, 'return per episode', { size: 12, color: '#64748b' });
        const lo2 = -100, hi2 = 20, Y = v => y0 - (Math.max(lo2, v) - lo2) / (hi2 - lo2) * h;
        svg.append(V.s('line', { x1: x0, y1: Y(0), x2: x0 + w, y2: Y(0), stroke: '#e2e8f0' }));
        V.text(svg, x0 - 4, Y(0), '0', { size: 10, color: '#94a3b8', anchor: 'end' }); V.text(svg, x0 - 4, Y(20), '20', { size: 10, color: '#94a3b8', anchor: 'end' }); V.text(svg, x0 - 4, Y(-100), '-100', { size: 10, color: '#94a3b8', anchor: 'end' });
        if (hist.length) { const N = hist.length; let d = ''; hist.forEach((v, i) => { d += (i ? 'L' : 'M') + (x0 + (N === 1 ? 0 : i / (N - 1)) * w) + ' ' + Y(v); }); svg.append(V.s('path', { d, fill: 'none', stroke: V.C.orange, 'stroke-width': 1.6 })); }
        V.text(svg, x0 + w / 2, 318, n + ' episodes', { size: 11, color: '#64748b' });
        read.innerHTML = msg || (n ? `After ${n} episodes${last ? ', last return ' + last.G : ''}. Arrows show the greedy action in each cell; numbers are the largest Q-value. Every step costs -1, so values grow towards the +20 goal and shorter routes win. Lower ε to exploit, set ε = 0 from the start to see how a never-exploring agent can get stuck.` : 'Empty Q-table: every value is 0, so there is no greedy preference yet. Run episodes to fill it.');
    }
    draw();
};

// The learned value landscape of the grid world in 3D
ML_VIS.l9_value3d = async function (root) {
    const g = l9Grid();
    let gamma = 0.9;
    const read = V.h('p', { class: 'vis-readout' });
    root.append(V.h('div', { class: 'vis-row' }, V.slider('γ (retrains 600 episodes)', 0, 0.99, 0.01, gamma, v => { gamma = v; build(); }, v => Number(v).toFixed(2))), read);
    const sc = await V.scene3d(root, { radius: 9, phi: 0.95, theta: 0.7, target: [0, 0.6, 0], label: 'Value landscape of the grid world' });
    if (!sc) return;
    const { THREE, scene } = sc;
    let group = null;
    function build() {
        const Q = g.newQ(), rnd = V.rng(7);
        for (let i = 0; i < 600; i++) g.episode(Q, Math.max(0.05, 0.6 * 0.995 ** i), 0.5, gamma, rnd);
        if (group) scene.remove(group);
        group = new THREE.Group(); scene.add(group);
        const S = 0.8, x = c => (c - 2.5) * S, z = r => (r - 2) * S;
        let hi = 1; for (const k in Q) hi = Math.max(hi, Math.max(...Q[k]));
        for (let r = 0; r < g.R; r++) for (let c = 0; c < g.C; c++) {
            const k = g.key(r, c);
            let h = 0.04, col = 0xe2e8f0;
            if (g.walls.has(k)) { h = 0.5; col = 0x334155; }
            else if (r === g.goal[0] && c === g.goal[1]) { h = 2.4; col = 0x16a34a; }
            else if (r === g.pit[0] && c === g.pit[1]) { h = 0.04; col = 0xe11d48; }
            else { const m = Math.max(...Q[k]); h = Math.max(0.04, m / hi * 2.2); col = m > 0 ? 0xea580c : 0x94a3b8; }
            const box = new THREE.Mesh(new THREE.BoxGeometry(S * .9, h, S * .9), new THREE.MeshLambertMaterial({ color: col, transparent: true, opacity: .9 }));
            box.position.set(x(c), h / 2, z(r)); group.add(box);
        }
        const e = g.episode(JSON.parse(JSON.stringify(Q)), 0, 0, gamma, V.rng(1), 40);
        group.add(V.line3d(THREE, e.path.map(([r, c]) => { const m = (r === g.goal[0] && c === g.goal[1]) ? 2.4 : Math.max(0.04, Math.max(...Q[g.key(r, c)]) / hi * 2.2); return [x(c), m + 0.15, z(r)]; }), 0x2563eb));
        const sl = V.label3d(THREE, 'start', '#2563eb', .28); sl.position.set(x(0), 0.6, z(4)); group.add(sl);
        const gl = V.label3d(THREE, 'goal +20', '#16a34a', .28); gl.position.set(x(5), 2.8, z(0)); group.add(gl);
        sc.dirty();
        read.innerHTML = `Bar height = the largest learned Q-value in each cell (orange = positive, grey = negative). The blue line is the greedy route, which climbs the landscape towards the goal. Greedy route: ${e.path.length - 1} steps, return ${e.G}. ` +
            (gamma < 0.3 ? 'With a small γ the +20 hardly reaches cells far from the goal, so the landscape is flat there and the agent is short-sighted.' : 'Raising γ lets the goal\'s value spread further back through the grid.');
    }
    build();
};

// Taxi-v3: real dynamics, state encoding and an agent trained in the browser
function l9Taxi() {
    const MAP = ['+---------+', '|R: | : :G|', '| : | : : |', '| : : : : |', '| | : | : |', '|Y| : |B: |', '+---------+'];
    const LOCS = [[0, 0], [0, 4], [4, 0], [4, 3]], NAMES = ['R', 'G', 'Y', 'B'];
    const enc = (r, c, p, d) => ((r * 5 + c) * 5 + p) * 4 + d;
    const dec = s => { const d = s % 4; s = (s - d) / 4; const p = s % 5; s = (s - p) / 5; const c = s % 5; return [(s - c) / 5, c, p, d]; };
    function step(s, a) {
        let [r, c, p, d] = dec(s), rew = -1, done = false;
        if (a === 0) r = Math.min(r + 1, 4);
        else if (a === 1) r = Math.max(r - 1, 0);
        else if (a === 2) { if (MAP[1 + r][2 * c + 2] === ':') c = Math.min(c + 1, 4); }
        else if (a === 3) { if (MAP[1 + r][2 * c] === ':') c = Math.max(c - 1, 0); }
        else if (a === 4) { if (p < 4 && LOCS[p][0] === r && LOCS[p][1] === c) p = 4; else rew = -10; }
        else { const at = LOCS.findIndex(l => l[0] === r && l[1] === c); if (p === 4 && at === d) { p = d; done = true; rew = 20; } else if (p === 4 && at >= 0) p = at; else rew = -10; }
        return [enc(r, c, p, d), rew, done];
    }
    function randomStart(rnd) { let p, d; do { p = Math.floor(rnd() * 4); d = Math.floor(rnd() * 4); } while (p === d); return enc(Math.floor(rnd() * 5), Math.floor(rnd() * 5), p, d); }
    function train(episodes, rnd) {
        const Q = Array.from({ length: 500 }, () => new Float64Array(6));
        for (let e = 0; e < episodes; e++) {
            let s = randomStart(rnd);
            for (let t = 0; t < 200; t++) {
                const row = Q[s]; let a;
                if (rnd() < 0.1) a = Math.floor(rnd() * 6); else { a = 0; for (let k = 1; k < 6; k++) if (row[k] > row[a]) a = k; }
                const [ns, r, done] = step(s, a);
                let best = Q[ns][0]; for (let k = 1; k < 6; k++) best = Math.max(best, Q[ns][k]);
                row[a] += 0.1 * (r + (done ? 0 : 0.95 * best) - row[a]);
                s = ns; if (done) break;
            }
        }
        return Q;
    }
    return { MAP, LOCS, NAMES, enc, dec, step, randomStart, train };
}

ML_VIS.l9_taxi = function (root) {
    const T = l9Taxi(), ACT = ['South', 'North', 'East', 'West', 'Pickup', 'Drop-off'];
    let st = [3, 1, 2, 0], Q = null, path = [], timer = null, trainedEp = 0;
    const W = 600, H = 330, svg = V.svg(W, H), read = V.h('p', { class: 'vis-readout' }), qread = V.h('p', { class: 'vis-readout' });
    const sel = (lab, opts, i) => { const s = V.h('select', { class: 'vis-input', 'aria-label': lab, onchange: e => { st[i] = Number(e.target.value); path = []; stop(); draw(); } }, ...opts.map(([v, t]) => V.h('option', Object.assign({ value: v }, v === st[i] ? { selected: 'selected' } : {}), t))); return V.h('label', {}, lab + ' ', s); };
    const sels = [sel('row', [0, 1, 2, 3, 4].map(v => [v, v]), 0), sel('col', [0, 1, 2, 3, 4].map(v => [v, v]), 1),
        sel('passenger', [[0, '0 · at R'], [1, '1 · at G'], [2, '2 · at Y'], [3, '3 · at B'], [4, '4 · in taxi']], 2), sel('destination', [[0, '0 · R'], [1, '1 · G'], [2, '2 · Y'], [3, '3 · B']], 3)];
    const trainB = V.btn('Train Q-learning (6,000 episodes)', () => { stop(); const t0 = performance.now(); Q = T.train(6000, V.rng(42)); trainedEp = 6000; draw(`Trained in ${Math.round(performance.now() - t0)} ms with α = 0.1, γ = 0.95, ε = 0.1 on random starts.`); }, 'primary');
    const runB = V.btn('Drive with the greedy policy', () => drive());
    root.append(V.h('div', { class: 'vis-row' }, ...sels), V.h('div', { class: 'vis-row' }, trainB, runB, V.btn('Random state', () => { const r = Math.random; const s = T.randomStart(r); st = T.dec(s); sels.forEach((l, i) => { l.querySelector('select').value = st[i]; }); path = []; stop(); draw(); })), svg, read, qread);
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function drive() {
        if (!Q) { read.innerHTML = 'Train the agent first - an all-zero table has no preferences.'; return; }
        stop(); let s = T.enc(...st), k = 0, G = 0; path = [{ s, a: null, r: 0 }];
        timer = setInterval(() => {
            const row = Q[s]; let a = 0; for (let j = 1; j < 6; j++) if (row[j] > row[a]) a = j;
            const [ns, r, done] = T.step(s, a); G += r; s = ns; path.push({ s, a, r }); st = T.dec(s);
            draw(`Step ${path.length - 1}: ${ACT[a]} → reward ${r}. Return so far ${G}.` + (done ? ' Delivered - episode terminates.' : ''));
            if (done || ++k > 30) stop();
        }, 420);
    }
    function draw(msg) {
        V.clear(svg); const cs = 52, ox = 20, oy = 30;
        V.text(svg, ox + 130, 16, 'Taxi-v3 (5 x 5)', { size: 13, color: '#64748b' });
        for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
            svg.append(V.s('rect', { x: ox + c * cs, y: oy + r * cs, width: cs, height: cs, fill: '#f8fafc', stroke: '#e2e8f0' }));
        }
        T.LOCS.forEach(([r, c], i) => { svg.append(V.s('rect', { x: ox + c * cs + 3, y: oy + r * cs + 3, width: cs - 6, height: cs - 6, fill: ['#fee2e2', '#dcfce7', '#fef9c3', '#dbeafe'][i], rx: 5 })); V.text(svg, ox + c * cs + 12, oy + r * cs + 14, T.NAMES[i], { size: 13, weight: 700, color: ['#dc2626', '#16a34a', '#a16207', '#2563eb'][i] }); });
        for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) if (T.MAP[1 + r][2 * c + 2] === '|') svg.append(V.s('line', { x1: ox + (c + 1) * cs, y1: oy + r * cs, x2: ox + (c + 1) * cs, y2: oy + (r + 1) * cs, stroke: '#0f172a', 'stroke-width': 5 }));
        svg.append(V.s('rect', { x: ox, y: oy, width: 5 * cs, height: 5 * cs, fill: 'none', stroke: '#0f172a', 'stroke-width': 4 }));
        const [r, c, p, d] = st;
        const dl = T.LOCS[d]; svg.append(V.s('rect', { x: ox + dl[1] * cs + 1, y: oy + dl[0] * cs + 1, width: cs - 2, height: cs - 2, fill: 'none', stroke: '#7c3aed', 'stroke-width': 3, 'stroke-dasharray': '5 3', rx: 6 }));
        if (path.length > 1) svg.append(V.s('polyline', { points: path.map(q => { const [rr, cc] = T.dec(q.s); return (ox + cc * cs + cs / 2) + ',' + (oy + rr * cs + cs / 2); }).join(' '), fill: 'none', stroke: V.C.orange, 'stroke-width': 2, opacity: .6 }));
        svg.append(V.s('rect', { x: ox + c * cs + 10, y: oy + r * cs + 14, width: cs - 20, height: cs - 26, rx: 6, fill: p === 4 ? '#22c55e' : '#facc15', stroke: '#0f172a' }));
        if (p < 4) { const pl = T.LOCS[p]; svg.append(V.s('circle', { cx: ox + pl[1] * cs + cs - 13, cy: oy + pl[0] * cs + cs - 13, r: 7, fill: '#0f172a' })); }
        // encoding panel
        const s = T.enc(r, c, p, d), a1 = 5 * r + c, a2 = 5 * a1 + p;
        const tx = 310; V.text(svg, tx, 40, 'Encode the state', { size: 14, weight: 700, color: '#0f172a', anchor: 'start' });
        [`(r, c, p, d) = (${r}, ${c}, ${p}, ${d})`, `5r + c = 5·${r} + ${c} = ${a1}`, `5·${a1} + p = ${a2}`, `4·${a2} + d = ${s}`].forEach((line, i) => V.text(svg, tx, 66 + i * 22, line, { size: 13, color: '#334155', anchor: 'start' }));
        V.text(svg, tx, 166, 'state ' + s, { size: 26, weight: 700, color: V.C.orange, anchor: 'start' });
        V.text(svg, tx, 192, '500 states x 6 actions = 3,000 Q-cells', { size: 12, color: '#64748b', anchor: 'start' });
        V.text(svg, tx, 210, 'taxi yellow = empty, green = carrying', { size: 12, color: '#64748b', anchor: 'start' });
        V.text(svg, tx, 228, 'black dot = waiting passenger, purple = destination', { size: 12, color: '#64748b', anchor: 'start' });
        // Q row
        if (Q) {
            const row = Q[s]; let best = 0; for (let j = 1; j < 6; j++) if (row[j] > row[best]) best = j;
            ACT.forEach((nm, j) => { const x = tx + j * 46; svg.append(V.s('rect', { x, y: 250, width: 42, height: 40, rx: 5, fill: j === best ? '#ffedd5' : '#f1f5f9', stroke: j === best ? V.C.orange : '#e2e8f0' })); V.text(svg, x + 21, 262, nm.slice(0, 5), { size: 10, color: '#475569' }); V.text(svg, x + 21, 280, V.fmt(row[j], 1), { size: 11.5, weight: 700, color: j === best ? V.C.orange : '#334155' }); });
            V.text(svg, tx, 306, 'Q-table row for this state (greedy = highlighted)', { size: 11, color: '#64748b', anchor: 'start' });
        }
        read.innerHTML = msg || `The index ${s} is just an identifier: neighbouring numbers are not neighbouring squares. Rewards: -1 per step (a wall still costs a step), -10 for an illegal pickup or drop-off, +20 for a correct delivery, which ends the episode.`;
        qread.innerHTML = Q ? `The trained table now has ${[...Q].filter(rw => rw.some(v => v !== 0)).length} visited rows out of 500. The environment's own table <code>P[state][action]</code> lists (probability, next state, reward, done); Q-learning never reads it - it learns only from <code>env.step</code>.` : 'The Q-table starts at zero (shape 500 x 6).';
    }
    draw();
};
