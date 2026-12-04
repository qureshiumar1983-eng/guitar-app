import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { ThemeProvider } from './theme'
import { SyncProvider } from '../sync/SyncProvider'
import { AccountScreen } from '../features/account/AccountScreen'
import { BottomNav } from './BottomNav'
import { HomeScreen } from '../features/home/HomeScreen'
import { TunerScreen } from '../features/tuner/TunerScreen'
import { ChordListScreen } from '../features/chords/ChordListScreen'
import { ChordDetailScreen } from '../features/chords/ChordDetailScreen'
import { SettingsScreen } from '../features/settings/SettingsScreen'
import { ComingSoon } from '../features/placeholder/ComingSoon'
import { LearnScreen } from '../features/lessons/LearnScreen'
import { LessonScreen } from '../features/lessons/LessonScreen'
import { SongsScreen } from '../features/songs/SongsScreen'
import { ImportScreen } from '../features/songs/ImportScreen'
import { SongScreen } from '../features/songs/SongScreen'
import { VideoPickerScreen } from '../features/songs/VideoPickerScreen'
import { SyncScreen } from '../features/songs/SyncScreen'
import { PlayAlongScreen } from '../features/songs/PlayAlongScreen'
import { EditScreen } from '../features/songs/EditScreen'

export function App() {
  return (
    <ThemeProvider>
      <SyncProvider>
        <BrowserRouter>
          <div className="app">
            <Routes>
              <Route path="/" element={<HomeScreen />} />
              <Route path="/tuner" element={<TunerScreen />} />
              <Route path="/chords" element={<ChordListScreen />} />
              <Route path="/chords/:id" element={<ChordDetailScreen />} />
              <Route path="/settings" element={<SettingsScreen />} />
              <Route path="/account" element={<AccountScreen />} />
              <Route path="/learn" element={<LearnScreen />} />
              <Route path="/learn/:id" element={<LessonScreen />} />
              <Route path="/songs" element={<SongsScreen />} />
              <Route path="/songs/import" element={<ImportScreen />} />
              <Route path="/songs/:id" element={<SongScreen />} />
              <Route path="/songs/:id/video" element={<VideoPickerScreen />} />
              <Route path="/songs/:id/sync" element={<SyncScreen />} />
              <Route path="/songs/:id/play" element={<PlayAlongScreen />} />
              <Route path="/songs/:id/edit" element={<EditScreen />} />
              <Route path="*" element={<ComingSoon title="Not found" text="That page doesn't exist." />} />
            </Routes>
            <NavUnlessPlayer />
          </div>
        </BrowserRouter>
      </SyncProvider>
    </ThemeProvider>
  )
}

/** Play-along and sync need the whole screen. */
function NavUnlessPlayer() {
  const { pathname } = useLocation()
  if (/^\/songs\/[^/]+\/(play|sync)$/.test(pathname)) return null
  return <BottomNav />
}
