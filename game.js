const createInitialGameState = () => ({
    money: 10,
    lastUpdate: Date.now(),
    ventures: [
        { id: 'lemonade', name: 'Manual Data Entry', count: 1, profit: 1, baseCost: 10, costGrowth: 1.07, baseSpeed: 1500, timer: 0, managerHired: false, managerCost: 100, speedMultiplier: 1, milestones: [ { count: 25, unlocked: false, type: 'speed', multiplier: 2 }, { count: 50, unlocked: false, type: 'speed', multiplier: 2 }, { count: 100, unlocked: false, type: 'speed', multiplier: 2 }, { count: 200, unlocked: false, type: 'speed', multiplier: 2 } ] },
        { id: 'newspaper', name: 'Synergy Consulting', count: 0, profit: 25, baseCost: 250, costGrowth: 1.15, baseSpeed: 3000, timer: 0, managerHired: false, managerCost: 2500, speedMultiplier: 1, milestones: [ { count: 25, unlocked: false, type: 'speed', multiplier: 2 }, { count: 50, unlocked: false, type: 'speed', multiplier: 2 }, { count: 100, unlocked: false, type: 'speed', multiplier: 2 }, { count: 200, unlocked: false, type: 'speed', multiplier: 2 } ] },
        { id: 'carwash', name: 'Q4 Deliverables', count: 0, profit: 180, baseCost: 5000, costGrowth: 1.12, baseSpeed: 6000, timer: 0, managerHired: false, managerCost: 50000, speedMultiplier: 1, milestones: [ { count: 25, unlocked: false, type: 'speed', multiplier: 2 }, { count: 50, unlocked: false, type: 'speed', multiplier: 2 }, { count: 100, unlocked: false, type: 'speed', multiplier: 2 }, { count: 200, unlocked: false, type: 'speed', multiplier: 2 } ] },
        { id: 'pizza', name: 'Blockchain Solutions', count: 0, profit: 950, baseCost: 80000, costGrowth: 1.10, baseSpeed: 12000, timer: 0, managerHired: false, managerCost: 1000000, speedMultiplier: 1, milestones: [ { count: 25, unlocked: false, type: 'speed', multiplier: 2 }, { count: 50, unlocked: false, type: 'speed', multiplier: 2 }, { count: 100, unlocked: false, type: 'speed', multiplier: 2 }, { count: 200, unlocked: false, type: 'speed', multiplier: 2 } ] }
    ],
    upgrades: {
        profit: { name: "Market Analysis", level: 0, baseCost: 50000, costMultiplier: 10, effectPerLevel: 0.10 },
        speed: { name: "Workflow Software", level: 0, baseCost: 75000, costMultiplier: 12, effectPerLevel: 0.05 }
    }
});

