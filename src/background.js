(() => {
    const background = document.querySelector('.morph-background');
    const canvas = background.querySelector('canvas');
    const toggle = document.querySelector('.motion-toggle');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let paused = reducedMotion.matches;
    let faded = false;
    let draw;
    let frame;
    let previousTime;
    let elapsed = 0;

    function createRenderer(gl) {
        const program = gl.createProgram();
        const noise = document.getElementById('snoise-function').textContent;
        function attach(type, id) {
            const shader = gl.createShader(type);
            const source = document.getElementById(id).textContent;
            gl.shaderSource(shader, 'precision highp float;\n' + noise + source);
            gl.compileShader(shader);
            if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
                throw new Error(gl.getShaderInfoLog(shader));
            }
            gl.attachShader(program, shader);
            gl.deleteShader(shader);
        }

        attach(gl.VERTEX_SHADER, 'vertex-shader');
        attach(gl.FRAGMENT_SHADER, 'fragment-shader');
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            throw new Error(gl.getProgramInfoLog(program));
        }
        gl.useProgram(program);

        // The vertex shader displaces a grid of UV coordinates into a curved plane.
        const segments = 100;
        const grid = [];
        const indices = [];
        for (let row = 0; row <= segments; row++) {
            for (let col = 0; col <= segments; col++) {
                grid.push(col / segments, row / segments);
                if (col === segments || row === segments) continue;
                const a = row * (segments + 1) + col;
                const b = a + segments + 1;
                indices.push(a, a + 1, b, b, a + 1, b + 1);
            }
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(grid), gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
        const uv = gl.getAttribLocation(program, 'uv');
        gl.enableVertexAttribArray(uv);
        gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 0, 0);

        const size = gl.getUniformLocation(program, 'u_size');
        const position = gl.getUniformLocation(program, 'u_randomisePosition');
        const color = gl.getUniformLocation(program, 'u_color1');
        const time = gl.getUniformLocation(program, 'u_time');
        const x = Math.random() * 32;
        const y = Math.random() * 32;

        return seconds => {
            const t = seconds * 0.45;
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.uniform2f(size, canvas.width, canvas.height);
            gl.uniform2f(position, t, t);
            gl.uniform1f(time, 2 * t);
            gl.uniform3f(color,
                192 + 64 * Math.cos((x*x - y*y) / 3000 + t),
                192 + 64 * Math.sin((x*x * Math.cos(t/4) + y*y * Math.sin(t/3)) / 3000),
                192 + 64 * Math.sin(5 * Math.sin(t/9) + ((x-10)**2 + (y-10)**2) / 110)
            );
            gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
        };
    }

    function animate(now) {
        if (previousTime !== undefined) elapsed += (now - previousTime) / 1000;
        previousTime = now;
        draw(elapsed);
        frame = requestAnimationFrame(animate);
    }

    function updatePlayback() {
        const playing = !paused && !document.hidden && !faded;
        background.classList.toggle('playing', playing);
        toggle.textContent = paused ? 'Play background' : 'Pause background';
        if (playing && draw && frame === undefined) {
            frame = requestAnimationFrame(animate);
        } else if ((!playing || !draw) && frame !== undefined) {
            cancelAnimationFrame(frame);
            previousTime = undefined;
            frame = undefined;
        }
    }

    function fadeOnScroll() {
        // Dim the backdrop as the text sections enter, then stop rendering once invisible.
        const offset = Math.max(0, window.scrollY);
        const opacity = Math.max(0, 1 - offset / 4000) / (1 + offset / 320);
        if (faded && !opacity) return;
        background.style.opacity = opacity;
        if (faded !== (opacity === 0)) {
            faded = opacity === 0;
            updatePlayback();
        }
    }

    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        draw?.(elapsed);
    }

    function initialize() {
        const gl = canvas.getContext('webgl', { alpha: false, depth: false });
        try {
            draw = gl && createRenderer(gl);
        } catch (error) {
            console.warn('Using CSS background', error);
            draw = null;
        }
        canvas.hidden = !draw;
        background.classList.toggle('fallback', !draw);
        resize();
        updatePlayback();
    }

    canvas.addEventListener('webglcontextlost', event => {
        event.preventDefault();
        draw = null;
        canvas.hidden = true;
        background.classList.add('fallback');
        updatePlayback();
    });
    canvas.addEventListener('webglcontextrestored', initialize);
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
        paused = !paused;
        updatePlayback();
    });
    reducedMotion.addEventListener('change', event => {
        paused = event.matches;
        updatePlayback();
    });
    document.addEventListener('visibilitychange', updatePlayback);
    window.addEventListener('scroll', fadeOnScroll, { passive: true });
    window.addEventListener('resize', resize);
    fadeOnScroll();
    initialize();
})();
