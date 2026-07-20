export const showMegaMenu = () => {
    var headerMenuItem = document.querySelectorAll('.c-app__header-banner-item .c-app__header-item.-arrow-dd') || null;
    var mainMenuContainer = document.querySelector('.c-app-mega-menu') || null;
    var headerMenuClose = document.querySelectorAll('.c-app-close') || null;
    var expand = document.querySelector('.c-app__header-banner-item') || null;

    headerMenuItem.forEach(el => {
        if(el!=null) {
                el.addEventListener('click', () => {
                    if(el.closest('.c-app__header-banner-item').querySelector('.c-app-mega-menu')!=null){
                        var header = el.closest('.c-app__header-banner-item').classList;
                        if(el.closest('.c-app__header-banner-item').querySelector('.c-app-mega-menu').classList.contains('-active') || header.contains('-expand')) {
                            showDefaultScroll();
                            el.closest('.c-app__header-banner-item').querySelector('.c-app-mega-menu').classList.remove('-active');
                            el.closest('.c-app__header-banner-item').classList.remove('-expand');
                        }
                        else{
                            hideScroll();
                            el.closest('.c-app__header-banner-item').querySelector('.c-app-mega-menu').classList.add('-active');
                            el.closest('.c-app__header-banner-item').classList.add('-expand');
                        }
                    }
                    else{
                        console.log("yes");
                        showDefaultScroll();
                        mainMenuContainer.classList.remove('-active');
                    }
                });
        }
    });
    headerMenuClose.forEach(el => {
        if(el!=null) {
            el.addEventListener('click', () => {
                showDefaultScroll();
                el.closest('.c-app-mega-menu').classList.remove('-active');
                el.closest('.c-app__header-banner-item').classList.remove('-expand');
            });
        }
    });

    document.addEventListener('click',(event)=>{
        if (!(event.target.closest('.c-app-mega-menu')) && event.target.className != 'c-app__header-item -arrow-dd' ){
            if(mainMenuContainer && mainMenuContainer.classList.contains('-active')) {
                showDefaultScroll();
                mainMenuContainer.classList.remove('-active');     
            }
        }
    })

        function hideScroll() {
        document.body.style.overflow = 'hidden';
    }

    function showDefaultScroll() {
        document.body.style.overflow = 'auto';
    }
}