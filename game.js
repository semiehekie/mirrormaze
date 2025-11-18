
const GRID_SIZE = 8;
let currentLevel = 1;
let gameBoard = null;
let laserSource = null;
let goal = null;
let mirrors = [];
let obstacles = [];
let placedMirrors = [];

const levels = [
    {
        laser: { x: 0, y: 3, direction: 'right' },
        goal: { x: 7, y: 3 },
        availableMirrors: ['/', '\\', '/', '\\'],
        obstacles: []
    },
    {
        laser: { x: 0, y: 2, direction: 'right' },
        goal: { x: 7, y: 5 },
        availableMirrors: ['/', '\\', '/', '\\'],
        obstacles: [{ x: 3, y: 3 }, { x: 4, y: 3 }]
    },
    {
        laser: { x: 0, y: 7, direction: 'up' },
        goal: { x: 7, y: 0 },
        availableMirrors: ['/', '\\', '/', '\\', '/'],
        obstacles: [{ x: 3, y: 3 }, { x: 4, y: 3 }, { x: 3, y: 4 }, { x: 4, y: 4 }]
    },
    {
        laser: { x: 0, y: 0, direction: 'right' },
        goal: { x: 0, y: 7 },
        availableMirrors: ['/', '\\', '/', '\\', '/', '\\'],
        obstacles: [{ x: 2, y: 2 }, { x: 5, y: 5 }, { x: 4, y: 1 }]
    }
];

function initGame() {
    gameBoard = document.getElementById('game-board');
    createGrid();
    loadLevel(currentLevel);
    
    document.getElementById('reset-btn').addEventListener('click', resetLevel);
    document.getElementById('next-btn').addEventListener('click', nextLevel);
}

function createGrid() {
    const cellSize = 100 / GRID_SIZE;
    for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.style.left = `${x * cellSize}%`;
            cell.style.top = `${y * cellSize}%`;
            cell.style.width = `${cellSize}%`;
            cell.style.height = `${cellSize}%`;
            cell.dataset.x = x;
            cell.dataset.y = y;
            gameBoard.appendChild(cell);
        }
    }
}

function loadLevel(levelNum) {
    document.getElementById('level').textContent = levelNum;
    document.getElementById('win-message').style.display = 'none';
    document.getElementById('next-btn').style.display = 'none';
    
    clearBoard();
    
    const level = levels[levelNum - 1];
    laserSource = level.laser;
    goal = level.goal;
    obstacles = level.obstacles;
    
    createLaserSource();
    createGoal();
    createObstacles();
    createMirrorInventory(level.availableMirrors);
    
    simulateLaser();
}

function clearBoard() {
    const elements = gameBoard.querySelectorAll('.laser-source, .goal, .mirror, .obstacle, .laser-beam');
    elements.forEach(el => el.remove());
    placedMirrors = [];
}

function createLaserSource() {
    const element = createElement('laser-source', laserSource.x, laserSource.y);
    element.textContent = getDirectionArrow(laserSource.direction);
}

function createGoal() {
    const element = createElement('goal', goal.x, goal.y);
    element.textContent = '🎯';
}

function createObstacles() {
    obstacles.forEach(obs => {
        createElement('obstacle', obs.x, obs.y);
    });
}

function createMirrorInventory(mirrorTypes) {
    const inventory = document.getElementById('mirror-inventory');
    inventory.innerHTML = '';
    
    mirrorTypes.forEach((type, index) => {
        const mirror = document.createElement('div');
        mirror.className = 'inventory-mirror';
        mirror.textContent = type;
        mirror.dataset.type = type;
        mirror.dataset.id = `inv-${index}`;
        
        makeDraggable(mirror, true);
        inventory.appendChild(mirror);
    });
}

function createElement(className, x, y) {
    const cellSize = 100 / GRID_SIZE;
    const element = document.createElement('div');
    element.className = className;
    element.style.left = `${x * cellSize}%`;
    element.style.top = `${y * cellSize}%`;
    element.style.width = `${cellSize}%`;
    element.style.height = `${cellSize}%`;
    element.dataset.x = x;
    element.dataset.y = y;
    gameBoard.appendChild(element);
    return element;
}

