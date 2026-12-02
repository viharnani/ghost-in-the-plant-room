import { useCallback, useState } from 'react';
import { SummonScreen } from './ui/SummonScreen';
import { Dashboard } from './ui/Dashboard';

function App() {
  const [summoned, setSummoned] = useState(false);
  const done = useCallback(() => setSummoned(true), []);
  return summoned ? <Dashboard /> : <SummonScreen onDone={done} />;
}

export default App;
