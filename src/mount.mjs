// Optional HTML adapter. Specifications are base64-encoded UTF-8 JSON.
import {decodeSpec,render} from './index.mjs';
export function mountAll(root=document) {
  for(const host of root.querySelectorAll('[data-explorui]')){
    if(host.dataset.exploruiMounted==='true')continue;
    try{
      const spec=decodeSpec(host.dataset.explorui);
      const mount=document.createElement('div');
      render(mount,spec);
      host.append(mount);
      host.dataset.exploruiMounted='true';
    }catch{
      const notice=document.createElement('p');
      notice.textContent='Interactive view unavailable; the static explanation remains below.';
      notice.setAttribute('role','status');host.append(notice);
    }
  }
}
if(typeof document!=='undefined')mountAll();
