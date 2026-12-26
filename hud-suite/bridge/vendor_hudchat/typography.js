'use strict'
function proseExtras(root){
 for(const pre of root.querySelectorAll('pre')){
   const code=pre.querySelector('code')
   if(!code)continue
   const type=code.dataset.lang||'代码'
   const raw=code.textContent
   const frame=document.createElement('section');frame.className='code-frame'
   pre.before(frame)
   let head=put(frame,'div','code-title')
   put(head,'b','',type)
   let copy=btn(head,'Copy','复制代码',()=>{
     call('copy',raw);icon(copy,'Check');copy.append(' 已复制')
     setTimeout(()=>{icon(copy,'Copy');copy.append(' 复制')},1300)
   })
   copy.append(' 复制')
   frame.append(pre)
   if(!/^(?:python|py|js|javascript|typescript|tsx?|jsx|json|css|xml|html|swift|c|cpp|c\+\+|go|rust|sql|bash|sh|zsh|shell|java|ruby|yaml|toml)$/i.test(type)||raw.length>45000)continue
   const hash=/^(py|python|bash|sh|zsh|shell|ruby|yaml|toml)$/i.test(type)
   const tokens=/(?:\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/)|(?:"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|(?:\x60)[^\x60\n]*\x60)|\b(?:let|const|fn|func|def|class|var|guard|struct|public|private|if|else|elif|import|from|type|return|in|of|for|while|as|async|await|try|catch|except|switch|case|break|throw|true|false|none|nil|null|select|where|join|and|or|not|new|export)\b|\b(?:0x[\da-f]+|\d+\.?\d*)\b|\b[\w$]+(?=\s*\()/gi
   let last=0;code.replaceChildren()
   for(const match of raw.matchAll(tokens)){
     const tok=match[0]
     code.append(raw.slice(last,match.index)); last=match.index+tok.length
     const cls=tok.startsWith('#')&&!hash?'':/^[/#]/.test(tok)?'comment':/^['"\x60]/.test(tok)?'literal':/^\d/.test(tok)?'number':/^\s*\(/.test(raw.slice(last,last+8))?'function':'keyword'
     put(code,'span',cls,tok)
   }
   code.append(raw.slice(last))
 }
 for(let node of root.querySelectorAll('a[data-link]')){
   const url=node.dataset.link
   node.title='复制链接 · '+url
   node.setAttribute('role','button');node.tabIndex=0
   node.onclick=()=>{call('copy',url);node.classList.add('copied');setTimeout(()=>node.classList.remove('copied'),1100)}
   node.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();node.click()}}
 }
}
