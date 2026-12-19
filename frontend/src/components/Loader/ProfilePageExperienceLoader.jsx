import React from 'react'
import { RotatingLines } from 'react-loader-spinner'

export const ProfilePageExperienceLoader = ({h, w}) => {
    return (
        <div className='text-center mt-20 md:mt-20 md:ml-50 flex flex-col items-center'>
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
