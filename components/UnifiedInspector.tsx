'use client';

import { useState } from 'react';
import BackgroundFill from './BackgroundFill';
import CanvasPanel from './CanvasPanel';
import EffectsPanel from './EffectsPanel';
import MediaSidebar from './MediaSidebar';
import ScenePanel from './ScenePanel';

type InspectorTab = 'scene' | 'interactive' | 'canvas';

const tabs: Array<{ id: InspectorTab; label: string }> = [
  { id: 'scene', label: 'Scene' },
  { id: 'interactive', label: 'Interactive' },
  { id: 'canvas', label: 'Canvas' },
];

export default function UnifiedInspector() {
  const [activeTab, setActiveTab] = useState<InspectorTab>('scene');

  return (
    <div className="unified-inspector">
      <nav className="inspector-tabs" aria-label="Inspector sections">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={activeTab === tab.id ? 'is-active' : ''}
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <div className="inspector-tab-content">
        {activeTab === 'scene' && <ScenePanel />}
        {activeTab === 'interactive' && <EffectsPanel />}
        {activeTab === 'canvas' && (
          <>
            <CanvasPanel />
            <div className="hairline" />
            <BackgroundFill />
            <div className="hairline" />
            <MediaSidebar />
          </>
        )}
      </div>
    </div>
  );
}
