import React from 'react'
import { Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import Auth from './pages/Auth'
import { useEffect } from 'react'
import axios from 'axios'
import { useDispatch } from 'react-redux'
import { setUserData } from './redux/userSlice'
import InterviewPages from './pages/InterviewPage'

// Empty string uses same-origin `/api/*` in production (Vercel).
// Set VITE_API_URL in local `.env` if running backend on a separate port.
export const serverUrl = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

function App() {

  const dispatch = useDispatch()

  useEffect(() =>{
    const getUser = async () => {
      try {
        const result = await axios.get(serverUrl + "/api/user/current-user",
          {withCredentials:true})
          dispatch(setUserData(result.data))


      } catch (error) {
        if (error.response?.status !== 401) {
          console.log(error)
        }
        dispatch(setUserData(null))
      }
    }
    getUser()
  },[dispatch]) 


  return (
    <Routes>
      <Route path='/' element={<Home/>}/>
      <Route path='/auth' element={<Auth/>}/>
      <Route path='/interview' element={<InterviewPages/>}/>

    </Routes>
  )
}

export default App
