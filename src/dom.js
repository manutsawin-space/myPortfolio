export function node(tag,className='',text=''){const e=document.createElement(tag);if(className)e.className=className;if(text!==undefined&&text!==null)e.textContent=String(text);return e;}
export function append(parent,...children){parent.append(...children);return parent;}
export function focusables(root){return [...root.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),iframe,[tabindex="0"]')].filter(e=>e.getClientRects().length&&!e.closest('[inert]')&&!e.hidden);}
export function containFocus(root,event){if(event.key!=='Tab')return;const list=focusables(root),first=list[0],last=list.at(-1);if(!first)return;if(event.shiftKey&&(document.activeElement===first||!root.contains(document.activeElement))){event.preventDefault();last.focus();}else if(!event.shiftKey&&(document.activeElement===last||!root.contains(document.activeElement))){event.preventDefault();first.focus();}}

