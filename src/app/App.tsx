import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ThemeProvider } from './theme'
import { BottomNav } from './BottomNav'
import { HomeScreen } from '../features/home/HomeScreen'
import { TunerScreen } from '../features/tuner/TunerScreen'
import { ChordListScreen } from '../features/chords/ChordListScreen'
import { ChordDetailScreen } from '../features/chords/ChordDetailScreen'
import { SettingsScreen } from '../features/settings/SettingsScreen'
import { ComingSoon } from '../features/placeholder/ComingSoon'
import { LearnScreen } from '../features/lessons/LearnScreen'
import { LessonScreen } from '../features/lessons/LessonScreen'

export function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <div className="app">
          <Routes>
            <Route path="/" element={<HomeScreen />} />
            <Route path="/tuner" element={<TunerScreen />} />
            <Route path="/chords" element={<ChordListScreen />} />
            <Route path="/chords/:id" element={<ChordDetailScreen />} />
            <Route path="/settings" element={<SettingsScreen />} />
            <Route path="/learn" element={<LearnScreen />} />
            <Route path="/learn/:id" element={<LessonScreen />} />
            <Route
              path="/songs"
              element={<ComingSoon title="Songs" text="Import chord charts and play along with YouTube. Coming soon." />}
            />
            <Route path="*" element={<ComingSoon title="Not found" text="That page doesn't exist." />} />
          </Routes>
          <BottomNav />
        </div>
      </BrowserRouter>
    </ThemeProvider>
  )
}
