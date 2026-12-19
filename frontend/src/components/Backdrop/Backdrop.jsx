import React from 'react'

export const Backdrop = ({z}) => {
  return (
    <div className={`fixed inset-0 z-${z} backdrop-blur-sm background-transparent`}>
        
    </div>
  )
}
