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
        async Task SelfTest() {
            try {
                await WaitFor("document.querySelectorAll('#main .card').length===9",25);
                await TestInventory();
                Note("PASS  desktop integration");
            }catch(Exception ex){
                Note(ex.ToString()); Program.Failure("desktop integration",ex);
            }
            allowClose=true;Close();
        }
    }
}