function makeDraggable(element, isInventory) {
    let isDragging = false;
    let startX, startY;
    let clone = null;
    
    const onStart = (e) => {
        isDragging = true;
        element.classList.add('dragging');
        
        const touch = e.type === 'touchstart' ? e.touches[0] : e;
        startX = touch.clientX;
        startY = touch.clientY;
        
        if (isInventory) {
            clone = element.cloneNode(true);
            clone.style.position = 'fixed';
            clone.style.zIndex = '1000';
            clone.style.pointerEvents = 'none';
            document.body.appendChild(clone);
            updateClonePosition(touch.clientX, touch.clientY);
        }
        
        e.preventDefault();
    };
    
    const onMove = (e) => {
        if (!isDragging) return;
        
        const touch = e.type === 'touchmove' ? e.touches[0] : e;
        
        if (isInventory && clone) {
            updateClonePosition(touch.clientX, touch.clientY);
        } else {
            const rect = gameBoard.getBoundingClientRect();
            const x = ((touch.clientX - rect.left) / rect.width) * GRID_SIZE;
            const y = ((touch.clientY - rect.top) / rect.height) * GRID_SIZE;
            
            const gridX = Math.floor(x);
            const gridY = Math.floor(y);
            
            if (gridX >= 0 && gridX < GRID_SIZE && gridY >= 0 && gridY < GRID_SIZE) {
                const cellSize = 100 / GRID_SIZE;
                element.style.left = `${gridX * cellSize}%`;
                element.style.top = `${gridY * cellSize}%`;
                element.dataset.x = gridX;
                element.dataset.y = gridY;
            }
        }
        
        e.preventDefault();
    };
    
    const onEnd = (e) => {
        if (!isDragging) return;
        isDragging = false;
        element.classList.remove('dragging');
        
        const touch = e.type === 'touchend' ? e.changedTouches[0] : e;
        
        if (isInventory && clone) {
            const rect = gameBoard.getBoundingClientRect();
            const x = ((touch.clientX - rect.left) / rect.width) * GRID_SIZE;
            const y = ((touch.clientY - rect.top) / rect.height) * GRID_SIZE;
            
            const gridX = Math.floor(x);
            const gridY = Math.floor(y);
            
            if (gridX >= 0 && gridX < GRID_SIZE && gridY >= 0 && gridY < GRID_SIZE) {
                if (canPlaceMirror(gridX, gridY)) {
                    const mirror = createElement('mirror', gridX, gridY);
                    mirror.textContent = element.dataset.type;
                    mirror.dataset.type = element.dataset.type;
                    makeDraggable(mirror, false);
                    placedMirrors.push({ x: gridX, y: gridY, type: element.dataset.type });
                    element.remove();
                    simulateLaser();
                }
            }
            
            clone.remove();
            clone = null;
        } else {
            simulateLaser();
        }
        
        e.preventDefault();
    };
    
    const updateClonePosition = (x, y) => {
        if (clone) {
            clone.style.left = `${x - 30}px`;
            clone.style.top = `${y - 30}px`;
        }
    };
    
    element.addEventListener('mousedown', onStart);
    element.addEventListener('touchstart', onStart, { passive: false });
    
    document.addEventListener('mousemove', onMove);
    document.addEventListener('touchmove', onMove, { passive: false });
    
    document.addEventListener('mouseup', onEnd);
    document.addEventListener('touchend', onEnd, { passive: false });
}

function canPlaceMirror(x, y) {
    if (x === laserSource.x && y === laserSource.y) return false;
    if (x === goal.x && y === goal.y) return false;
    if (obstacles.some(obs => obs.x === x && obs.y === y)) return false;
    if (placedMirrors.some(m => m.x === x && m.y === y)) return false;
    return true;
}

function simulateLaser() {
    const beams = gameBoard.querySelectorAll('.laser-beam');
    beams.forEach(beam => beam.remove());
    
    const goalElement = gameBoard.querySelector('.goal');
    if (goalElement) {
        goalElement.classList.remove('hit');
    }
    
    let x = laserSource.x;
    let y = laserSource.y;
    let direction = laserSource.direction;
    let steps = 0;
    const maxSteps = 100;
    
    while (steps < maxSteps) {
        const prevX = x;
        const prevY = y;
        
        const move = getNextPosition(x, y, direction);
        x = move.x;
        y = move.y;
        
        if (x < 0 || x >= GRID_SIZE || y < 0 || y >= GRID_SIZE) break;
        
        drawLaserBeam(prevX, prevY, x, y);
        
        if (x === goal.x && y === goal.y) {
            if (goalElement) {
                goalElement.classList.add('hit');
            }
            setTimeout(() => {
                document.getElementById('win-message').style.display = 'block';
                document.getElementById('next-btn').style.display = 'inline-block';
            }, 500);
            break;
        }
        
        if (obstacles.some(obs => obs.x === x && obs.y === y)) break;
        
        const mirror = placedMirrors.find(m => m.x === x && m.y === y);
        if (mirror) {
            direction = reflectLaser(direction, mirror.type);
        }
        
        steps++;
    }
}

function getNextPosition(x, y, direction) {
    switch (direction) {
        case 'right': return { x: x + 1, y };
        case 'left': return { x: x - 1, y };
        case 'up': return { x, y: y - 1 };
        case 'down': return { x, y: y + 1 };
    }
}

function reflectLaser(direction, mirrorType) {
    const reflections = {
        '/': { right: 'up', up: 'right', down: 'left', left: 'down' },
        '\\': { right: 'down', down: 'right', up: 'left', left: 'up' }
    };
    return reflections[mirrorType][direction];
}

function drawLaserBeam(x1, y1, x2, y2) {
    const cellSize = gameBoard.offsetWidth / GRID_SIZE;
    const beam = document.createElement('div');
    beam.className = 'laser-beam';
    
    const centerX1 = (x1 + 0.5) * cellSize;
    const centerY1 = (y1 + 0.5) * cellSize;
    const centerX2 = (x2 + 0.5) * cellSize;
    const centerY2 = (y2 + 0.5) * cellSize;
    
    const length = Math.sqrt(Math.pow(centerX2 - centerX1, 2) + Math.pow(centerY2 - centerY1, 2));
    const angle = Math.atan2(centerY2 - centerY1, centerX2 - centerX1) * 180 / Math.PI;
    
    beam.style.width = `${length}px`;
    beam.style.height = '3px';
    beam.style.left = `${centerX1}px`;
    beam.style.top = `${centerY1}px`;
    beam.style.transform = `rotate(${angle}deg)`;
    beam.style.transformOrigin = '0 50%';
    
    gameBoard.appendChild(beam);
}

function getDirectionArrow(direction) {
    const arrows = { right: '→', left: '←', up: '↑', down: '↓' };
    return arrows[direction];
}

function resetLevel() {
    loadLevel(currentLevel);
}

function nextLevel() {
    if (currentLevel < levels.length) {
        currentLevel++;
        loadLevel(currentLevel);
    } else {
        alert('Gefeliciteerd! Je hebt alle levels gehaald! 🎉');
        currentLevel = 1;
        loadLevel(currentLevel);
    }
}

window.addEventListener('load', initGame);
