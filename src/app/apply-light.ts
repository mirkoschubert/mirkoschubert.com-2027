/**
 * Inline script for <head>. Runs before the first paint: takes over the light the
 * language switch passed along, cleans the address and applies the stored choice.
 */
export const applyLight = `(function(){
var light;
try{
var url=new URL(location.href);
light=url.searchParams.get('light');
if(light){url.searchParams.delete('light');history.replaceState(history.state,'',url)}
if(light==='on'||light==='off')localStorage.setItem('light',light);
else light=localStorage.getItem('light')
}catch(e){}
if(light==='on')document.documentElement.dataset.light='on'
})()`
