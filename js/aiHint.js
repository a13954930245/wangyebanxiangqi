/*! AI提示功能模块 */

var AIHint = AIHint || {};

// AI提示配置
AIHint.config = {
    maxResponseTime: 2000,    // 最大响应时间2秒
    hintDuration: 2000,       // 提示显示时间2秒
    enabled: true,            // 默认启用
    autoExecute: true         // 自动执行走棋
};

// AI提示状态
AIHint.state = {
    hintCount: 0,             // 提示使用次数
    successCount: 0,          // 成功次数
    lastHint: null,           // 最后一次提示
    isShowingHint: false,     // 是否正在显示提示
    isProcessing: false       // 是否正在处理中
};

// 初始化AI提示功能
AIHint.init = function() {
    // 从本地存储加载统计信息
    AIHint.loadStats();
    
    // 绑定按钮事件
    AIHint.bindEvents();
    
    // 更新UI显示
    AIHint.updateUI();
    
    console.log('AI提示功能已初始化');
};

// 绑定事件
AIHint.bindEvents = function() {
    var btn = com.get('aiHintBtn');
    if (btn) {
        btn.addEventListener('click', AIHint.onHintClick);
    }
    
    // 监听设置变化
    var settingCheckbox = document.querySelector('input[name="aiHint"]');
    if (settingCheckbox) {
        settingCheckbox.addEventListener('change', function(e) {
            AIHint.config.enabled = e.target.checked;
            AIHint.updateButtonState();
        });
    }
};

// 加载统计数据
AIHint.loadStats = function() {
    try {
        var stats = localStorage.getItem('aiHintStats');
        if (stats) {
            stats = JSON.parse(stats);
            AIHint.state.hintCount = stats.hintCount || 0;
            AIHint.state.successCount = stats.successCount || 0;
        }
    } catch (e) {
        console.log('加载AI提示统计失败:', e);
    }
};

// 保存统计数据
AIHint.saveStats = function() {
    try {
        var stats = {
            hintCount: AIHint.state.hintCount,
            successCount: AIHint.state.successCount,
            lastUsed: new Date().toISOString()
        };
        localStorage.setItem('aiHintStats', JSON.stringify(stats));
    } catch (e) {
        console.log('保存AI提示统计失败:', e);
    }
};

// 点击AI提示按钮
AIHint.onHintClick = function() {
    if (!AIHint.canUseHint()) {
        return;
    }
    
    // 检查是否是玩家回合
    if (!play.isPlay || play.my !== 1) {
        alert('请等待您的回合！');
        return;
    }
    
    // 开始计算提示
    AIHint.calculateHint();
};

// 检查是否可以使用提示
AIHint.canUseHint = function() {
    if (!AIHint.config.enabled) {
        alert('AI提示功能已禁用，请在设置中启用');
        return false;
    }
    
    if (AIHint.state.isProcessing) {
        return false;
    }
    
    return true;
};

// 计算AI提示
AIHint.calculateHint = function() {
    var startTime = Date.now();
    AIHint.state.isProcessing = true;
    
    // 显示计算中状态
    AIHint.showCalculating();
    
    // 使用setTimeout让UI有时间更新
    setTimeout(function() {
        try {
            // 调用AI算法计算最佳走法
            var hint = AIHint.getBestMove();
            
            if (!hint) {
                AIHint.hideCalculating();
                AIHint.state.isProcessing = false;
                alert('无法计算提示，请稍后再试');
                return;
            }
            
            var elapsed = Date.now() - startTime;
            console.log('AI提示计算完成，用时:', elapsed, 'ms');
            
            // 保存提示
            AIHint.state.lastHint = hint;
            AIHint.state.hintCount++;
            AIHint.state.successCount++;
            AIHint.saveStats();
            
            // 显示提示并自动执行
            AIHint.showHintAndExecute(hint);
            
        } catch (e) {
            console.error('AI提示计算失败:', e);
            AIHint.hideCalculating();
            AIHint.state.isProcessing = false;
            alert('计算提示时出错，请重试');
        }
    }, 50);
};

