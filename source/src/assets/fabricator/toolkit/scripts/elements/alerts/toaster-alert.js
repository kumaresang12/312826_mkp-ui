export const toasterAlert = () =>{
    let close = document.querySelectorAll('.-alert-close');
    if(close){
        close.forEach(ele=>{
            ele.addEventListener('click',(e)=>{
                ele.parentElement.closest('.o-toaster__wrap').style.display='none';
            })
        })
    }
}