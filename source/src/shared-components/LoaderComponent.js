import React from 'react';

const LoaderComponent = () => {
    return (
        <div className='c-modal-view-modal-alert' style={{ top: "0px", left: "0px" }}>
            <div className="dev-portal-spinner ">
                {
                    [...Array(8).keys()].map((item) => {
                        return (
                            <div key={`dev-portal-spinner-${item}`} id={`dev-portal-spinner-${item}`} />
                        );
                    })
                }
            </div>
        </div>
    );
};
export default LoaderComponent;