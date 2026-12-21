import React from 'react'
import { CardButton } from './CardButton'

export const ManageAccountCard = ({ label, fields, actions = {} }) => {
    return (
        <div className='mb-4'>
            <h1 className="font-bold mb-2">{label}</h1>

            <div className="bg-white p-4 mb-6 rounded-xl shadow border border-gray-100">
                <div className='flex flex-col items-start gap-2'>
                    {fields.map((item, idx) => (
                        <CardButton
                            onClick={actions[item]} key={idx} label={item}
                        />))}
                </div>
            </div>
        </div>
    )
}
