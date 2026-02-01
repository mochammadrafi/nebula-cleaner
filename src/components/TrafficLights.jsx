import React, { useState, useEffect } from 'react';

export default function TrafficLights() {
  const [isElectron, setIsElectron] = useState(false);

  useEffect(() => {
    setIsElectron(!!window.electron || !!window.ipcRenderer);
  }, []);

  const handleClose = () => {
    if (window.electronAPI && window.electronAPI.closeWindow) {
      window.electronAPI.closeWindow();
    } else if (window.electron && window.electron.closeWindow) {
      window.electron.closeWindow();
    }
  };

  const handleMinimize = () => {
    if (window.electronAPI && window.electronAPI.minimizeWindow) {
      window.electronAPI.minimizeWindow();
    } else if (window.electron && window.electron.minimizeWindow) {
      window.electron.minimizeWindow();
    }
  };

  const handleMaximize = () => {
    if (window.electronAPI && window.electronAPI.maximizeWindow) {
      window.electronAPI.maximizeWindow();
    } else if (window.electron && window.electron.maximizeWindow) {
      window.electron.maximizeWindow();
    }
  };

  if (!isElectron) {
    return <div className="traffic-lights" />;
  }

  return (
    <div className="traffic-lights">
      <button
        className="traffic-light close"
        onClick={handleClose}
        aria-label="Close window"
        title="Close"
      />
      <button
        className="traffic-light minimize"
        onClick={handleMinimize}
        aria-label="Minimize window"
        title="Minimize"
      />
      <button
        className="traffic-light maximize"
        onClick={handleMaximize}
        aria-label="Maximize window"
        title="Maximize"
      />
    </div>
  );
}