document.addEventListener('DOMContentLoaded', () => {
    let gameState;
    let prestigeState;
    let isMuted = false;
    
    const PRESTIGE_REQUIREMENT = 10e12;
    const PRESTIGE_BONUS_PER_POINT = 0.50;

    const moneyDisplay = document.getElementById('money-display');
    const ventureTableBody = document.getElementById('venture-table-body');
    const upgradeTableBody = document.getElementById('upgrade-table-body');
    const prestigeInfo = document.getElementById('prestige-info');
    const prestigeButton = document.getElementById('prestige-button');
    const muteButton = document.getElementById('mute-button');
    const saveButton = document.getElementById('save-button');
    const resetButton = document.getElementById('reset-button');
    const offlineModal = document.getElementById('offline-modal');
    const offlineEarningsDisplay = document.getElementById('offline-earnings');
    const closeModalButton = document.getElementById('close-modal-button');

    const synth = new Tone.Synth().toDestination();
    const metalSynth = new Tone.MetalSynth({ harmonicity: 12, modulationIndex: 32, resonance: 4000, octaves: 1.5 }).toDestination();

    function playSound(soundType) {
        if (isMuted || Tone.context.state !== 'running') return;
        const now = Tone.now();
        if (soundType === 'buy') synth.triggerAttackRelease("C4", "8n", now);
        if (soundType === 'earn') metalSynth.triggerAttackRelease("C6", "16n", now, 0.3);
        if (soundType === 'milestone') synth.triggerAttackRelease("G5", "4n", now);
        if (soundType === 'upgrade') synth.triggerAttackRelease("E5", "4n", now);
    }

    function formatNumber(num) {
        if (num < 1000) return num.toFixed(2);
        const suffixes = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc'];
        const i = Math.floor(Math.log10(num) / 3);
        const shortNum = (num / Math.pow(1000, i)).toFixed(2);
        return shortNum + suffixes[i];
    }

    function checkMilestones(venture, rowElement) {
        venture.milestones.forEach(milestone => {
            if (!milestone.unlocked && venture.count >= milestone.count) {
                milestone.unlocked = true;
                if (milestone.type === 'speed') venture.speedMultiplier *= milestone.multiplier;
                playSound('milestone');
                rowElement.classList.add('flash-success');
            }
        });
    }

    function calculatePrestigePoints() {
        if (gameState.money < PRESTIGE_REQUIREMENT) return 0;
        return Math.floor(10 * Math.pow(gameState.money / PRESTIGE_REQUIREMENT, 0.5));
    }

    function doPrestige() {
        const pointsToGain = calculatePrestigePoints();
        if (pointsToGain > 0) {
            prestigeState.synergyPoints += pointsToGain;
            gameState = createInitialGameState();
            saveGame();
            renderAll();
        }
    }

    function saveGame() {
        gameState.lastUpdate = Date.now();
        localStorage.setItem('q4_gameState', JSON.stringify(gameState));
        localStorage.setItem('q4_prestigeState', JSON.stringify(prestigeState));
    }

    function loadGame() {
        const savedGame = localStorage.getItem('q4_gameState');
        const savedPrestige = localStorage.getItem('q4_prestigeState');
        if (savedGame && savedPrestige) {
            gameState = JSON.parse(savedGame);
            prestigeState = JSON.parse(savedPrestige);
            const timeOffline = (Date.now() - gameState.lastUpdate) / 1000;
            if (timeOffline > 10) {
                let offlineEarnings = 0;
                const prestigeMultiplier = 1 + (prestigeState.synergyPoints * PRESTIGE_BONUS_PER_POINT);
                const globalProfitMultiplier = (1 + (gameState.upgrades.profit.level * gameState.upgrades.profit.effectPerLevel)) * prestigeMultiplier;
                const globalSpeedMultiplier = 1 + (gameState.upgrades.speed.level * gameState.upgrades.speed.effectPerLevel);
                
                gameState.ventures.forEach(v => {
                    if (v.managerHired && v.count > 0) {
                        const currentSpeed = v.baseSpeed / v.speedMultiplier / globalSpeedMultiplier;
                        const incomePerSecond = (v.count * v.profit * globalProfitMultiplier) / (currentSpeed / 1000);
                        offlineEarnings += incomePerSecond * timeOffline;
                    }
                });
                if (offlineEarnings > 0) {
                    gameState.money += offlineEarnings;
                    offlineEarningsDisplay.textContent = `$${formatNumber(offlineEarnings)}`;
                    offlineModal.style.display = 'flex';
                }
            }
        } else {
            gameState = createInitialGameState();
            prestigeState = { synergyPoints: 0 };
        }
    }

    function resetSave() {
        if (window.confirm("Are you sure you want to completely erase all saved data? This cannot be undone.")) {
            localStorage.removeItem('q4_gameState');
            localStorage.removeItem('q4_prestigeState');
            location.reload();
        }
    }

    function renderAll() {
        let ventureHtml = '';
        gameState.ventures.forEach(v => {
            const cost = v.baseCost * Math.pow(v.costGrowth, v.count);
            const currentSpeed = v.baseSpeed / v.speedMultiplier;
            ventureHtml += `<tr id="venture-${v.id}"><td class="font-semibold text-gray-700">${v.name}</td><td class="count-cell text-lg font-bold">${v.count}</td><td class="profit-cell text-green-600 font-semibold">$${formatNumber(v.profit)}</td><td><div class="progress-bar-container" id="run-${v.id}"><div class="progress-bar"></div><div class="progress-bar-text">Run Cycle</div></div></td><td class="timer-cell font-mono">${(currentSpeed / 1000).toFixed(2)}s</td><td class="manager-cell" id="hire-${v.id}">Hire: $${formatNumber(v.managerCost)}</td><td><div class="buy-button" id="buy-${v.id}"><span class="font-bold">Cost: $${formatNumber(cost)}</span></div></td></tr>`;
        });
        ventureTableBody.innerHTML = ventureHtml;

        let upgradeHtml = '';
        for (const key in gameState.upgrades) {
            const u = gameState.upgrades[key];
            const cost = u.baseCost * Math.pow(u.costMultiplier, u.level);
            const currentEffect = (u.effectPerLevel * u.level * 100).toFixed(0);
            const nextEffect = (u.effectPerLevel * (u.level + 1) * 100).toFixed(0);
            upgradeHtml += `<tr id="upgrade-${key}"><td class="font-semibold text-gray-700">${u.name}</td><td class="effect-cell text-blue-600 font-semibold">+${currentEffect}%</td><td class="next-effect-cell text-blue-600 font-semibold">+${nextEffect}%</td><td><div class="buy-button" id="buy-upgrade-${key}"><span class="font-bold">Cost: $${formatNumber(cost)}</span></div></td></tr>`;
        }
        upgradeTableBody.innerHTML = upgradeHtml;
        addEventListeners();
    }

    function updateUI() {
        moneyDisplay.textContent = `$${formatNumber(gameState.money)}`;
        const bonus = prestigeState.synergyPoints * PRESTIGE_BONUS_PER_POINT * 100;
        prestigeInfo.innerHTML = `<h3 class="text-lg font-bold text-amber-500">${prestigeState.synergyPoints} Synergy Points</h3><p class="text-xs text-gray-500">Total Profit Bonus: +${bonus.toFixed(0)}%</p>`;
        if (gameState.money >= PRESTIGE_REQUIREMENT) {
            const pointsToGain = calculatePrestigePoints();
            prestigeButton.classList.remove('disabled');
            prestigeButton.textContent = `Liquidate for +${pointsToGain} Synergy Points`;
        } else {
            prestigeButton.classList.add('disabled');
            prestigeButton.textContent = `Requires ${formatNumber(PRESTIGE_REQUIREMENT)} to Liquidate`;
        }
        const globalSpeedMultiplier = 1 + (gameState.upgrades.speed.level * gameState.upgrades.speed.effectPerLevel);
        gameState.ventures.forEach(v => {
            const ventureRow = document.getElementById(`venture-${v.id}`);
            if (!ventureRow) return;
            ventureRow.querySelector('.count-cell').textContent = v.count;
            const currentSpeed = v.baseSpeed / v.speedMultiplier / globalSpeedMultiplier;
            ventureRow.querySelector('.timer-cell').textContent = `${(currentSpeed / 1000).toFixed(2)}s`;
            if (v.speedMultiplier > 1 || globalSpeedMultiplier > 1) ventureRow.querySelector('.timer-cell').classList.add('boosted');
            const progressBar = ventureRow.querySelector('.progress-bar');
            if (v.timer > 0) {
                const progressPercentage = ((currentSpeed - v.timer) / currentSpeed) * 100;
                progressBar.style.width = `${progressPercentage}%`;
            } else {
                progressBar.style.width = '0%';
            }
            const managerCell = ventureRow.querySelector('.manager-cell');
            if (v.managerHired) { managerCell.textContent = 'AUTOMATED'; managerCell.classList.add('unlocked'); }
            else { if (gameState.money >= v.managerCost) { managerCell.style.cursor = 'pointer'; managerCell.style.backgroundColor = '#dcfce7'; } else { managerCell.style.cursor = 'default'; managerCell.style.backgroundColor = 'transparent'; } }
            const cost = v.baseCost * Math.pow(v.costGrowth, v.count);
            const buyButton = ventureRow.querySelector('.buy-button');
            buyButton.querySelector('span').textContent = `Cost: $${formatNumber(cost)}`;
            if (gameState.money >= cost) buyButton.classList.remove('disabled'); else buyButton.classList.add('disabled');
        });
        for (const key in gameState.upgrades) {
            const u = gameState.upgrades[key];
            const cost = u.baseCost * Math.pow(u.costMultiplier, u.level);
            const buyButton = document.getElementById(`buy-upgrade-${key}`);
            if (buyButton) {
                buyButton.querySelector('span').textContent = `Cost: $${formatNumber(cost)}`;
                if (gameState.money >= cost) buyButton.classList.remove('disabled'); else buyButton.classList.add('disabled');
            }
        }
    }

    function addEventListeners() {
        gameState.ventures.forEach(v => {
            const row = document.getElementById(`venture-${v.id}`);
            document.getElementById(`buy-${v.id}`).addEventListener('click', () => {
                const cost = v.baseCost * Math.pow(v.costGrowth, v.count);
                if (gameState.money >= cost) {
                    gameState.money -= cost;
                    v.count++;
                    playSound('buy');
                    checkMilestones(v, row);
                }
            });
            document.getElementById(`run-${v.id}`).addEventListener('click', () => {
                const globalSpeedMultiplier = 1 + (gameState.upgrades.speed.level * gameState.upgrades.speed.effectPerLevel);
                const currentSpeed = v.baseSpeed / v.speedMultiplier / globalSpeedMultiplier;
                if (v.count > 0 && v.timer === 0) v.timer = currentSpeed;
            });
            document.getElementById(`hire-${v.id}`).addEventListener('click', () => {
                if (!v.managerHired && gameState.money >= v.managerCost) {
                    gameState.money -= v.managerCost;
                    v.managerHired = true;
                    playSound('upgrade');
                    row.classList.add('flash-success');
                }
            });
        });
        for (const key in gameState.upgrades) {
            document.getElementById(`buy-upgrade-${key}`).addEventListener('click', () => {
                const u = gameState.upgrades[key];
                const cost = u.baseCost * Math.pow(u.costMultiplier, u.level);
                if (gameState.money >= cost) {
                    gameState.money -= cost;
                    u.level++;
                    playSound('upgrade');
                    renderAll();
                }
            });
        }
    }

    function gameLoop() {
        const now = Date.now();
        const delta = now - gameState.lastUpdate;
        gameState.lastUpdate = now;
        const prestigeMultiplier = 1 + (prestigeState.synergyPoints * PRESTIGE_BONUS_PER_POINT);
        const globalProfitMultiplier = (1 + (gameState.upgrades.profit.level * gameState.upgrades.profit.effectPerLevel)) * prestigeMultiplier;
        const globalSpeedMultiplier = 1 + (gameState.upgrades.speed.level * gameState.upgrades.speed.effectPerLevel);
        let moneyEarnedThisTick = 0;
        gameState.ventures.forEach(v => {
            const currentSpeed = v.baseSpeed / v.speedMultiplier / globalSpeedMultiplier; 
            if (v.managerHired && v.count > 0 && v.timer === 0) v.timer = currentSpeed;
            if (v.timer > 0) {
                v.timer -= delta;
                if (v.timer <= 0) {
                    v.timer = 0;
                    const profit = v.count * v.profit * globalProfitMultiplier;
                    gameState.money += profit;
                    moneyEarnedThisTick += profit;
                }
            }
        });
        if (moneyEarnedThisTick > 1000) playSound('earn');
        updateUI();
    }

    function initialize() {
        loadGame();
        renderAll();
        setInterval(gameLoop, 100);
        setInterval(saveGame, 5000);
        muteButton.addEventListener('click', () => {
            isMuted = !isMuted;
            muteButton.textContent = isMuted ? 'Unmute' : 'Mute';
            if (!isMuted && Tone.context.state !== 'running') Tone.start();
        });
        saveButton.addEventListener('click', () => {
             saveGame();
             alert('Game Saved!');
        });
        resetButton.addEventListener('click', resetSave);
        prestigeButton.addEventListener('click', () => {
            if (gameState.money >= PRESTIGE_REQUIREMENT) {
                if (window.confirm("Are you sure you want to liquidate all assets? This will reset your progress in exchange for Synergy Points.")) {
                    doPrestige();
                }
            }
        });
        closeModalButton.addEventListener('click', () => offlineModal.style.display = 'none');
    }
    initialize();
});
