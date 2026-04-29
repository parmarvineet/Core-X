import { useState, useEffect } from 'react'
import ChatWrapper from './components/ChatWrapper'
import AuthPage from './components/AuthPage'
import { auth } from './firebase'
import { onAuthStateChanged } from 'firebase/auth'
import './App.css'

function App() {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    if (!auth) {
      console.error("Auth object is not available. Check firebase.js config.");
      setInitializing(false);
      return;
    }
    try {
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        setUser(user);
        setInitializing(false);
      });
      return unsubscribe;
    } catch (err) {
      console.error("onAuthStateChanged failed:", err);
      setInitializing(false);
    }
  }, []);

  if (initializing) {
    return (
      <div className="app-loading">
        <div className="loader"></div>
      </div>
    );
  }

  return (
    <div className="app">
      {!user ? (
        <AuthPage onLogin={setUser} />
      ) : (
        <ChatWrapper user={user} />
      )}
    </div>
  )
}

export default App
