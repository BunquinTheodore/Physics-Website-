// Canvas setup
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

// Physics constants and variables
let angle = 45;
let initialVelocity = 25;
let gravity = 9.8;

// Simulation state
let isLaunched = false;
let time = 0;
let projectile = { x: 0, y: 0, vx: 0, vy: 0 };
let trajectory = [];
let maxHeightReached = 0;
let totalRange = 0;
let totalTime = 0;
let animationId = null;

// Display options
let showVectors = true;
let showPrediction = true;
let showTarget = true;
let showGrid = false;

// Scale factor (pixels per meter)
const scale = 8;
const launchX = 50;
const launchY = canvas.height - 50;

// Target position
let targetX = 0;
let targetY = 0;

// UI Elements
const angleSlider = document.getElementById('angleSlider');
const velocitySlider = document.getElementById('velocitySlider');
const gravitySlider = document.getElementById('gravitySlider');
const angleValue = document.getElementById('angleValue');
const velocityValue = document.getElementById('velocityValue');
const gravityValue = document.getElementById('gravityValue');
const launchBtn = document.getElementById('launchBtn');
const resetBtn = document.getElementById('resetBtn');
const maxHeightEl = document.getElementById('maxHeight');
const rangeEl = document.getElementById('range');
const timeOfFlightEl = document.getElementById('timeOfFlight');
const currentTimeEl = document.getElementById('currentTime');

// Event listeners for sliders
angleSlider.addEventListener('input', (e) => {
    angle = parseFloat(e.target.value);
    angleValue.textContent = angle + '°';
    if (!isLaunched) {
        calculateTarget();
        draw();
    }
});

velocitySlider.addEventListener('input', (e) => {
    initialVelocity = parseFloat(e.target.value);
    velocityValue.textContent = initialVelocity + ' m/s';
    if (!isLaunched) {
        calculateTarget();
        draw();
    }
});

gravitySlider.addEventListener('input', (e) => {
    gravity = parseFloat(e.target.value);
    gravityValue.textContent = gravity + ' m/s²';
    if (!isLaunched) {
        calculateTarget();
        draw();
    }
});

// Event listeners for buttons
launchBtn.addEventListener('click', launch);
resetBtn.addEventListener('click', reset);

// Event listeners for checkboxes
document.getElementById('showVectors').addEventListener('change', (e) => {
    showVectors = e.target.checked;
    draw();
});

document.getElementById('showPrediction').addEventListener('change', (e) => {
    showPrediction = e.target.checked;
    draw();
});

document.getElementById('showTarget').addEventListener('change', (e) => {
    showTarget = e.target.checked;
    draw();
});

document.getElementById('showGrid').addEventListener('change', (e) => {
    showGrid = e.target.checked;
    draw();
});

// Calculate target position based on current parameters
function calculateTarget() {
    const angleRad = angle * Math.PI / 180;
    const vx = initialVelocity * Math.cos(angleRad);
    const vy = initialVelocity * Math.sin(angleRad);
    
    // Calculate range
    const timeToLand = (2 * vy) / gravity;
    const range = vx * timeToLand;
    
    targetX = launchX + range * scale;
    targetY = launchY;
}

// Launch the projectile
function launch() {
    if (isLaunched) return;
    
    isLaunched = true;
    time = 0;
    trajectory = [];
    maxHeightReached = 0;
    
    const angleRad = angle * Math.PI / 180;
    projectile.x = launchX;
    projectile.y = launchY;
    projectile.vx = initialVelocity * Math.cos(angleRad);
    projectile.vy = -initialVelocity * Math.sin(angleRad);
    
    launchBtn.disabled = true;
    animate();
}

// Reset the simulation
function reset() {
    isLaunched = false;
    time = 0;
    trajectory = [];
    maxHeightReached = 0;
    totalRange = 0;
    totalTime = 0;
    
    projectile.x = launchX;
    projectile.y = launchY;
    projectile.vx = 0;
    projectile.vy = 0;
    
    if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }
    
    launchBtn.disabled = false;
    updateMeasurements();
    calculateTarget();
    draw();
}

