
export const toggle__switch = () => {

    let mcj__ToggleGroups = Array.from(document.querySelectorAll('.o-ias__toggleGroup')) || [];

    if( mcj__ToggleGroups.length <= 0 ) {
        return;
    }

    init();

    mcj__ToggleGroups.forEach((element,index)=>{
        let parentClass = element;

        let mcj_ToggleGroupBtns = Array.from(element.querySelectorAll('.o-ias__toggleGroup-btn')) || [];
        mcj_ToggleGroupBtns.forEach( (item, ind) => {
            item.addEventListener('click', ()=> {

                    if(item.classList.contains('-active')){
                    return;
                }

                    item.classList.add('-active');
                mcj_ToggleGroupBtns.forEach(el=>{
                    if(el !== item){ el.classList.remove('-active'); }
                });

                setOverlay(parentClass, item);
            });
        });
    });

    window.addEventListener('resize',()=>{
        init();
    })



    function init(){
        mcj__ToggleGroups.forEach((element,index)=>{
            setOverlay(element)
        })
    }


    function setOverlay(parentClass, activeEl=null){
        activeEl = activeEl === null ? parentClass.querySelector('.-active') : activeEl;
        let overlay = parentClass.querySelector('.o-ias__toggleGroup-overlay');

        if(activeEl === null){
            overlay.style.left = 0; overlay.style.width = 0 + 'px';
            return;
        }

        overlay.style.left = activeEl.offsetLeft + 'px';
        overlay.style.width = activeEl.getBoundingClientRect().width + 'px';
    }





    const modalComponents = [].slice.call(document.querySelectorAll('[data-modalid]')) || [];

      modalComponents.forEach((element) => {
      element.addEventListener('click', function (event) {
        if (this.tagName === 'A') event.preventDefault();

                init();
      });
    });

}

