const {app,BrowserWindow,ipcMain,safeStorage,shell}=require('electron');
const path=require('path'); const fs=require('fs'); const {createStore}=require('./store.cjs');
let store;
function keyFile(){return path.join(app.getPath('userData'),'api-keys.enc.json');}
function saveApiKey(provider,key){ let all={}; try{all=JSON.parse(fs.readFileSync(keyFile(),'utf8'));}catch{}
 const value=safeStorage.isEncryptionAvailable()?safeStorage.encryptString(key).toString('base64'):Buffer.from(key,'utf8').toString('base64');
 all[provider]={encrypted:safeStorage.isEncryptionAvailable(),value,at:new Date().toISOString()};
 fs.mkdirSync(path.dirname(keyFile()),{recursive:true}); fs.writeFileSync(keyFile(),JSON.stringify(all,null,2),'utf8'); return {ok:true}; }
function createWindow(){ const win=new BrowserWindow({width:1440,height:900,minWidth:900,minHeight:600,backgroundColor:'#0a0618',title:'CGNFlow Auto Gen',icon:path.join(__dirname,'..','build','icon.ico'),
 webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
 win.setMenuBarVisibility(false);
 win.webContents.setWindowOpenHandler(({url})=>{shell.openExternal(url); return {action:'deny'};});
 const dev=process.env.VITE_DEV_SERVER_URL;
 if(dev) win.loadURL(dev); else win.loadFile(path.join(__dirname,'..','dist','index.html')); }
app.whenReady().then(()=>{ store=createStore(path.join(app.getPath('userData'),'cgnflow-data.json'));
 ipcMain.handle('records',(_e,action,args)=>store.records(action,args));
 ipcMain.handle('save-api-key',(_e,provider,key)=>saveApiKey(provider,key));
 createWindow(); app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)createWindow();}); });
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
