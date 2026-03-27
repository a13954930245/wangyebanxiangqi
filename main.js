const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');

// 保持对window对象的全局引用，如果不这么做的话，当JavaScript对象被
// 垃圾回收的时候，window窗口将会自动关闭
let mainWindow;

function createWindow() {
    // 创建浏览器窗口
    mainWindow = new BrowserWindow({
        width: 900,
        height: 700,
        minWidth: 800,
        minHeight: 600,
        icon: path.join(__dirname, 'icon.png'),
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
            enableRemoteModule: true
        },
        title: '中国象棋',
        show: false // 先不显示，等加载完成后再显示
    });

    // 加载应用的 index.html
    mainWindow.loadFile('index.html');

    // 开发工具 - 开发时可以使用
    // mainWindow.webContents.openDevTools();

    // 当 window 被关闭，这个事件会被触发
    mainWindow.on('closed', () => {
        // 取消引用 window 对象，如果你的应用支持多窗口的话，
        // 通常会把多个 window 对象存放在一个数组里面，
        // 与此同时，你应该删除相应的元素
        mainWindow = null;
    });

    // 窗口加载完成后显示
    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

    // 创建菜单
    createMenu();
}

// 创建应用菜单
function createMenu() {
    const template = [
        {
            label: '游戏',
            submenu: [
                {
                    label: '新游戏',
                    accelerator: 'CmdOrCtrl+N',
                    click: () => {
                        mainWindow.webContents.executeJavaScript('play.init(play.depth, play.nowMap)');
                    }
                },
                {
                    label: '悔棋',
                    accelerator: 'CmdOrCtrl+Z',
                    click: () => {
                        mainWindow.webContents.executeJavaScript('play.regret()');
                    }
                },
                { type: 'separator' },
                {
                    label: '退出',
                    accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
                    click: () => {
                        app.quit();
                    }
                }
            ]
        },
        {
            label: '难度',
            submenu: [
                {
                    label: '菜鸟水平',
                    type: 'radio',
                    click: () => {
                        mainWindow.webContents.executeJavaScript('play.depth = 2');
                    }
                },
                {
                    label: '中级水平',
                    type: 'radio',
                    checked: true,
                    click: () => {
                        mainWindow.webContents.executeJavaScript('play.depth = 3');
                    }
                },
                {
                    label: '高手水平',
                    type: 'radio',
                    click: () => {
                        mainWindow.webContents.executeJavaScript('play.depth = 4');
                    }
                }
            ]
        },
        {
            label: '帮助',
            submenu: [
                {
                    label: '关于',
                    click: () => {
                        const { dialog } = require('electron');
                        dialog.showMessageBox(mainWindow, {
                            type: 'info',
                            title: '关于',
                            message: '中国象棋',
                            detail: '基于HTML5的中国象棋游戏\n使用Electron打包成桌面应用'
                        });
                    }
                }
            ]
        }
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
}

// Electron 会在初始化后并准备
// 创建浏览器窗口时，调用这个函数
// 部分 API 在 ready 事件触发后才能使用
app.on('ready', createWindow);

// 当全部窗口关闭时退出
app.on('window-all-closed', () => {
    // 在 macOS 上，除非用户用 Cmd + Q 确定地退出，
    // 否则绝大部分应用及其菜单栏会保持激活
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    // 在macOS上，当单击dock图标并且没有其他窗口打开时，
    // 通常在应用程序中重新创建一个窗口
    if (mainWindow === null) {
        createWindow();
    }
});
