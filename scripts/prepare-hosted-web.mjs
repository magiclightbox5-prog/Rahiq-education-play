// Keep the Metro runtime in the HTML before the application's deferred chunks.
// This avoids a missing bootstrap on static hosting while preserving chunking.
import {readFileSync,writeFileSync,readdirSync} from "node:fs";
import {join} from "node:path";
const root="dist";
const dir=join(root,"_expo/static/js/web");
const scripts=readdirSync(dir).filter(n=>n.startsWith("__expo-metro-runtime-")&&n.endsWith(".js"));
let html=readFileSync(join(root,"index.html"),"utf8");
if(scripts.length===1){
 const runtime=readFileSync(join(dir,scripts[0]),"utf8");
 if(/<\/script/i.test(runtime))throw new Error("Unsafe runtime script");
 const tag='<script src="/_expo/static/js/web/'+scripts[0]+'" defer></script>';
 if(html.includes(tag))html=html.replace(tag,()=>"<script>"+runtime+"</script>");
 else if(!html.includes(runtime))throw new Error("Metro bootstrap not present");
}
for(const name of ["index","curriculum","family-games","assembly-games","light-coloring","play","rahiq-letters","saved","sound-settings"])writeFileSync(join(root,name+".html"),html);
