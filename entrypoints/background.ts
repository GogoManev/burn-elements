export default defineBackground(() => {
  void browser.action.setPopup({popup: ""});

  browser.action.onClicked.addListener(async (tab) => {
    if (tab.id === undefined){
      return;
    }
    try{
      const response = await browser.tabs.sendMessage(tab.id, {type: "toggle"});
      await browser.action.setBadgeBackgroundColor({tabId: tab.id, color: "#ff6a00"});
      await browser.action.setBadgeText({tabId: tab.id, text: response?.active ? "ON" : ""});
    }catch{
      await browser.action.setBadgeText({tabId: tab.id, text: ""});
    }
  });

  browser.tabs.onUpdated.addListener((tabId, info) => {
    if (info.status === "loading"){
      void browser.action.setBadgeText({tabId, text: ""});
    }
  });
});
