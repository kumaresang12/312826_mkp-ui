import React from 'react';

const spinnerSegments = [...Array(8).keys()];

const LoaderComponent = ({ inline = false, className = '' }) => {
    const wrapperClassName = inline
        ? `flex min-h-[180px] items-center justify-center ${className}`.trim()
        : `fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(7,21,22,0.28)] backdrop-blur-[1px] ${className}`.trim();

    return (
        <>
            <style>
                {`
                    @keyframes loader-segment-fade {
                        0%, 39%, 100% { opacity: 0.18; }
                        40% { opacity: 1; }
                    }
                `}
            </style>
            <div className={wrapperClassName}>
                <div className="relative h-14 w-14">
                    {spinnerSegments.map((item) => {
                        const rotation = item * 45;
                        return (
                            <span
                                key={`loader-segment-${item}`}
                                className="absolute left-1/2 top-1/2 block h-4 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[hsl(174_33%_49%)] shadow-[0_0_12px_rgba(83,184,177,0.25)]"
                                style={{
                                    transform: `translate(-50%, -50%) rotate(${rotation}deg) translateY(-20px)`,
                                    animation: 'loader-segment-fade 1s linear infinite',
                                    animationDelay: `${item * 0.12}s`,
                                }}
                            />
                        );
                    })}
                </div>
            </div>
        </>
    );
};
export default LoaderComponent;