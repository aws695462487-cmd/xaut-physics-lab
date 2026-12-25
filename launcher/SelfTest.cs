using System;
using System.IO;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

namespace Zhiheng {
    internal sealed partial class LabWindow {
        // Diagnostic mode is opt-in and uses an isolated profile with the production app.
        static void Note(string line) {
            File.AppendAllText(Path.Combine(Program.QA,"test.log"),line+"\r\n",Encoding.UTF8);
        }
        async Task WaitUntil(Func<Task<bool>> test,string context,int seconds=17) {
            var end=DateTime.UtcNow.AddSeconds(seconds);
            while(DateTime.UtcNow<end) {
                if(await test())return;
                await Task.Delay(170);
            }
            throw new TimeoutException(context);
        }
        Task<string> JS(string js){return Core.ExecuteScriptAsync(js);}
        Task WaitFor(string expr,int limit=17) {
            return WaitUntil(async delegate {return (await JS("!!("+expr+")"))=="true";},expr,limit);
        }
        async Task CaptureView(string name) {
            await Task.Delay(360);
            using(var file=File.Create(Path.Combine(Program.QA,name+".png")))
                await Core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
        }
        async Task Route(string hash,string expr) {
            await JS("location.hash='"+hash+"'");
            await WaitFor("location.hash==='#"+hash+"'&&("+expr+")");
        }
        Task<string> ClickAction(string name) {
            return JS("document.querySelector('[data-act=\""+name+"\"]').click()");
        }
        async Task<LabWindow> FindDoc(string key) {
            LabWindow found=null;
            await WaitUntil(delegate {
                foreach(Form f in OwnedForms) {
                    LabWindow w=f as LabWindow;
                    if(w!=null&&w.ready&&Resources.PathOf(w.Core.Source)==key){found=w;return Task.FromResult(true);}
                }
                return Task.FromResult(false);
            },"Reference "+key);
            return found;
        }
        async Task TestInventory() {
            var labs=new string[]{"1/0","7/0","7/1","9/0","9/1","9/2","17/0","17/1","23/0","23/1",
                "28/0","28/1","32/0","32/1","36/0","38/0","38/1"};
            foreach(var lab in labs) {
                await JS("window.beforeLab=document.querySelector('#world canvas')");
                await Route("lab/"+lab+"/0/0","document.querySelector('#world canvas')&&document.querySelector('#world canvas')!==window.beforeLab&&document.querySelector('#world canvas').getContext('webgl2')&&document.querySelector('#panel')");
                await Task.Delay(200);
                await WaitFor("!document.querySelector('#world canvas').getContext('webgl2').isContextLost()");
            }
            Note("PASS  "+labs.Length+" equipment setups in 9 labs initialized in desktop WebGL2");
        }
        async Task TestAssistant(){
            await Route("lab/23/0/0/2","document.querySelector('.taskPage')");
            await ClickAction("coach");
            await JS("var provider=document.querySelector('.agentLine select');provider.value='external';provider.dispatchEvent(new Event('change',{bubbles:true}))");
            string dir=Path.Combine(Program.Data,"ZhihengLabAssistant","v1");
            await WaitUntil(()=>Task.FromResult(File.Exists(Path.Combine(dir,"assistant.json"))),"discovery");
            foreach(var kind in new[]{"ping","review","auto","cancel"}){
                if(kind=="review"){
                    await JS("document.querySelector('.coachDrawer textarea').value='当前设置对吗？'");
                    await ClickAction("send");
                }else if(kind=="auto"){
                    await JS("document.querySelector('.coachAuto input').click();document.querySelector('[data-act=\"inc:angle\"]').click()");
                }else await ClickAction("testAgent");
                await WaitUntil(()=>Task.FromResult(Directory.GetFiles(dir,"*.request.json").Length==1),"request "+kind,25);
                string input=Directory.GetFiles(dir,"*.request.json")[0],output=input.Replace(".request.json",".reply.txt");
                string packet=File.ReadAllText(input);
                if(!packet.Contains(Path.GetFileName(input).Substring(0,32)))throw new InvalidDataException("id mismatch");
                if(kind=="cancel"){
                    await ClickAction("testAgent");
                }else{
                    if(kind=="ping"&&!packet.Contains("\"payload\":{}"))throw new InvalidDataException("Unexpected ping payload");
                    if(kind=="review"&&(!packet.Contains("当前设置对吗")||!packet.Contains("接线")))throw new InvalidDataException("missing context");
                    if(kind=="auto"&&!packet.Contains("镜臂粗转"))throw new InvalidDataException("missing adjustment");
                    File.WriteAllText(output+".tmp",kind+" <b>仅文本</b>",new UTF8Encoding(false));
                    File.Move(output+".tmp",output);
                }
                await WaitUntil(()=>Task.FromResult(!File.Exists(input)&&!File.Exists(output)),"cleanup");
                await WaitFor("!provider.disabled");
                if(kind=="review"||kind=="auto")await WaitFor("document.querySelector('.coachThread').innerText.includes('"+kind+" <b>仅文本</b>')");
                if(kind=="auto")await JS("document.querySelector('.coachAuto input').click()");
                if(kind=="review")await CaptureView("agent");
            }
            Note("PASS  task page and external assistant discovery / ping / question / auto / cancellation / cleanup");
        }


        async Task SelfTest() {
            try {
                await WaitFor("document.querySelectorAll('#main .card').length===9",25);
                await TestInventory();await TestAssistant();
                Note("PASS  desktop integration");
            }catch(Exception ex){
                Note(ex.ToString()); Program.Failure("desktop integration",ex);
            }
            allowClose=true;Close();
        }
    }
}
