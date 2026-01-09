/* main.js — extracted from Landing_bw.html (module) */
import * as THREE from 'https://cdn.skypack.dev/three@0.136.0';

// Disable context menu
document.addEventListener('contextmenu', e => e.preventDefault());

// ==========================================
// --- HEAVY RGB LIQUID CURSOR LOGIC ---
// ==========================================
const cursorContainer = document.getElementById('cursor-system');
const dots = [];
const TOTAL_DOTS = 10; 

// Create Dots
for(let i=0; i<TOTAL_DOTS; i++) {
    const dot = document.createElement('div');
    dot.className = `cursor-blob c-${i}`;
    cursorContainer.appendChild(dot);
    dots.push({ el: dot, x: window.innerWidth/2, y: window.innerHeight/2 });
}

let mouse = { x: window.innerWidth/2, y: window.innerHeight/2 };

const updateMouse = (e) => {
    mouse.x = e.clientX || e.touches[0].clientX;
    mouse.y = e.clientY || e.touches[0].clientY;
}
document.addEventListener('mousemove', updateMouse);
document.addEventListener('touchmove', updateMouse, { passive: true });

setInterval(() => {
  if (window.outerWidth - window.innerWidth > 160 ||
      window.outerHeight - window.innerHeight > 160) {
    document.body.innerHTML = "DevTools detected.";
  }
}, 1000);

// Linear interpolation for smooth trailing
const lerp = (start, end, amt) => (1 - amt) * start + amt * end;

function animateCursor() {
    // Leader Follows Mouse closely
    dots[0].x = lerp(dots[0].x, mouse.x, 0.3);
    dots[0].y = lerp(dots[0].y, mouse.y, 0.3);
    dots[0].el.style.left = dots[0].x + 'px';
    dots[0].el.style.top = dots[0].y + 'px';

    // Followers trail behind with heavier easing for "heavy liquid" feel
    for(let i=1; i<dots.length; i++) {
        dots[i].x = lerp(dots[i].x, dots[i-1].x, 0.2);
        dots[i].y = lerp(dots[i].y, dots[i-1].y, 0.2);
        
        dots[i].el.style.left = dots[i].x + 'px';
        dots[i].el.style.top = dots[i].y + 'px';
    }
    requestAnimationFrame(animateCursor);
}
animateCursor();


