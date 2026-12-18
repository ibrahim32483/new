const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreDisplay = document.getElementById("score");
const message = document.getElementById("message");
const highScoreDisplay = document.getElementById("high-score");
const powerupStatus = document.getElementById("powerup-status");
const gameOverMenu = document.getElementById("game-over-menu");
const finalScore = document.getElementById("final-score");
const finalHighScore = document.getElementById("final-high-score");
const restartButton = document.getElementById("restart-button");
const themeToggle = document.getElementById("theme-toggle");
const themeIcon = document.getElementById("theme-icon");
const themeLabel = document.getElementById("theme-label");
const coinCount = document.getElementById("coin-count");
const shopCoinCount = document.getElementById("shop-coin-count");
const shopButton = document.getElementById("shop-button");
const skinShop = document.getElementById("skin-shop");
const closeShop = document.getElementById("close-shop");
const skinList = document.getElementById("skin-list");

function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const isDark = theme === "dark";
    themeIcon.textContent = isDark ? "☀️" : "🌙";
    themeLabel.textContent = isDark ? "Light" : "Dark";
    themeToggle.setAttribute(
        "aria-label",
        isDark ? "Switch to light mode" : "Switch to dark mode"
    );
}

const savedTheme = localStorage.getItem("sky-jumper-theme");
const initialTheme = savedTheme === "dark" || savedTheme === "light"
    ? savedTheme
    : (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

applyTheme(initialTheme);

themeToggle.addEventListener("click", function() {
    const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme);
    localStorage.setItem("sky-jumper-theme", nextTheme);
});

canvas.width = 350;
canvas.height = 550;

const gravity = 0.35;
const jumpStrength = -10;
const platforms = [];
const powerups = [];
const coins = [];
const keys = {
    left: false,
    right: false
};

const player = {
    x: 160,
    y: 460,
    width: 30,
    height: 30,
    speed: 4,
    vy: 0
};

let started = false;
let gameOver = false;
let score = 0;
let bestHeight = 0;
let shieldActive = false;
let doubleScoreUntil = 0;
let highScore = Number(localStorage.getItem("sky-jumper-highscore")) || 0;
let coinBalance = Number(localStorage.getItem("sky-jumper-coins")) || 0;

const skins = [
    { id: "yellow", name: "Classic", color: "#ffd43b", price: 0 },
    { id: "blue", name: "Sky", color: "#48d1ff", price: 15 },
    { id: "pink", name: "Neon", color: "#ff72c6", price: 25 },
    { id: "green", name: "Forest", color: "#55d68a", price: 40 }
];

const savedSkins = JSON.parse(localStorage.getItem("sky-jumper-unlocked-skins") || '["yellow"]');
let unlockedSkins = Array.isArray(savedSkins) ? savedSkins : ["yellow"];
let selectedSkin = localStorage.getItem("sky-jumper-selected-skin") || "yellow";

if (!unlockedSkins.includes(selectedSkin)) {
    selectedSkin = "yellow";
}

highScoreDisplay.textContent = `Best: ${highScore}`;

function updateCoinDisplay() {
    coinCount.textContent = coinBalance;
    shopCoinCount.textContent = coinBalance;
}

function getSelectedSkinColor() {
    return skins.find(skin => skin.id === selectedSkin)?.color || skins[0].color;
}

function renderShop() {
    skinList.innerHTML = "";
    for (const skin of skins) {
        const unlocked = unlockedSkins.includes(skin.id);
        const selected = selectedSkin === skin.id;
        const card = document.createElement("div");
        card.className = "skin-card";
        card.innerHTML = `
            <div class="skin-preview" style="background:${skin.color}"></div>
            <strong>${skin.name}</strong>
            <button type="button">${selected ? "Selected" : unlocked ? "Select" : `Buy · 🪙 ${skin.price}`}</button>
        `;
        const button = card.querySelector("button");
        button.disabled = selected;
        button.addEventListener("click", function() {
            if (!unlocked) {
                if (coinBalance < skin.price) {
                    button.textContent = "Not enough coins";
                    setTimeout(renderShop, 900);
                    return;
                }
                coinBalance -= skin.price;
                unlockedSkins.push(skin.id);
                localStorage.setItem("sky-jumper-coins", String(coinBalance));
                localStorage.setItem("sky-jumper-unlocked-skins", JSON.stringify(unlockedSkins));
            }
            selectedSkin = skin.id;
            localStorage.setItem("sky-jumper-selected-skin", selectedSkin);
            updateCoinDisplay();
            renderShop();
        });
        skinList.appendChild(card);
    }
}

