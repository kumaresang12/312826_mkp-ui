export const itab = () => {
    var ilink = document.querySelectorAll('.c-mp-insight__link') || null;
    var icontent = document.querySelectorAll('.c-mp-insight__investment-wrap') || null;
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

                const targetContent = document.querySelector(`.c-mp-insight__investment-wrap[data-investment="${iLinkValue}"]`);
                if(targetContent) {
                    targetContent.classList.add('-show');
                }
            });
        });
    }
}