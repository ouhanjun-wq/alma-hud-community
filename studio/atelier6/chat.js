;(()=>{
  // Defer lookup until the host's own deferred chat scripts have initialized.
  Object.defineProperty(window,'atelierCurrentRoom',{get(){
    if(document.body?.matches('.locked,.protected,.covered,.shielded'))return '';
    try{return typeof current==='object'?current?.id||'':''}catch{return ''}
  }});
})();