updateCoinDisplay();
renderShop();

function addPlatform(y) {
    const platform = {
        x: Math.random() * (canvas.width - 80),
        y,
        width: 80,
        height: 12
    };
    platforms.push(platform);

    if (powerups.length < 5 && Math.random() < 0.18) {
        powerups.push({
            x: platform.x + platform.width / 2 - 11,
            y: platform.y - 28,
            width: 22,
            height: 22,
            type: Math.random() < 0.5 ? "shield" : "double"
        });
    }

    if (coins.length < 6 && Math.random() < 0.20) {
        coins.push({
            x: platform.x + platform.width / 2 - 9,
            y: platform.y - 24,
            width: 18,
            height: 18
        });
    }
}

for (let y = 500; y >= 50; y -= 90) {
    addPlatform(y);
}
platforms[0].x = 125;

function startGame() {
    if (gameOver) {
        player.x = 160;
        player.y = 460;
        player.vy = 0;
        platforms.length = 0;
        powerups.length = 0;
        coins.length = 0;
        for (let y = 500; y >= 50; y -= 90) {
            addPlatform(y);
        }
        platforms[0].x = 125;
        score = 0;
        bestHeight = 0;
        shieldActive = false;
        doubleScoreUntil = 0;
        powerupStatus.textContent = "No power-up";
        scoreDisplay.textContent = "Score: 0";
        gameOver = false;
        gameOverMenu.hidden = true;
    }

    started = true;
    player.vy = jumpStrength;
    message.textContent = "Use the arrow keys or A and D to move.";
}