// Animation loop
function animate() {
    const dt = 0.016; // ~60 FPS
    time += dt;
    
    // Update projectile position
    projectile.x += projectile.vx * scale * dt;
    projectile.y += projectile.vy * scale * dt;
    projectile.vy += gravity * scale * dt;
    
    // Store trajectory point
    trajectory.push({ x: projectile.x, y: projectile.y });
    
    // Calculate metrics
    const heightInMeters = (launchY - projectile.y) / scale;
    if (heightInMeters > maxHeightReached) {
        maxHeightReached = heightInMeters;
    }
    
    totalRange = (projectile.x - launchX) / scale;
    totalTime = time;
    
    updateMeasurements();
    draw();
    
    // Check if projectile has landed
    if (projectile.y >= launchY) {
        projectile.y = launchY;
        isLaunched = false;
        launchBtn.disabled = false;
        
        // Check if target was hit
        checkTargetHit();
        return;
    }
    
    animationId = requestAnimationFrame(animate);
}

// Check if the target was hit
function checkTargetHit() {
    const distance = Math.abs(projectile.x - targetX);
    if (distance < 20) {
        // Success! Show celebration
        setTimeout(() => {
            ctx.save();
            ctx.font = 'bold 48px Arial';
            ctx.fillStyle = '#FFD700';
            ctx.strokeStyle = '#FF6B6B';
            ctx.lineWidth = 3;
            ctx.textAlign = 'center';
            ctx.strokeText('🎯 TARGET HIT! 🎯', canvas.width / 2, canvas.height / 2);
            ctx.fillText('🎯 TARGET HIT! 🎯', canvas.width / 2, canvas.height / 2);
            ctx.restore();
        }, 50);
    }
}

// Update measurement displays
function updateMeasurements() {
    maxHeightEl.textContent = maxHeightReached.toFixed(2) + ' m';
    rangeEl.textContent = totalRange.toFixed(2) + ' m';
    timeOfFlightEl.textContent = totalTime.toFixed(2) + ' s';
    currentTimeEl.textContent = time.toFixed(2) + ' s';
}

// Draw everything
function draw() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid if enabled
    if (showGrid) {
        drawGrid();
    }
    
    // Draw ground line
    ctx.strokeStyle = '#2E7D32';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, launchY);
    ctx.lineTo(canvas.width, launchY);
    ctx.stroke();
    
    // Draw launch platform
    ctx.fillStyle = '#8D6E63';
    ctx.fillRect(launchX - 15, launchY, 30, 10);
    
    // Draw target if enabled and not launched
    if (showTarget && targetX > 0 && targetX < canvas.width) {
        drawTarget(targetX, targetY);
    }
    
    // Draw prediction path if enabled and not launched
    if (showPrediction && !isLaunched) {
        drawPredictionPath();
    }
    
    // Draw trajectory
    if (trajectory.length > 1) {
        ctx.strokeStyle = '#4ECDC4';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(trajectory[0].x, trajectory[0].y);
        for (let i = 1; i < trajectory.length; i++) {
            ctx.lineTo(trajectory[i].x, trajectory[i].y);
        }
        ctx.stroke();
        
        // Draw trajectory dots
        ctx.fillStyle = '#4ECDC4';
        for (let i = 0; i < trajectory.length; i += 5) {
            ctx.beginPath();
            ctx.arc(trajectory[i].x, trajectory[i].y, 2, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    // Draw projectile
    const projX = isLaunched ? projectile.x : launchX;
    const projY = isLaunched ? projectile.y : launchY;
    
    // Projectile shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.ellipse(projX, launchY + 5, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Projectile body
    ctx.fillStyle = '#FF6B6B';
    ctx.strokeStyle = '#C92A2A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(projX, projY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Projectile highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.arc(projX - 3, projY - 3, 3, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw velocity vectors if enabled
    if (showVectors && (isLaunched || angle > 0)) {
        drawVelocityVectors(projX, projY);
    }
    
    // Draw angle arc
    if (!isLaunched) {
        drawAngleArc();
    }
}

// Draw grid
function drawGrid() {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
    ctx.lineWidth = 1;
    
    // Vertical lines (every 50 pixels)
    for (let x = 0; x < canvas.width; x += 50) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }
    
    // Horizontal lines
    for (let y = 0; y < canvas.height; y += 50) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }
}

