import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import TrafficLights from '../components/TrafficLights';

export default function Layout() {
  return (
    <div className="flex h-screen w-full overflow-hidden macos-background">
      <TrafficLights />
      <Sidebar />
      <main className="flex-1 overflow-y-auto macos-content relative pt-10 px-8 pb-10">
        <div className="fade-in max-w-6xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
