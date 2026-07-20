export const showDropMenu = () => {
    var headerMenuItem = document.querySelectorAll('.c-app__header-banner-item.-drop-item') || null;
    var mainMenuContainer = document.querySelectorAll('.c-dropdown-dropmenu') || null;
    var menuItems = Array.from(document.querySelectorAll(".c-app-mega-item")) || [];

    headerMenuItem.forEach(el => {
        if(!el) {
            return;
        }
    });
    mainMenuContainer.forEach(el => {
        if(!el) {
            return;
        }
    });


        headerMenuItem.forEach(el => {
        el.addEventListener('mouseenter', () => {
            el.querySelector('.c-dropdown-dropmenu').classList.add('-active');
        });

        el.addEventListener('mouseleave', () => {
            if(el.querySelector('.c-dropdown-dropmenu').classList.contains('-active')) {
                el.querySelector('.c-dropdown-dropmenu').classList.remove('-active');
            }
        });

        el.addEventListener('focusin', () => {
            el.querySelector('.c-dropdown-dropmenu').classList.add('-active');
        });

        el.addEventListener('focusout', (event) => {
            if(event.type == 'focusout' && event.currentTarget.contains(event.relatedTarget)) {
                return;
            }
            if(el.querySelector('.c-dropdown-dropmenu').classList.contains('-active')) {
                el.querySelector('.c-dropdown-dropmenu').classList.remove('-active');
            }
        });
    });

    mainMenuContainer.forEach(el => {
        el.addEventListener('mouseenter', () => {
            if(el.classList.contains('-active')) {
                return;
            } else {
                el.classList.add('-active');
            }
        });
        el.addEventListener('mouseleave', () => {
            if(el.classList.contains('-active')) {
                el.classList.remove('-active');
            }
        }); 
        el.addEventListener('focusin', () => {
            if(el.classList.contains('-active')) {
                return;
            } else {
                el.classList.add('-active');

                            }
        });

            el.addEventListener('focusout', (event) => {
            if(event.type == 'focusout' && event.currentTarget.contains(event.relatedTarget)) {
                return;
            }
            if(el.classList.contains('-active')) {
                el.classList.remove('-active');
            }
        });   
    });
}
export const menu_flyout = () => {
    var flyout_menu = document.querySelector('.c-app__header-flyout') || null;
    var flyout_close = document.querySelector('.c-app__header-flyout-close') || null;
    console.log(flyout_menu);
    if(flyout_menu) {
        flyout_menu.addEventListener('click', () => {
            flyout_close.classList.add('-show');
            flyout_menu.classList.remove('-show');
            if(document.querySelector('.c-devportal-overlay')) {
                document.querySelector('.c-devportal-overlay').classList.add('-show');
            }
        });
    }
    if(flyout_close) {
        flyout_close.addEventListener('click', () => {
            flyout_menu.classList.add('-show');
            flyout_close.classList.remove('-show');
            if(document.querySelector('.c-devportal-overlay')) {
                document.querySelector('.c-devportal-overlay').classList.remove('-show');
            }
        });
    }
}