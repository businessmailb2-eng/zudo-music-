import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { SessionBootstrap } from './components/Nav';
import { ServerSetup } from './components/ServerSetup';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { ArtistPage } from './pages/Artist';
import { HomePage } from './pages/Home';
import { IndiaPage } from './pages/India';
import { LibraryPage } from './pages/Library';
import { LikedPage } from './pages/Liked';
import { MixPage } from './pages/Mix';
import { MixesPage } from './pages/Mixes';
import { NotFoundPage } from './pages/NotFound';
import { PlaylistPage } from './pages/Playlist';
import { ProfilePage } from './pages/Profile';
import { SearchPage } from './pages/Search';

export default function App() {
  useKeyboardShortcuts();

  return (
    <BrowserRouter>
      <SessionBootstrap />
      <ServerSetup />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="india" element={<IndiaPage />} />
          <Route path="library" element={<LibraryPage />} />
          <Route path="liked" element={<LikedPage />} />
          <Route path="playlist/:id" element={<PlaylistPage />} />
          <Route path="artist/:id" element={<ArtistPage />} />
          <Route path="mixes" element={<MixesPage />} />
          <Route path="mix/:genre" element={<MixPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
