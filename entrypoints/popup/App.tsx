import {useEffect, useState} from 'react';
import './App.css';

function App(){
  const [tabId, setTabId] = useState<number | null>(null);
  const [active, setActive] = useState(false);
  const [pending, setPending] = useState<'mode' | 'restore' | null>(null);
  const [notice, setNotice] = useState('');

  useEffect(() =>{
    let cancelled = false;

    async function readBurnMode(){
      try{
        const [tab] = await browser.tabs.query({active: true, currentWindow: true});
        if (tab?.id === undefined){
          throw new Error('No active tab');
        }
        const mode = await browser.tabs.sendMessage(tab.id, {type: 'getBurnMode'}).catch(() => undefined);
        if (!cancelled){
          setTabId(tab.id);
          setActive(mode?.active === true);
        }
      }catch{
        if (!cancelled){
          setNotice('Could not read the current tab.');
        }
      }
    }

    void readBurnMode();
    return () =>{
      cancelled = true;
    };
  }, []);

  async function toggleBurnMode(){
    if (tabId === null){
      return;
    }
    setPending('mode');
    setNotice('');
    try{
      const nextActive = !active;
      const updated = await browser.runtime.sendMessage({type: 'setBurnMode', tabId, active: nextActive});
      if (updated){
        setActive(nextActive);
      }else{
        setNotice('Burning mode is unavailable on this page.');
      }
    }catch{
      setNotice('Could not update burning mode.');
    }finally{
      setPending(null);
    }
  }

  async function restoreAllElements(){
    setPending('restore');
    setNotice('');
    try{
      const restored = await browser.runtime.sendMessage({type: 'restoreAllElements'});
      setNotice(restored ? 'All saved removals cleared.' : 'Could not restore elements.');
    }catch{
      setNotice('Could not restore elements.');
    }finally{
      setPending(null);
    }
  }

  return (
    <main className="popup">
      <h1>Burn Elements</h1>
      <div className="options">
        <section className="option">
          <div>
            <h2 id="burnModeLabel">Burning mode</h2>
            <p id="burnModeDescription">Select elements to burn on this tab.</p>
          </div>
          <button
            className="modeSwitch"
            type="button"
            role="switch"
            aria-checked={active}
            aria-labelledby="burnModeLabel"
            aria-describedby="burnModeDescription"
            disabled={tabId === null || pending !== null}
            onClick={toggleBurnMode}
          />
        </section>
        <section className="option">
          <div>
            <h2>Saved removals</h2>
            <p id="restoreDescription">Clear removals across all sites.</p>
          </div>
          <button
            className="restoreButton"
            type="button"
            aria-describedby="restoreDescription"
            disabled={pending !== null}
            onClick={restoreAllElements}
          >
            {pending === 'restore' ? 'Restoring…' : 'Restore all'}
          </button>
        </section>
      </div>
      <p className="notice" role="status">{notice}</p>
    </main>
  );
}

export default App;
