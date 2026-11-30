export default defineContentScript({
  matches: ["<all_urls>"],
  main(){
    const storageKey = location.hostname;
    let selectors: string[] = [];
    let active = false;
    let hovered: HTMLElement | null = null;
    const hideStyle = document.createElement("style");
    const cursorStyle = document.createElement("style");
    const box = document.createElement("div");
    const hint = document.createElement("div");
    box.setAttribute("data-burn-ui", "");
    hint.setAttribute("data-burn-ui", "");
    hint.textContent = "Select an element to remove. Click the extension icon to exit.";
    Object.assign(box.style, {
      position: "fixed",
      zIndex: "2147483647",
      pointerEvents: "none",
      display: "none",
      boxSizing: "border-box",
      outline: "2px solid #ff6a00",
      background: "rgba(255,106,0,.12)",
    });
    Object.assign(hint.style, {
      position: "fixed",
      zIndex: "2147483647",
      top: "12px",
      right: "12px",
      padding: "10px 14px",
      background: "#222",
      color: "#fff",
      font: "14px sans-serif",
      borderRadius: "6px",
      pointerEvents: "none",
      display: "none",
    });
    cursorStyle.textContent = "*{cursor:crosshair!important}";
    document.documentElement.append(hideStyle, box, hint);

    function applyHidden(){
      hideStyle.textContent = selectors.map((selector) => `${selector}{display:none!important}`).join("\n");
    }

    const storageReady = browser.storage.local.get(storageKey).then((result) => {
      const saved = result[storageKey];
      selectors = Array.isArray(saved) ? saved.filter((item): item is string => typeof item === "string") : [];
      applyHidden();
    }).catch(() => {});

    function isValid(target: EventTarget | null): target is HTMLElement{
      return target instanceof HTMLElement && target !== document.documentElement && target !== document.body && !target.closest("[data-burn-ui]");
    }

    function placeBox(){
      if (!active || !hovered || !hovered.isConnected){
        box.style.display = "none";
        return;
      }
      const rect = hovered.getBoundingClientRect();
      Object.assign(box.style, {
        display: "block",
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
      });
    }

    function selectorFor(element: HTMLElement): string{
      let current: HTMLElement | null = element;
      const parts: string[] = [];
      while (current && current !== document.documentElement){
        if (current.id){
          const id = `#${CSS.escape(current.id)}`;
          if (document.querySelectorAll(id).length === 1){
            parts.unshift(id);
            break;
          }
        }
        let part = current.tagName.toLowerCase();
        const parent: HTMLElement | null = current.parentElement;
        if (parent){
          const siblings = Array.from(parent.children).filter((child) => child.tagName === current!.tagName);
          if (siblings.length > 1){
            part += `:nth-of-type(${siblings.indexOf(current) + 1})`;
          }
        }
        parts.unshift(part);
        current = parent;
      }
      return parts.join(" > ");
    }

    async function removeElement(element: HTMLElement){
      const selector = selectorFor(element);
      await storageReady;
      if (!selectors.includes(selector)){
        selectors.push(selector);
        applyHidden();
        await browser.storage.local.set({[storageKey]: selectors});
      }
      hovered = null;
      placeBox();
    }

    document.addEventListener("mousemove", (event) => {
      if (active){
        hovered = isValid(event.target) ? event.target : null;
        placeBox();
      }
    }, true);
    document.addEventListener("click", (event) => {
      if (active && isValid(event.target)){
        event.preventDefault();
        event.stopImmediatePropagation();
        void removeElement(event.target);
      }
    }, true);
    window.addEventListener("scroll", placeBox, true);
    window.addEventListener("resize", placeBox);
    browser.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (message?.type === "toggle"){
        active = !active;
        if (active){
          document.documentElement.appendChild(cursorStyle);
          hint.style.display = "block";
        }else{
          cursorStyle.remove();
          hint.style.display = "none";
          hovered = null;
          placeBox();
        }
        sendResponse({active});
      }
    });
  },
});