// 获取最佳走法（复用现有AI算法）
AIHint.getBestMove = function() {
    // 使用现有的AI算法
    var currentDepth = play.depth || 3;
    
    // 临时设置搜索深度（为了快速响应）
    var searchDepth = Math.min(currentDepth, 3);
    
    // 调用AI算法
    AI.treeDepth = searchDepth;
    AI.number = 0;
    AI.setHistoryTable.lenght = 0;
    
    var val = AI.getAlphaBeta(-99999, 99999, searchDepth, com.arr2Clone(play.map), play.my);
    
    if (!val || val.value === -8888) {
        // 如果深度搜索失败，尝试浅层搜索
        searchDepth = 2;
        AI.treeDepth = searchDepth;
        val = AI.getAlphaBeta(-99999, 99999, searchDepth, com.arr2Clone(play.map), play.my);
    }
    
    if (val && val.value !== -8888 && val.key) {
        var man = play.mans[val.key];
        return {
            key: val.key,
            fromX: man.x,
            fromY: man.y,
            toX: val.x,
            toY: val.y,
            value: val.value,
            man: man
        };
    }
    
    return null;
};

// 显示计算中状态
AIHint.showCalculating = function() {
    var btn = com.get('aiHintBtn');
    if (btn) {
        btn.value = '  思考中...  ';
        btn.disabled = true;
    }
};

// 隐藏计算中状态
AIHint.hideCalculating = function() {
    AIHint.updateButtonState();
};

// 显示提示并自动执行
AIHint.showHintAndExecute = function(hint) {
    AIHint.state.isShowingHint = true;
    
    // 高亮起始位置
    AIHint.highlightPosition(hint.fromX, hint.fromY, 'start');
    
    // 高亮目标位置
    AIHint.highlightPosition(hint.toX, hint.toY, 'end');
    
    // 显示提示文字
    AIHint.showHintText(hint);
    
    // 更新统计显示
    AIHint.updateUI();
    
    // 延迟后自动执行走棋
    setTimeout(function() {
        AIHint.executeHint(hint);
        AIHint.clearHintDisplay();
        AIHint.state.isProcessing = false;
        AIHint.updateButtonState();
    }, 1500); // 1.5秒后自动执行，让玩家看到提示
};

// 高亮位置
AIHint.highlightPosition = function(x, y, type) {
    // 创建高亮效果
    var highlight = document.createElement('div');
    highlight.className = 'hint_highlight';
    highlight.id = 'hint_' + type + '_' + x + '_' + y;
    
    // 计算位置（相对于棋盘）
    var canvasRect = com.canvas.getBoundingClientRect();
    var posX = com.spaceX * x + com.pointStartX + canvasRect.left;
    var posY = com.spaceY * y + com.pointStartY + canvasRect.top;
    
    highlight.style.cssText = [
        'position: fixed;',
        'left:' + (posX - 5) + 'px;',
        'top:' + (posY - 5) + 'px;',
        'width:' + (com.spaceX + 10) + 'px;',
        'height:' + (com.spaceY + 10) + 'px;',
        'border: 4px solid ' + (type === 'start' ? '#4CAF50' : '#FF8A00') + ';',
        'border-radius: 50%;',
        'pointer-events: none;',
        'z-index: 100;',
        'animation: hintPulse 0.8s ease-in-out infinite;'
    ].join('');
    
    document.body.appendChild(highlight);
};

// 显示提示文字
AIHint.showHintText = function(hint) {
    var text = document.createElement('div');
    text.className = 'hint_text';
    text.id = 'hint_text';
    
    var moveText = com.createMove(com.arr2Clone(play.map), hint.fromX, hint.fromY, hint.toX, hint.toY);
    text.textContent = 'AI建议: ' + moveText + ' (自动执行...)';
    
    // 计算显示位置
    var canvasRect = com.canvas.getBoundingClientRect();
    var posX = canvasRect.left + canvasRect.width / 2 - 80;
    var posY = canvasRect.top + 20;
    
    text.style.cssText = [
        'position: fixed;',
        'left:' + posX + 'px;',
        'top:' + posY + 'px;',
        'background: rgba(76, 175, 80, 0.95);',
        'color: #fff;',
        'padding: 10px 20px;',
        'border-radius: 5px;',
        'font-size: 14px;',
        'font-weight: bold;',
        'pointer-events: none;',
        'z-index: 101;',
        'box-shadow: 0 2px 8px rgba(0,0,0,0.3);'
    ].join('');
    
    document.body.appendChild(text);
};

