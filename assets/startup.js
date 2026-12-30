'use strict';
if(!Object.hasOwn)Object.hasOwn=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
if(!Array.prototype.at)Object.defineProperty(Array.prototype,'at',{value:function(n){return this[n<0?n+this.length:n]}});
if(!String.prototype.replaceAll)String.prototype.replaceAll=function(a,b){return a instanceof RegExp?this.replace(a,b):this.split(a).join(b)};
window.addEventListener('error',function(err){
 const p=document.getElementById('bootError');
 if(p&&!p.textContent)p.textContent='Ошибка запуска · '+(err.message||'не удалось загрузить ресурс')+' · строка '+(err.lineno||'—');
},true);
