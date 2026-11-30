export default defineBackground(() => {
  const action = browser.action ?? browser.browserAction;
  void action.setPopup({popup: ""});

  action.onClicked.addListener(async (tab) => {
    if (tab.id === undefined){
      return;
    }
    try{
      let response;
      try{
        response = await browser.tabs.sendMessage(tab.id, {type: "toggle"});
      }catch{
        if (browser.runtime.getManifest().manifest_version === 3){
          await browser.scripting.executeScript({target: {tabId: tab.id}, files: ["/content-scripts/content.js"]});
        }else{
          await browser.tabs.executeScript(tab.id, {file: "content-scripts/content.js"});
        }
        response = await browser.tabs.sendMessage(tab.id, {type: "toggle"});
      }
      await action.setBadgeBackgroundColor({tabId: tab.id, color: "#ff6a00"});
      await action.setBadgeText({tabId: tab.id, text: response?.active ? "ON" : ""});
    }catch{
      await action.setBadgeBackgroundColor({tabId: tab.id, color: "#b3261e"});
      await action.setBadgeText({tabId: tab.id, text: "!"});
    }
  });

  browser.tabs.onUpdated.addListener((tabId, info) => {
    if (info.status === "loading"){
      void action.setBadgeText({tabId, text: ""});
    }
  });
});
