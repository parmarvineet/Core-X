import { useState, useEffect } from 'react'
import ChatWrapper from './components/ChatWrapper'
import AuthPage from './components/AuthPage'
import { auth, db } from './firebase'
import { onAuthStateChanged } from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'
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
      const unsubscribe = onAuthStateChanged(auth, async (authUser) => {
        if (authUser) {
          // Fetch or create user profile in Firestore
          const userDocRef = doc(db, 'users', authUser.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (userDoc.exists()) {
            setUser({ ...authUser, ...userDoc.data() });
          } else {
            const newUser = {
              uid: authUser.uid,
              email: authUser.email,
              displayName: authUser.displayName,
              photoURL: authUser.photoURL,
              isPro: false,
              createdAt: new Date().toISOString()
            };
            await setDoc(userDocRef, newUser);
            setUser({ ...authUser, ...newUser });
          }
        } else {
          setUser(null);
        }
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
