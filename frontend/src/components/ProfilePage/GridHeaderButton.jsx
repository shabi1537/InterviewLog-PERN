import React from 'react'

export const GridHeaderButton = ({ label, onClick, selectedGridHeader }) => {
    return (
        <button type="button" role="tab" aria-selected={selectedGridHeader === label} onClick={onClick}
            className={`text-xl cursor-pointer font-medium text-gray-800 ${selectedGridHeader === label ? 'border-b-2' : ''} py-1 px-4`}
        >{label}
        </button>
    )
}
