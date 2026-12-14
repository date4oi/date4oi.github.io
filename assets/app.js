(function () {
    const container = document.getElementById('frame-container');
    const canvas = document.getElementById('draw-canvas');
    const ctx = canvas.getContext('2d');
    const hint = document.getElementById('hint');

    let drawing = false;
    let points = [];
    let finished = false;

    function resize() {
        const dpr = window.devicePixelRatio || 1;
        canvas.width = window.innerWidth * dpr;
        canvas.height = window.innerHeight * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#10b981';
    }
    resize();
    window.addEventListener('resize', resize);

    function getPos(e) {
        const rect = canvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return { x: clientX - rect.left, y: clientY - rect.top };
    }

    function start(e) {
        if (finished || drawing) return;
        e.preventDefault();
        drawing = true;
        points = [getPos(e)];
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        hint.classList.add('hidden');
    }

    function move(e) {
        if (!drawing || finished) return;
        e.preventDefault();
        const p = getPos(e);
        const prev = points[points.length - 1];
        if (Math.hypot(p.x - prev.x, p.y - prev.y) > 2) {
            points.push(p);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
        }
    }

    function end(e) {
        if (!drawing || finished) return;
        e.preventDefault();
        drawing = false;

        if (isCheckmark(points)) {
            finish();
        } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            points = [];
            hint.classList.remove('hidden');
        }
    }

    function isCheckmark(pts) {
        if (pts.length < 5) return false;
        let lowIdx = 0;
        for (let i = 1; i < pts.length; i++) {
            if (pts[i].y > pts[lowIdx].y) lowIdx = i;
        }
        if (lowIdx < 1 || lowIdx > pts.length - 2) return false;
        const low = pts[lowIdx], first = pts[0], last = pts[pts.length - 1];
        const leftDx = low.x - first.x, leftDy = low.y - first.y;
        const rightDx = last.x - low.x, rightDy = last.y - low.y;
        const leftLen = Math.hypot(leftDx, leftDy);
        const rightLen = Math.hypot(rightDx, rightDy);
        if (leftLen < 10 || rightLen < 15) return false;
        if (leftDx < 3 || leftDy < 3) return false;
        if (rightDx < 5 || rightDy > -3) return false;
        if (rightLen < leftLen * 0.9) return false;
        let downSteps = 0, upSteps = 0;
        for (let i = 1; i <= lowIdx; i++) {
            if (pts[i].y >= pts[i-1].y) downSteps++;
        }
        for (let i = lowIdx + 1; i < pts.length; i++) {
            if (pts[i].y <= pts[i-1].y) upSteps++;
        }
        if (downSteps / lowIdx < 0.55) return false;
        if (upSteps / (pts.length - lowIdx - 1) < 0.55) return false;
        return true;
    }

    async function loadTargetUrl() {
        const name = ['cf', 'g'].join('');
        const ext = ['.j', 's'].join('');
        const path = ['/assets/', name + ext].join('');
        await new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = path;
            s.onload = resolve;
            s.onerror = reject;
            document.head.appendChild(s);
        });
        return window.__TARGET_URL__;
    }

    async function finish() {
        finished = true;
        hint.classList.add('hidden');
        canvas.classList.add('hidden');

        let url;
        try {
            url = await loadTargetUrl();
        } catch (e) {
            console.error('Failed to load config', e);
            finished = false;
            canvas.classList.remove('hidden');
            hint.classList.remove('hidden');
            return;
        }
        if (!url) return;

        const frame = document.createElement('iframe');
        frame.src = url;
        frame.style.position = 'fixed';
        frame.style.inset = '0';
        frame.style.width = '100%';
        frame.style.height = '100%';
        frame.style.border = 'none';
        frame.style.opacity = '0';
        frame.style.transition = 'opacity 0.4s ease';
        frame.setAttribute('allow', 'fullscreen; autoplay; clipboard-write');
        container.appendChild(frame);

        requestAnimationFrame(() => {
            frame.style.opacity = '1';
        });

        setTimeout(() => { canvas.style.display = 'none'; }, 300);
    }

    canvas.addEventListener('mousedown', start);
    canvas.addEventListener('mousemove', move);
    canvas.addEventListener('mouseup', end);
    canvas.addEventListener('mouseleave', end);
    canvas.addEventListener('touchstart', start, { passive: false });
    canvas.addEventListener('touchmove', move, { passive: false });
    canvas.addEventListener('touchend', end, { passive: false });
})();
