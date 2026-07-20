export const subbar = () => {
    var toggle = document.querySelector('.c-rm-subbar__toggle') || null;
    var subbar = document.querySelector('.c-rm-subbar') || null;
    if(toggle && subbar) {
        toggle.addEventListener('click', () => {
            subbar.classList.toggle('-show');
        })
    }
}