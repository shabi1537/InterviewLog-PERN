import React from 'react'
import { RotatingLines } from 'react-loader-spinner'

export const UpdateExperienceLoader = ({h, w}) => {
    return (
        <div className='fixed inset-0 flex items-center justify-center'>
            <RotatingLines
            visible={true}
            height={h}
            width={w}
            color="grey"
            strokeWidth="5"
            animationDuration="0.75"
            ariaLabel="rotating-lines-loading"
            wrapperStyle={{}}
            wrapperClass=""
        />
        </div>

    )
}
