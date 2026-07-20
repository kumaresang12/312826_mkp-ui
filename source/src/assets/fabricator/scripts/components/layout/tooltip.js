export const TooltipFunc = ()=>{

    let tooltip__outer, tooltip__inner, tooltip__arrow;

    const initTooltip = ()=>{
        if(document.querySelector('.c-tooltip')){
            tooltip__outer = document.querySelector('div.c-tooltip');
            tooltip__arrow = tooltip__outer.querySelector('.-arrow');
            tooltip__inner = tooltip__outer.querySelector('div.c-tooltip__inner');
        }
        else{
            tooltip__outer = document.createElement('div');
            tooltip__outer.classList.add('c-tooltip');
            tooltip__outer.setAttribute('role','tooltip');
            tooltip__arrow = document.createElement('div');
            tooltip__arrow.classList.add('-arrow');
            tooltip__inner = document.createElement('div');
            tooltip__inner.classList.add('c-tooltip__inner');

            tooltip__outer.append(tooltip__arrow);
            tooltip__outer.append(tooltip__inner);
        }
    }
    initTooltip();

    const tooltipComps = Array.from(document.querySelectorAll('[data-myW-toggle="tooltip"]')) || [];
    tooltipComps.forEach((item)=>{
        item.addEventListener('mouseenter', handleShow)
        item.addEventListener('focusin', handleShow)

        item.addEventListener('mouseleave',handleLeave)
        item.addEventListener('focusout', handleLeave)

    })

    function handleShow(event){  
        let item = event.currentTarget;   
        if( item.hasAttribute('aria-describedby') ) return;

        let id = Math.floor(Math.random() * (9999 - 1000) + 1000) 
        item.setAttribute('aria-describedby',`tooltip${id}`);
        showTooltip(item.getAttribute('data-myW-title') || 'test', item.getBoundingClientRect(), item.getAttribute('data-myW-placement') || 'top', item.getAttribute('data-myW-custClass') || null, id);
    }

    function handleLeave(event){
        let item = event.currentTarget;
        if(! item.hasAttribute('aria-describedby') ) return;

        item.removeAttribute('aria-describedby');
        removeTooltip();
    }

    let showTooltip = (content, rect, placement="top", custClass=null, id="tooltip1234")=>{

        document.body.append(tooltip__outer);
        tooltip__inner.innerHTML = content;
        tooltip__outer.setAttribute('id',`tooltip${id}`);
        tooltip__outer.classList.add('-show');
        if(custClass){ tooltip__outer.setAttribute('data-custClass',custClass) }

        switch(placement){
            case 'top':
                tooltip__outer.setAttribute('x-placement',"top");
                tooltip__outer.style.left = rect.left + rect.width / 2 + 'px';
                tooltip__outer.style.top = (document.scrollingElement.scrollTop || document.documentElement.scrollTop) + rect.top + 'px';
                break;

            case "bottom":
                tooltip__outer.setAttribute('x-placement',"bottom");
                tooltip__outer.style.left = rect.left + rect.width / 2 + 'px';
                tooltip__outer.style.top = (document.scrollingElement.scrollTop || document.documentElement.scrollTop) + rect.bottom + 'px';
                break;

            case "left":
                tooltip__outer.setAttribute('x-placement',"left");
                tooltip__outer.style.left = rect.left + 'px';
                tooltip__outer.style.top = (document.scrollingElement.scrollTop || document.documentElement.scrollTop) + rect.top + rect.height / 2 + 'px';
                break;

            case "right":
                tooltip__outer.setAttribute('x-placement',"right");
                tooltip__outer.style.left = rect.left + rect.width + 'px';
                tooltip__outer.style.top = (document.scrollingElement.scrollTop || document.documentElement.scrollTop) + rect.top + rect.height / 2 + 'px';
                break;

            default:
                tooltip__outer.setAttribute('x-placement',"top");

                tooltip__outer.style.left = rect.left + rect.width / 2 + 'px';
                tooltip__outer.style.top = (document.scrollingElement.scrollTop || document.documentElement.scrollTop) + rect.top + 'px';
                break;
        }

        adjustTooltip(content,rect, placement, custClass, id);


    }

    let removeTooltip = ()=>{
        tooltip__outer.classList.remove('-show');
        tooltip__outer.removeAttribute('data-custClass') 
        document.body.contains(tooltip__outer) && document.body.removeChild(tooltip__outer);
    }

    let adjustTooltip = (content,rect, placement,custClass, id)=>{
        let tooltip__rect = tooltip__outer.getBoundingClientRect();
        if(tooltip__rect.right >= window.innerWidth - 10 || tooltip__rect.bottom >= window.innerHeight || tooltip__rect.top < 0 || tooltip__rect.left < 0){

            switch(placement){
                case "top":
                    showTooltip(content, rect, "left", custClass, id)
                    break;
                case "bottom":
                    showTooltip(content, rect, "right", custClass, id)
                    break;
                case "left":
                    showTooltip(content, rect, "bottom", custClass, id)
                    break;
                case "right":
                    showTooltip(content, rect, "top", custClass, id)
                    break;
                default:
                    showTooltip(content, rect, "top", custClass, id)
                    break;
            }
        }
    }
}