// ==========================================
// --- 3D INTERACTIVE BACKGROUND (TOPOGRAPHY) ---
// ==========================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xffffff);
scene.fog = new THREE.FogExp2(0xffffff, 0.015);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 10, 20);
camera.lookAt(0,0,0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
container.appendChild(renderer.domElement);

// Core Sphere
const coreGroup = new THREE.Group();
const geoIso = new THREE.IcosahedronGeometry(3, 1);
const matWire = new THREE.MeshBasicMaterial({ color: 0x000000, wireframe: true, transparent: true, opacity: 0.1 });
coreGroup.add(new THREE.Mesh(geoIso, matWire));
const matPoints = new THREE.PointsMaterial({ size: 0.08, color: 0x000000, transparent: true, opacity: 0.4 });
coreGroup.add(new THREE.Points(geoIso, matPoints));
scene.add(coreGroup);
coreGroup.position.set(5, 4, 0);

// Floor Plane (Topography)
const planeGeo = new THREE.PlaneGeometry(100, 100, 50, 50);
planeGeo.rotateX(-Math.PI / 2);
const planeMat = new THREE.MeshBasicMaterial({ color: 0x111111, wireframe: true, transparent: true, opacity: 0.1 });
const topoPlane = new THREE.Mesh(planeGeo, planeMat);
topoPlane.position.y = -5;
scene.add(topoPlane);

const originalPositions = planeGeo.attributes.position.array.slice();
let time3D = 0;

const raycaster = new THREE.Raycaster();
const mouse3D = new THREE.Vector2(9999, 9999);
const planeNormal = new THREE.Vector3(0, 1, 0);
const planeConstant = 5; 
const groundPlane = new THREE.Plane(planeNormal, planeConstant);

document.addEventListener('mousemove', (e) => {
    mouse3D.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse3D.y = -(e.clientY / window.innerHeight) * 2 + 1;
});

function animate3D() {
    requestAnimationFrame(animate3D);
    time3D += 0.01;

    coreGroup.rotation.y += 0.005;
    coreGroup.position.y = 4 + Math.sin(time3D) * 0.5;

    raycaster.setFromCamera(mouse3D, camera);
    const intersectPoint = new THREE.Vector3();
    raycaster.ray.intersectPlane(groundPlane, intersectPoint);

    const positions = planeGeo.attributes.position.array;
    for(let i=0; i<positions.length; i+=3) {
        const x = originalPositions[i];
        const z = originalPositions[i+2];
        let yOffset = Math.sin(x * 0.2 + time3D) * 0.5 + Math.cos(z * 0.2 + time3D * 0.8) * 0.5;

        if (intersectPoint) {
            const dx = x - intersectPoint.x;
            const dz = z - intersectPoint.z;
            const dist = Math.sqrt(dx*dx + dz*dz);
            if (dist < 15) {
                const ripple = (1 - dist / 15);
                yOffset -= Math.sin(dist * 1.5 - time3D * 5) * ripple * 2;
            }
        }
        positions[i+1] = originalPositions[i+1] + yOffset;
    }
    planeGeo.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
}
animate3D();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// ==========================================
// --- 2D ICON SPHERE (Mobile Optimized) ---
// ==========================================
const iconStage = document.getElementById('icon-cloud-stage');
const iconData = [
    'fa-python', 'fa-react', 'fa-js', 'fa-html5', 'fa-css3-alt', 
    'fa-github', 'fa-figma', 'fa-pen-nib', 'fa-mobile-alt', 'fa-cube', 
    'fa-chart-line', 'fa-database', 'fa-leaf', 'fa-bolt', 'fa-server'
];

const icons = [];
const radius = window.innerWidth < 768 ? 110 : 150; 

for (let i = 0; i < iconData.length; i++) {
    const el = document.createElement('i');
    el.className = `fab ${iconData[i]} cloud-icon`;
    if(iconData[i].includes('pen') || iconData[i].includes('mobile') || iconData[i].includes('cube') || iconData[i].includes('chart') || iconData[i].includes('database') || iconData[i].includes('leaf') || iconData[i].includes('bolt') || iconData[i].includes('server')) {
        el.className = `fas ${iconData[i]} cloud-icon`;
    }
    iconStage.appendChild(el);
    
    const phi = Math.acos(-1 + (2 * i) / iconData.length);
    const theta = Math.sqrt(iconData.length * Math.PI) * phi;
    
    icons.push({
        el: el,
        x: radius * Math.cos(theta) * Math.sin(phi),
        y: radius * Math.sin(theta) * Math.sin(phi),
        z: radius * Math.cos(phi)
    });
}

let sphereTime = 0;

function animateSphere() {
    requestAnimationFrame(animateSphere);
    sphereTime += 0.005;

    const normMouseX = (mouse.x / window.innerWidth) * 2 - 1;
    const normMouseY = -(mouse.y / window.innerHeight) * 2 + 1;
    const rotX = sphereTime * 0.5 + (normMouseY * 0.5);
    const rotY = sphereTime * 0.5 + (normMouseX * 0.5);

    icons.forEach(icon => {
        let y = icon.y * Math.cos(rotX) - icon.z * Math.sin(rotX);
        let z = icon.y * Math.sin(rotX) + icon.z * Math.cos(rotX);
        let x = icon.x * Math.cos(rotY) + z * Math.sin(rotY);
        z = -icon.x * Math.sin(rotY) + z * Math.cos(rotY);

        const scale = 250 / (250 - z);
        const alpha = (z + radius) / (2 * radius);
        
        icon.el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
        icon.el.style.opacity = alpha + 0.2; 
        icon.el.style.zIndex = Math.floor(z);
    });
}
animateSphere();

// --- TERMINAL LOGIC ---
const termInput = document.getElementById('py-input');
const termOutput = document.getElementById('term-output');
const commands = {
    'help()': "cmds: projects(), whoami(), clear()",
    'projects()': "['Enigma Foods', 'xFected', 'Epic Gen']",
    'whoami()': "'Guest'",
    'clear()': 'CLEAR'
};

termInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
        const input = termInput.value.trim();
        termOutput.innerHTML += `<div><span class="prompt">>>></span> ${input}</div>`;
        let output = "";
        
        if (commands[input]) output = commands[input];
        else if (/^[0-9+\-*/().\s]+$/.test(input)) { try { output = eval(input); } catch { output = "Error"; } }
        else if (input.startsWith('print')) output = input.replace(/print\(["']|["']\)/g, "");
        else output = `NameError: '${input}' not defined`;

        if (output === 'CLEAR') termOutput.innerHTML = "";
        else termOutput.innerHTML += `<div style="color:#555">${output}</div>`;
        
        termOutput.scrollTop = termOutput.scrollHeight;
        termInput.value = '';
    }
});
document.querySelector('.terminal-window').addEventListener('click', () => termInput.focus());

// --- SIMPLE LOADER LOGIC (accessible) ---
window.addEventListener("load", () => {
    const loader = document.getElementById("site-loader");
    const fill = document.querySelector('.loader-bar-fill');
    const srText = document.querySelector('.loader-visually-hidden');
    const duration = 3000; // ms
    const start = performance.now();

    if (fill) {
        fill.setAttribute('role', 'progressbar');
        fill.setAttribute('aria-valuemin', '0');
        fill.setAttribute('aria-valuemax', '100');
        fill.setAttribute('aria-valuenow', '0');
    }

    function tick(now) {
        const elapsed = Math.min(now - start, duration);
        const pct = Math.round((elapsed / duration) * 100);

        if (fill) {
            fill.style.width = pct + '%';
            fill.setAttribute('aria-valuenow', String(pct));
        }
        if (srText) srText.textContent = `Loading ${pct}%`;

        if (elapsed < duration) requestAnimationFrame(tick);
        else {
            // finish
            if (loader) loader.classList.add('fade-out');
            document.body.classList.add('loaded');
            setTimeout(() => loader && loader.remove(), 800);
        }
    }

    requestAnimationFrame(tick);
});

// --- SMOOTH NAV SCROLLING ---
(function() {
  const nav = document.querySelector('nav');
  const links = document.querySelectorAll('nav a[href^="#"]');
  const ease = t => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t; // easeInOutQuad

  function smoothScrollTo(targetY, duration = 700) {
    const startY = window.scrollY || window.pageYOffset;
    const diff = targetY - startY;
    const startTime = performance.now();

    function step(now) {
      const time = Math.min(1, (now - startTime) / duration);
      const eased = ease(time);
      window.scrollTo(0, Math.round(startY + diff * eased));
      if (time < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  links.forEach(link => {
    link.addEventListener('click', function(e) {
      const href = this.getAttribute('href');
      if (!href || !href.startsWith('#')) return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      const navHeight = nav ? nav.offsetHeight + 12 : 12;
      const targetY = window.scrollY + target.getBoundingClientRect().top - navHeight;
      smoothScrollTo(targetY, 700);
      history.pushState(null, '', href);

      // accessibility: focus target after scrolling starts
      target.setAttribute('tabindex', '-1');
      target.focus({preventScroll: true});
    });
  });
})();
