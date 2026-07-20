export const itab = () => {
    var ilink = document.querySelectorAll('.c-rm-analytics__link') || null;
    var icontent = document.querySelectorAll('.c-rm-analytics__content-wrap') || null;
    if(ilink && icontent) {
        ilink.forEach(link => {
            link.addEventListener('click', (event) => {
                event.preventDefault();
                const iLinkValue = link.getAttribute('data-ilink');

                ilink.forEach(item => {
                    item.classList.remove('-active');
                });

                link.classList.add('-active');

                icontent.forEach(content => {
                    content.classList.remove('-show');
                });

                const targetContent = document.querySelector(`.c-rm-analytics__content-wrap[data-investment="${iLinkValue}"]`);
                if(targetContent) {
                    targetContent.classList.add('-show');
                }
            });
        });
    }
}