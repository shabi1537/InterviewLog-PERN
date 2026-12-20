import React from 'react';
import { createBrowserRouter, RouterProvider, } from 'react-router-dom';
import { router } from './routes/router';
import { AuthBootstrap } from './app/AuthBootstrap';
import { ChatConnectionManager } from './app/ChatConnectionManager';



function App() {
  return (
    
      <>
        <ChatConnectionManager />
        <RouterProvider router={router}/>
      </>
    
  )
    
}

export default App;