// Draw target
function drawTarget(x, y) {
    const size = 30;
    
    // Target base
    ctx.fillStyle = '#F44336';
    ctx.beginPath();
    ctx.arc(x, y - size / 2, size / 2, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(x, y - size / 2, size / 3, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#F44336';
    ctx.beginPath();
    ctx.arc(x, y - size / 2, size / 6, 0, Math.PI * 2);
    ctx.fill();
    
    // Target pole
    ctx.strokeStyle = '#8D6E63';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x, y);
    ctx.stroke();
}

// Draw prediction path
function drawPredictionPath() {
    const angleRad = angle * Math.PI / 180;
    const vx = initialVelocity * Math.cos(angleRad);
    const vy = initialVelocity * Math.sin(angleRad);
    
    ctx.strokeStyle = '#FFE66D';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(launchX, launchY);
    
    let t = 0;
    const dt = 0.05;
    while (t < 10) {
        const x = launchX + vx * t * scale;
        const y = launchY - (vy * t - 0.5 * gravity * t * t) * scale;
        
        if (y >= launchY) break;
        
        ctx.lineTo(x, y);
        t += dt;
    }
    
    ctx.stroke();
    ctx.setLineDash([]);
}

// Draw velocity vectors
function drawVelocityVectors(x, y) {
    if (!isLaunched) {
        // Show initial velocity vector
        const angleRad = angle * Math.PI / 180;
        const vx = initialVelocity * Math.cos(angleRad);
        const vy = initialVelocity * Math.sin(angleRad);
        
        const vectorScale = 3;
        const endX = x + vx * vectorScale;
        const endY = y - vy * vectorScale;
        
        drawArrow(x, y, endX, endY, '#FF6B6B', 'V₀');
    } else {
        // Show current velocity components
        const vx = projectile.vx / scale;
        const vy = projectile.vy / scale;
        
        const vectorScale = 3;
        
        // Horizontal component
        const endXh = x + vx * vectorScale;
        drawArrow(x, y, endXh, y, '#4CAF50', 'Vₓ');
        
        // Vertical component
        const endYv = y + vy * vectorScale;
        drawArrow(x, y, x, endYv, '#2196F3', 'Vᵧ');
        
        // Resultant velocity
        const endX = x + vx * vectorScale;
        const endY = y + vy * vectorScale;
        drawArrow(x, y, endX, endY, '#FF6B6B', 'V');
    }
}

// Draw an arrow
function drawArrow(x1, y1, x2, y2, color, label) {
    const headLength = 10;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    
    // Arrow line
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    
    // Arrow head
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(
        x2 - headLength * Math.cos(angle - Math.PI / 6),
        y2 - headLength * Math.sin(angle - Math.PI / 6)
    );
    ctx.lineTo(
        x2 - headLength * Math.cos(angle + Math.PI / 6),
        y2 - headLength * Math.sin(angle + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fill();
    
    // Label
    if (label) {
        ctx.font = 'bold 14px Arial';
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.fillText(label, x2 + 15, y2 - 10);
    }
}

// Draw angle arc
function drawAngleArc() {
    const radius = 40;
    const angleRad = angle * Math.PI / 180;
    
    ctx.strokeStyle = '#667eea';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(launchX, launchY, radius, -angleRad, 0);
    ctx.stroke();
    
    // Angle label
    ctx.fillStyle = '#667eea';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    const labelX = launchX + radius * 1.5 * Math.cos(-angleRad / 2);
    const labelY = launchY + radius * 1.5 * Math.sin(-angleRad / 2);
    ctx.fillText(angle + '°', labelX, labelY);
}

// Initialize
calculateTarget();
updateMeasurements();
draw();
