const { app, BrowserWindow, shell } = require("electron");

function createWindow() {
  const window = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 980,
    minHeight: 680,
    backgroundColor: "#09090b",
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });
  window.loadURL(process.env.ZIZA_LINK_URL || "https://zizalink.vercel.app");
  window.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url);
    return { action: "deny" };
  });
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
