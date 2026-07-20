export const breadcrumb = () =>{
    var holder = document.querySelector('.c-breadcrumb-container');
    var right = document.querySelector('.c-breadcrumb-track');
    if(!holder) {
        return;
    }
    var breads = document.querySelector('.c-breadcrumb-drop');
    var normal = document.querySelectorAll('.c-breadcrumb-content a');
    var drop = document.querySelectorAll('.c-breadcrumb-dropdown a');
    var rightwidth = 500;

    if(!breads || !normal || !drop) {
        return;
    }

    function showHideBreadcrumb(item=0) {
        if(item == 0) {
            normal.forEach((e, el) => {
                drop[el].classList.add('hide');
                normal[el].closest('li').classList.remove('hide');
            });
        } else {
            for (var i = 0; i < item; i++) {
                normal[i].closest('li').classList.add('hide');
                drop[i].classList.remove('hide');
            }
        }
        if(right) {
            rightwidth = right.offsetWidth;
        }
        holder.offsetWidth - (rightwidth + 100) < breads.offsetWidth ? showHideBreadcrumb(item+1) : null;
    }

    window.addEventListener('resize', function(event){
        showHideBreadcrumb();
    });
    showHideBreadcrumb();   
}