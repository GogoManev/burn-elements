export default defineBackground(() => {
  const action = browser.action ?? browser.browserAction;
  let storageQueue = Promise.resolve();

  async function setBurnMode(tabId: number, active: boolean){
    const message = {type: "setBurnMode", active};
    const response = await browser.tabs.sendMessage(tabId, message).catch(() => undefined);
    if (response?.active !== active){
      if (browser.runtime.getManifest().manifest_version === 3){
        await browser.scripting.executeScript({target: {tabId}, files: ["/content-scripts/content.js"]});
      }else{
        await browser.tabs.executeScript(tabId, {file: "content-scripts/content.js"});
      }
      const injectedResponse = await browser.tabs.sendMessage(tabId, message);
      if (injectedResponse?.active !== active){
        throw new Error("Burning mode did not update");
      }
    }
    await action.setBadgeBackgroundColor({tabId, color: "#00ff2f"}).catch(() =>{});
    await action.setBadgeText({tabId, text: active ? "ON" : ""}).catch(() =>{});
  }

  function queueStorage(operation: () => Promise<void>){
    const queued = storageQueue.then(operation);
    storageQueue = queued.catch(() =>{});
    return queued;
  }

  async function rememberBurn(storageKey: string, selector: string){
    const saved = (await browser.storage.local.get(storageKey))[storageKey];
    const selectors = Array.isArray(saved) ? saved : [];
    if (!selectors.includes(selector)){
      await browser.storage.local.set({[storageKey]: [...selectors, selector]});
    }
  }

  browser.runtime.onMessage.addListener((message, _sender, sendResponse) =>{
    let operation: Promise<void>;
    if (message?.type === "setBurnMode"){
      operation = setBurnMode(message.tabId, message.active);
    }else if (message?.type === "rememberBurn"){
      operation = queueStorage(() => rememberBurn(message.storageKey, message.selector));
    }else if (message?.type === "restoreAllElements"){
      operation = queueStorage(() => browser.storage.local.clear());
    }else{
      return;
    }
    void operation.then(() => sendResponse(true), () => sendResponse(false));
    return true;
  });

  browser.tabs.onUpdated.addListener((tabId, info) => {
    if (info.status === "loading"){
      void action.setBadgeText({tabId, text: ""});
    }
  });
});
