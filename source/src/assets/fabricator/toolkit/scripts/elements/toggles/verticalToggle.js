
export const vtoggle__switch = () => {

    let mcj_ToggleGroupBtns = Array.from(document.querySelectorAll('.o-ias__vToggleGroup-btn')) || [];

    if( mcj_ToggleGroupBtns.length > 0 ) {
        mcj_ToggleGroupBtns.forEach( (item) => {
            item.addEventListener('click', ()=> {

                if(item.classList.contains('-active')){
                    return;
                }

                let parentClass = item.closest('.o-ias__vToggleGroup');
                parentClass.querySelector('.o-ias__vToggleGroup-btn.-active').classList.remove('-active');
                item.classList.add('-active');
            });
        });
    }


    window.vtoggle__switch = vtoggle__switch;
}

