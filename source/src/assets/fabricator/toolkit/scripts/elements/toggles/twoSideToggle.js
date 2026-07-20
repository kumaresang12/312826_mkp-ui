export const twoSideToggle = () => {
    var toggleState = document.querySelectorAll('.c-twoSideToggle__switch-label input[type="checkbox"]');
    toggleState.forEach((e)=>{
        if(e) {
            e.addEventListener('change',function(){
                if(this.checked) {
                    if(e.parentNode.nextElementSibling) {
                        e.parentNode.nextElementSibling.classList.add('-active');
                    }
                    if(e.parentNode.previousElementSibling) {
                        e.parentNode.previousElementSibling.classList.remove('-active');
                    }
                }
                else {
                    if(e.parentNode.nextElementSibling) {
                        e.parentNode.nextElementSibling.classList.remove('-active');
                    }
                    if(e.parentNode.previousElementSibling) {
                        e.parentNode.previousElementSibling.classList.add('-active');
                    }
                }
            })
        }
    })
}