// 执行提示的走法 - 修复版
AIHint.executeHint = function(hint) {
    if (!hint || !play.isPlay || play.my !== 1) {
        console.log('无法执行：游戏状态不正确');
        return;
    }
    
    var key = hint.key;
    var man = play.mans[key];
    
    if (!man || man.my !== 1) {
        console.log('无法执行：棋子不存在或不是己方棋子');
        return;
    }
    
    // 获取棋子的所有合法着点
    var possibleMoves = man.bl(play.map);
    
    // 检查目标位置是否在合法着点中
    var isValidMove = false;
    for (var i = 0; i < possibleMoves.length; i++) {
        if (possibleMoves[i][0] === hint.toX && possibleMoves[i][1] === hint.toY) {
            isValidMove = true;
            break;
        }
    }
    
    if (!isValidMove) {
        console.log('无法执行：目标位置不是合法着点', hint);
        return;
    }
    
    // 直接执行走棋，不依赖clickMan/clickPoint
    var targetKey = play.map[hint.toY][hint.toX];
    var oldX = man.x;
    var oldY = man.y;
    
    // 如果有目标棋子，吃掉它
    if (targetKey && play.mans[targetKey]) {
        play.mans[targetKey].isShow = false;
    }
    
    // 更新地图
    delete play.map[oldY][oldX];
    play.map[hint.toY][hint.toX] = key;
    
    // 更新棋子位置
    man.x = hint.toX;
    man.y = hint.toY;
    man.alpha = 1;
    
    // 记录走法
    var pace = oldX + "" + oldY;
    play.pace.push(pace + hint.toX + hint.toY);
    
    // 显示移动效果
    com.showPane(oldX, oldY, hint.toX, hint.toY);
    com.pane.isShow = false;
    com.dot.dots = [];
    
    // 刷新显示
    com.show();
    
    // 播放音效
    var audio = com.get("clickAudio");
    if (audio) audio.play();
    
    // 检查是否胜利
    if (targetKey === "j0") {
        play.showWin(-1);
        return;
    }
    if (targetKey === "J0") {
        play.showWin(1);
        return;
    }
    
    // 检测长将
    play.isFoul = play.checkFoul();
    
    console.log('AI提示走法已自动执行:', hint.key, '从', oldX, oldY, '到', hint.toX, hint.toY);
    
    // 轮到AI下棋
    setTimeout(play.AIPlay, 500);
};

// 清除提示显示
AIHint.clearHintDisplay = function() {
    // 清除所有提示元素
    var elements = document.querySelectorAll('.hint_highlight, .hint_text');
    elements.forEach(function(el) {
        if (el.parentNode) {
            el.parentNode.removeChild(el);
        }
    });
    AIHint.state.isShowingHint = false;
};

// 更新按钮状态
AIHint.updateButtonState = function() {
    var btn = com.get('aiHintBtn');
    if (!btn) return;
    
    if (!AIHint.config.enabled) {
        btn.value = '  AI提示(已禁用)  ';
        btn.disabled = true;
    } else if (AIHint.state.isProcessing) {
        btn.value = '  思考中...  ';
        btn.disabled = true;
    } else {
        btn.value = '  AI提示  ';
        btn.disabled = false;
    }
};

// 更新UI显示
AIHint.updateUI = function() {
    AIHint.updateButtonState();
    
    var countEl = com.get('hintCount');
    if (countEl) {
        var successRate = AIHint.state.hintCount > 0 
            ? Math.round((AIHint.state.successCount / AIHint.state.hintCount) * 100) 
            : 0;
        countEl.textContent = '提示次数: ' + AIHint.state.hintCount + ' (成功率: ' + successRate + '%)';
    }
    
    // 更新状态文字
    var textEl = com.get('cooldownText');
    if (textEl) {
        if (AIHint.state.isProcessing) {
            textEl.textContent = 'AI思考中...';
        } else {
            textEl.textContent = 'AI提示就绪';
        }
    }
};

// 重置统计
AIHint.resetStats = function() {
    AIHint.state.hintCount = 0;
    AIHint.state.successCount = 0;
    AIHint.saveStats();
    AIHint.updateUI();
};

// 页面加载完成后初始化
if (window.addEventListener) {
    window.addEventListener('load', function() {
        // 延迟初始化，确保其他模块已加载
        setTimeout(AIHint.init, 100);
    });
}
