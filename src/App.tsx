import { Toolbar } from './components/Toolbar/Toolbar';
import { Recorder } from './components/Recorder/Recorder';
import { Timeline } from './components/Timeline/Timeline';
import { CodePreview } from './components/CodePreview/CodePreview';

function App() {
  return (
    <div className="h-screen flex flex-col bg-space-dark grid-background overflow-hidden">
      <Toolbar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 flex gap-4 p-4 overflow-hidden">
          <div className="flex-1 min-w-0">
            <Recorder />
          </div>
          
          <div className="w-[400px] min-w-[350px] flex-shrink-0">
            <Timeline />
          </div>
        </div>
        
        <div className="h-[280px] min-h-[200px] px-4 pb-4 flex-shrink-0">
          <CodePreview />
        </div>
      </div>
    </div>
  );
}

export default App;
