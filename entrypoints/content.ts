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
    const burning = new WeakSet<HTMLElement>();
    const animatingSelectors = new Set<string>();
    const duration = 800;

    box.setAttribute("data-burn-ui", "");
    hint.setAttribute("data-burn-ui", "");
    hint.textContent = "Select an element to burn.";

    Object.assign(box.style,{
      position: "fixed",
      zIndex: "2147483647",
      pointerEvents: "none",
      display: "none",
      boxSizing: "border-box",
      outline: "2px solid #ff6a00",
      background: "rgba(255,106,0,.12)",
    });

    Object.assign(hint.style,{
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
      hideStyle.textContent = selectors
        .filter((selector) => !animatingSelectors.has(selector))
        .map((selector) => `${selector}{display:none!important}`)
        .join("\n");
    }

    function updateSelectors(saved: unknown){
      selectors = Array.isArray(saved) ? saved.filter((item): item is string => typeof item === "string") : [];
      applyHidden();
    }

    let selectorsChanged = false;
    browser.storage.onChanged.addListener((changes, area) =>{
      if (area === "local" && Object.hasOwn(changes, storageKey)){
        selectorsChanged = true;
        updateSelectors(changes[storageKey]?.newValue);
      }
    });

    void browser.storage.local.get(storageKey).then((result) =>{
      if (!selectorsChanged){
        updateSelectors(result[storageKey]);
      }
    }).catch(() =>{});

    function isValid(target: EventTarget | null): target is HTMLElement{
      return target instanceof HTMLElement && target !== document.documentElement && target !== document.body && !target.closest("[data-burn-ui]");
    }

    function placeBox(){
      if (!active || !hovered || !hovered.isConnected || burning.has(hovered)){
        box.style.display = "none";
        return;
      }
      const rect = hovered.getBoundingClientRect();
      Object.assign(box.style,{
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

    function burn(element: HTMLElement){
      if (burning.has(element)){
        return;
      }
      const selector = selectorFor(element);
      if (animatingSelectors.has(selector)){
        return;
      }
      burning.add(element);
      animatingSelectors.add(selector);
      placeBox();
      void browser.runtime.sendMessage({type: "rememberBurn", storageKey, selector}).catch(() =>{});
      const rect = element.getBoundingClientRect();
      const elementStyle = getComputedStyle(element);
      const left = Math.max(0, rect.left);
      const top = Math.max(0, rect.top);
      const width = Math.max(0, Math.min(rect.right, window.innerWidth) - left);
      const height = Math.max(0, Math.min(rect.bottom, window.innerHeight) - top);
      const layer = document.createElement("div");
      layer.setAttribute("data-burn-ui", "");

      Object.assign(layer.style,{
        position: "fixed",
        inset: "0",
        overflow: "hidden",
        pointerEvents: "none",
        zIndex: "2147483646",
      });

      const frame = document.createElement("div");
      Object.assign(frame.style,{
        position: "absolute",
        left: `${left}px`,
        top: `${top}px`,
        width: `${width}px`,
        height: `${height}px`,
        borderRadius: elementStyle.borderRadius,
        overflow: "hidden",
      });

      const glow = document.createElement("div");
      Object.assign(glow.style,{
        position: "absolute",
        inset: "0",
        background: [
          "radial-gradient(ellipse 25% 16px at 23% 5px, #fff4bd99, transparent)",
          "radial-gradient(ellipse 24% 19px at 74% 7px, #ffb44caa, transparent)",
          "linear-gradient(to bottom, transparent, #ffdc89 5px, #ff751e 11px, #882d12d9 24px, #24110dd9 52px)",
        ].join(", "),
      });

      frame.appendChild(glow);
      layer.appendChild(frame);
      document.documentElement.appendChild(layer);

      const sweepEnd = 0.82;
      const edgeOverrun = 12;
      const sweepTop = `translateY(-${edgeOverrun}px)`;

      glow.animate([
       {transform: "translateY(100%)", opacity: 0.65},
       {opacity: 1, offset: 0.22},
       {opacity: 0.78, offset: 0.43},
       {opacity: 0.98, offset: 0.62},
       {transform: sweepTop, opacity: 0.85, offset: sweepEnd},
       {transform: sweepTop, opacity: 0},
      ],{duration, fill: "forwards"});

      const fade = element.animate([
       {opacity: elementStyle.opacity},
       {opacity: elementStyle.opacity, offset: 0.3},
       {opacity: 0},
      ],{duration, fill: "forwards"});

      const emberCount = Math.max(5, Math.min(14, Math.round(width / 28)));
      
      for (let index = 0; index < emberCount; index++){
        const progress = 0.04 + (index / emberCount) * 0.58;
        const delay = duration * progress;
        const size = 2 + Math.random() * 3;
        const drift = (Math.random() - 0.5) * 40;
        const rise = 20 + Math.random() * 34;
        const ember = document.createElement("span");

        Object.assign(ember.style,{
          position: "absolute",
          top: `${top + height + 5 - (height + edgeOverrun) * (progress / sweepEnd)}px`,
          left: `${left + width * (0.08 + Math.random() * 0.84)}px`,
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: "50%",
          background: index % 3 === 0 ? "#fff0ae" : "#ffad48",
          boxShadow: `0 0 ${size * 2}px 1px #ff6500`,
        });

        layer.appendChild(ember);
        ember.animate([
         {transform: "translate(0, 0) scale(0.6)", opacity: 0},
         {opacity: 1, offset: 0.14},
         {transform: `translate(${drift}px, -${rise}px) scale(0.3)`, opacity: 0},
        ],{duration: duration - delay, delay, easing: "ease-out", fill: "both"});
      }

      window.setTimeout(() =>{
        layer.remove();
        animatingSelectors.delete(selector);
        applyHidden();
        fade.cancel();

        if (element.contains(hovered)){
          hovered = null;
        }

        burning.delete(element);
        placeBox();
      }, duration);
    }

    document.addEventListener("mousemove", (event) => {
      if (active){
        hovered = isValid(event.target) ? event.target : null;
        placeBox();
      }
    }, true);

    document.addEventListener("click", (event) =>{
      if (active && isValid(event.target)){
        event.preventDefault();
        event.stopImmediatePropagation();
        burn(event.target);
      }
    }, true);

    window.addEventListener("scroll", placeBox, true);
    window.addEventListener("resize", placeBox);

    browser.runtime.onMessage.addListener((message, _sender, sendResponse) =>{
      if (message?.type === "getBurnMode"){
        sendResponse({active});
      }else if (message?.type === "setBurnMode"){
        active = message.active;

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
