const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('cgnDesktop',{records:(action,args)=>ipcRenderer.invoke('records',action,args),saveApiKey:(provider,key)=>ipcRenderer.invoke('save-api-key',provider,key)});
