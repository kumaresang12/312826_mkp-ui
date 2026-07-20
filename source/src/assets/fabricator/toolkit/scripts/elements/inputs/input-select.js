import * as Popper from '@popperjs/core';
export const inputSelectComponent = () => {
    var input = document.querySelectorAll('.c-input-select__text input');
    if(input){
        input.forEach((ele)=>{
            ele.addEventListener('input',(e)=>{
                var parent = ele.closest('.c-input-select__wrapper');
                var input =  parent.querySelector('.c-input-select__menu');
                var element = parent.querySelector('.c-input-select__text');
                var popper = null;
                const isPlacementRight = parent.classList.contains('-right');
                const isPlacementStatic = parent.classList.contains('-static');
                const isPositionFixed = parent.classList.contains('-body');

                            popper = Popper.createPopper( element, input, {
                    placement: isPlacementRight ? 'bottom-end' : 'bottom-start',
                    strategy: isPositionFixed ? 'fixed' : 'absolute',
                    modifiers: [
                    { name: 'preventOverflow', options: { altAxis: true, boundary: 'clippingParents' } },
                    { name: 'flip', options: { fallbackPlacements: isPlacementRight ? ['top-end', 'bottom-end'] : ['top-start', 'bottom-start'] } },
                    { name: 'offset', options: { offset: [0, 0] } },
                    { name: 'applyStyles', enabled: !isPlacementStatic }
                    ]
                });
                if(ele.value){
                    parent.querySelector('.c-input-select__menu').classList.add('-active');
                }
                else{
                    parent.querySelector('.c-input-select__menu').classList.remove('-active');
                    popper.destroy();
                    popper = null;
                }
                document.addEventListener('click',(event)=>{
                    if ((event.target != element) && (event.target != input) && (event.target.className != 'o-input__input' ) && !(event.target.closest('.c-input-select__menu')) ){
                        parent.querySelector('.c-input-select__menu').classList.remove('-active');
                    }
                })
            })
        })
    }
}