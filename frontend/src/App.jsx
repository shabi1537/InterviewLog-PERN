import React from 'react';
import { createBrowserRouter, RouterProvider, } from 'react-router-dom';
import { router } from './routes/router';
import { AuthBootstrap } from './app/AuthBootstrap';



function App() {
  return (
    
      <RouterProvider router={router}/>
    
  )
    
}

export default App;
