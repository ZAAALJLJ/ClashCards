import { useEffect, useState } from 'react'
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import './App.css'
import Home from './pages/Home'
import Login from './pages/Login'
import SignUp from './pages/SignUp'
import Profile from './pages/Profile'
import StudySet from './pages/StudySet'
import Sidebar from './components/Sidebar'
import SoloReview from './pages/SoloReview'
import LiveBattle from './pages/LiveBattle'
import BattleResult from './pages/BattleResult'
import CreateFlashcard from './pages/CreateFlashcard'
import ProtectedRoute from './components/ProtectedRoute'

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const [showContent, setShowContent] = useState(false);
  const hideSidebarRoutes = ['/login', '/signup', '/livebattle', '/battleresult', '/soloreview', '/test'];
  const currentPath = location.pathname.toLowerCase();
  const shouldHideSidebar = hideSidebarRoutes.some(
    (route) => currentPath === route || currentPath.startsWith(route + '/')
  );
  const extractUserId = (pathname) => {
    const match = pathname.match(/\/(?:profile|studyset|createflashcard|livebattle)\/([^/]+)/) 
                || pathname.match(/^\/([^/]+)$/); // fallback for /:user_id route
  
    return match ? match[1] : null;
  };

  useEffect(() => {
    if (location.pathname === '/' || location.pathname === '') {
      navigate('/login', { replace: true });
    } else {
      setShowContent(true);
    }
  }, [location]);

  if (!showContent) return null; 

  return (
    <div>
      {!shouldHideSidebar && <Sidebar user_id={extractUserId(location.pathname)}/>} 
      <main className='main-content'>
        <Routes>
          <Route path='/:user_id' element={<ProtectedRoute><Home/></ProtectedRoute>}/>
          <Route path='/login' element={<Login/>} />
          <Route path='/signup' element={<SignUp/>} />
          <Route path='/profile/:user_id' element={<ProtectedRoute><Profile/></ProtectedRoute>}/>
          <Route path='/studyset/:user_id/:id' element={<ProtectedRoute><StudySet/></ProtectedRoute>}/>
          {/* <Route path='/soloreview/:studyset_id' element={<SoloReview/>}/> */}
          <Route path='/livebattle/:user_id/:battle_id/:livebattle_id' element={<ProtectedRoute><LiveBattle/></ProtectedRoute>}/>
          <Route path='/battleresult' element={<ProtectedRoute><BattleResult/></ProtectedRoute>}/>
          <Route path='/createflashcard/:user_id/:studyset_id' element={<ProtectedRoute><CreateFlashcard/></ProtectedRoute>}/>
        </Routes>
      </main>
    </div>

  )
}

export default App