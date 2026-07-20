export const multiaccordion = () => {
    const collapse = document.querySelectorAll('.c-collapse');
    collapse.forEach(el => {
        if(el!=null) {
            el.addEventListener('click', () => {
                if(el.getAttribute("aria-controls") === "multi-tb-acc"){
                    var container = el.closest('.c-accordion').querySelectorAll(".-collapse");
                    if(el.getAttribute("aria-expanded") === "true"){
                        el.setAttribute("aria-expanded", "false");
                    }
                    else{
                        el.setAttribute("aria-expanded", "true");
                    }
                    container.forEach(e => {
                        if(e!=null && e.getAttribute("id") ===  el.getAttribute("aria-controls")) {
                            e.classList.toggle("-show");
                        }
                    });
                }
            });
        }
    });
}