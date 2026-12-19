import React from 'react'
import { BallTriangle } from 'react-loader-spinner'


export const BallTriangleLoader = () => {
    return (
        <div className="fixed inset-0 bg-black/70 z-[80] flex items-center justify-center">

            <div className="z-[90] relative w-full max-w-md h-72 animate-scaleIn overflow-hidden flex justify-center items-center">
                <BallTriangle
                    height={100}
                    width={100}
                    radius={5}
                    color="#9c3719"
                    ariaLabel="ball-triangle-loading"
                    wrapperStyle={{}}
                    wrapperClass=""
                    visible={true}
                />
            </div>

        </div>
    )
}