function drawPlayer() {
    ctx.fillStyle = getSelectedSkinColor();
    ctx.fillRect(player.x, player.y, player.width, player.height);

    if (shieldActive) {
        ctx.strokeStyle = "#48d1ff";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(
            player.x + player.width / 2,
            player.y + player.height / 2,
            player.width * 0.75,
            0,
            Math.PI * 2
        );
        ctx.stroke();
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#55a630";
    for (const platform of platforms) {
        ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
    }

    for (const powerup of powerups) {
        ctx.fillStyle = powerup.type === "shield" ? "#48d1ff" : "#ff72c6";
        ctx.beginPath();
        ctx.arc(
            powerup.x + powerup.width / 2,
            powerup.y + powerup.height / 2,
            powerup.width / 2,
            0,
            Math.PI * 2
        );
        ctx.fill();
        ctx.fillStyle = "#263746";
        ctx.font = "bold 12px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(
            powerup.type === "shield" ? "S" : "2",
            powerup.x + powerup.width / 2,
            powerup.y + powerup.height / 2
        );
    }

    for (const coin of coins) {
        ctx.fillStyle = "#ffb800";
        ctx.beginPath();
        ctx.arc(
            coin.x + coin.width / 2,
            coin.y + coin.height / 2,
            coin.width / 2,
            0,
            Math.PI * 2
        );
        ctx.fill();
        ctx.strokeStyle = "#fff2a8";
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    drawPlayer();
}

function update() {
    if (!started || gameOver) {
        return;
    }

    if (keys.left) {
        player.x -= player.speed;
    }
    if (keys.right) {
        player.x += player.speed;
    }

    if (player.x + player.width < 0) {
        player.x = canvas.width;
    } else if (player.x > canvas.width) {
        player.x = -player.width;
    }

    const previousBottom = player.y + player.height;
    player.vy += gravity;
    player.y += player.vy;

    if (player.vy > 0) {
        for (const platform of platforms) {
            const landedOnPlatform =
                previousBottom <= platform.y &&
                player.y + player.height >= platform.y &&
                player.x + player.width > platform.x &&
                player.x < platform.x + platform.width;

            if (landedOnPlatform) {
                player.y = platform.y - player.height;
                player.vy = jumpStrength;
                break;
            }
        }
    }

    for (let i = powerups.length - 1; i >= 0; i--) {
        const powerup = powerups[i];
        const collected =
            player.x < powerup.x + powerup.width &&
            player.x + player.width > powerup.x &&
            player.y < powerup.y + powerup.height &&
            player.y + player.height > powerup.y;

        if (collected) {
            if (powerup.type === "shield") {
                shieldActive = true;
                powerupStatus.textContent = "Shield active";
            } else {
                doubleScoreUntil = Date.now() + 8000;
                powerupStatus.textContent = "Double points";
            }
            powerups.splice(i, 1);
        }
    }

    for (let i = coins.length - 1; i >= 0; i--) {
        const coin = coins[i];
        const collected =
            player.x < coin.x + coin.width &&
            player.x + player.width > coin.x &&
            player.y < coin.y + coin.height &&
            player.y + player.height > coin.y;

        if (collected) {
            coinBalance += 1;
            localStorage.setItem("sky-jumper-coins", String(coinBalance));
            updateCoinDisplay();
            coins.splice(i, 1);
        }
    }

    const scrollLine = canvas.height * 0.35;
    if (player.y < scrollLine) {
        const scrollAmount = scrollLine - player.y;
        player.y = scrollLine;
        const doubleScoreActive = Date.now() < doubleScoreUntil;
        score += scrollAmount * (doubleScoreActive ? 2 : 1);
        bestHeight += scrollAmount;

        for (const platform of platforms) {
            platform.y += scrollAmount;
        }
        for (const powerup of powerups) {
            powerup.y += scrollAmount;
        }
        for (const coin of coins) {
            coin.y += scrollAmount;
        }
    }

    if (Date.now() >= doubleScoreUntil && powerupStatus.textContent === "Double points") {
        powerupStatus.textContent = shieldActive ? "Shield active" : "No power-up";
    }

    const currentScore = Math.floor(score / 10);
    scoreDisplay.textContent = `Score: ${currentScore}`;

    if (player.y > canvas.height) {
        if (shieldActive) {
            shieldActive = false;
            player.y = 420;
            player.vy = jumpStrength;
            powerupStatus.textContent = "No power-up";
        } else {
            gameOver = true;
            if (currentScore > highScore) {
                highScore = currentScore;
                localStorage.setItem("sky-jumper-highscore", String(highScore));
            }
            highScoreDisplay.textContent = `Best: ${highScore}`;
            finalScore.textContent = `Score: ${currentScore}`;
            finalHighScore.textContent = `Best: ${highScore}`;
            message.textContent = "Game over. Press Space to play again.";
            gameOverMenu.hidden = false;
            return;
        }
    }

    for (let i = platforms.length - 1; i >= 0; i--) {
        if (platforms[i].y > canvas.height) {
            platforms.splice(i, 1);
        }
    }

    for (let i = powerups.length - 1; i >= 0; i--) {
        if (powerups[i].y > canvas.height) {
            powerups.splice(i, 1);
        }
    }

    for (let i = coins.length - 1; i >= 0; i--) {
        if (coins[i].y > canvas.height) {
            coins.splice(i, 1);
        }
    }

    while (platforms.length < 7) {
        const highestPlatform = Math.min(...platforms.map(platform => platform.y));
        addPlatform(highestPlatform - 80 - Math.random() * 25);
    }
}

function animate() {
    update();
    draw();
    requestAnimationFrame(animate);
}

document.addEventListener("keydown", function(event) {
    if (event.code === "Space") {
        event.preventDefault();
        if (!started || gameOver) {
            startGame();
        }
    }

    if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
        keys.left = true;
    }
    if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
        keys.right = true;
    }
});

document.addEventListener("keyup", function(event) {
    if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
        keys.left = false;
    }
    if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
        keys.right = false;
    }
});

restartButton.addEventListener("click", startGame);
shopButton.addEventListener("click", function() {
    renderShop();
    skinShop.hidden = false;
});
closeShop.addEventListener("click", function() {
    skinShop.hidden = true;
});
skinShop.addEventListener("click", function(event) {
    if (event.target === skinShop) {
        skinShop.hidden = true;
    }
});

draw();
animate();
