const canvas = document.getElementById('gameCanvas')
const ctx = canvas.getContext('2d')

const player = {
    x: 100,                     // starting x and y
    y: 100,
    size: 20,                   // size of pixel square
    speed: 4,                   // pixels moving per frame
    dx: 4,                      // current horizontal velocity
    dy: 0,                      // current vertical velocity
    color: '#65a45fff'        // player colour
}

let trail = []

// grid setup to track exact owned territory squares
const GRID_SIZE = 20
const rows = canvas.height / GRID_SIZE
const cols = canvas.width / GRID_SIZE
let grid = Array(rows).fill().map(() => Array(cols).fill(false))

// starting base
for (let r = 5; r < 8; r++) {
    for (let c = 5; c < 8; c++) {
        grid[r][c] = true
    }
}

// track if player was outside on previous frame
let wasOutside = false

// if pos inside home grid tile
function isInsideBase(x, y) {
    const r = Math.floor(y / GRID_SIZE)
    const c = Math.floor(x / GRID_SIZE)
    if (r >= 0 && r < rows && c >= 0 && c < cols) {
        return grid[r][c]
    }
    return false
}

function gameLoop(){
    // clearing canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // draw every exact owned tile on the grid
    ctx.fillStyle = '#bce5b8ff'
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            if (grid[r][c]) {
                ctx.fillRect(c * GRID_SIZE, r * GRID_SIZE, GRID_SIZE, GRID_SIZE)
            }
        }
    }

    // current pos
    const playerCenter = {
        x: player.x + player.size / 2,
        y: player.y + player.size / 2
    }

    const currentlyInside = isInsideBase(playerCenter.x, playerCenter.y)

    // calc trail if outside home
    if(!currentlyInside){
        trail.push({x: playerCenter.x, y: playerCenter.y})
        wasOutside = true
    }else{
        // if returned home after being outside, fill enclosed area exactly
        if (wasOutside && trail.length > 0) {
            captureExactArea()
            trail = []
            wasOutside = false
        } else {
            trail = []
        }
    }

    // move player by adding 'velocity' to the position
    player.x += player.dx;
    player.y += player.dy;

    // self collision = death thing, skipping last 10 so you dont instantly die
    if (trail.length > 10) {
        for (let i = 0; i < trail.length - 10; i++) {
            const point = trail[i]
            if (player.x < point.x && player.x + player.size > point.x && 
                player.y < point.y && player.y + player.size > point.y) {
                alert('Game Over! You hit your own trail!')
                resetGame()
                return
            }
        }
    }

    // draw trail behind player
    if (trail.length > 0) {
        ctx.beginPath()
        ctx.moveTo(trail[0].x, trail[0].y)
        
        for (let i = 1; i < trail.length; i++) {
            ctx.lineTo(trail[i].x, trail[i].y)
        }
        
        ctx.strokeStyle = '#bce5b8ff'
        ctx.lineWidth = player.size
        ctx.lineCap = 'square'      // trail ka edge
        ctx.stroke()
    }

    // draw the player head
    ctx.fillStyle = player.color
    ctx.fillRect(player.x, player.y, player.size, player.size)

    requestAnimationFrame(gameLoop)
}

// capture exact enclosed tiles using flood fill calculation
function captureExactArea() {
    // turn trail points into owned grid tiles first
    trail.forEach(point => {
        const r = Math.floor(point.y / GRID_SIZE)
        const c = Math.floor(point.x / GRID_SIZE)
        if (r >= 0 && r < rows && c >= 0 && c < cols) {
            grid[r][c] = true
        }
    })

    // flood fill from the map edges to find what is NOT enclosed
    let visited = Array(rows).fill().map(() => Array(cols).fill(false))
    let queue = []

    // push all outer borders into queue
    for (let r = 0; r < rows; r++) {
        if (!grid[r][0]) { queue.push({r, c: 0}); visited[r][0] = true }
        if (!grid[r][cols-1]) { queue.push({r, c: cols-1}); visited[r][cols-1] = true }
    }
    for (let c = 0; c < cols; c++) {
        if (!grid[0][c]) { queue.push({r: 0, c}); visited[0][c] = true }
        if (!grid[rows-1][c]) { queue.push({r: rows-1, c}); visited[rows-1][c] = true }
    }

    // standard flood fill loop setup
    while (queue.length > 0) {
        const curr = queue.shift()
        const neighbors = [
            {r: curr.r-1, c: curr.c}, {r: curr.r+1, c: curr.c},
            {r: curr.r, c: curr.c-1}, {r: curr.r, c: curr.c+1}
        ]

        neighbors.forEach(n => {
            if (n.r >= 0 && n.r < rows && n.c >= 0 && n.c < cols) {
                if (!grid[n.r][n.c] && !visited[n.r][n.c]) {
                    visited[n.r][n.c] = true
                    queue.push(n)
                }
            }
        })
    }

    // any square that could not be reached from the outside edge is captured
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            if (!visited[r][c]) {
                grid[r][c] = true
            }
        }
    }
}

// clear board
function resetGame() {
    player.x = 100
    player.y = 100
    player.dx = player.speed
    player.dy = 0
    trail = [] // Clear out the old array completely
    
    // reset map grid base
    grid = Array(rows).fill().map(() => Array(cols).fill(false))
    for (let r = 5; r < 8; r++) {
        for (let c = 5; c < 8; c++) {
            grid[r][c] = true
        }
    }
    
    gameLoop() // Restart engine loop
}

// arrow direction
window.addEventListener('keydown', (e) => {
    switch(e.key) {
        case 'ArrowUp':
            if (player.dy === 0) {
                player.dx = 0;
                player.dy = -player.speed;
            }
            break;
        case 'ArrowDown':
            if (player.dy === 0) {
                player.dx = 0;
                player.dy = player.speed;
            }
            break;
        case 'ArrowLeft':
            if (player.dx === 0) {
                player.dx = -player.speed;
                player.dy = 0;
            }
            break;
        case 'ArrowRight':
            if (player.dx === 0) {
                player.dx = player.speed;
                player.dy = 0;
            }
            break;
    }
});

// start the game
gameLoop();