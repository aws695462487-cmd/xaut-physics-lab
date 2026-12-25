using System;
using System.IO;
using System.Text;
using System.Threading;

namespace Zhiheng {
    internal sealed partial class LabWindow {
        // All paths are generated here. The WebView cannot choose an executable or file name.
        static readonly Encoding AgentUtf8=new UTF8Encoding(false,true);
        static string PrepareMailbox() {
            string dir=Path.Combine(Program.Testing?Program.Data:Environment.GetFolderPath(
                Environment.SpecialFolder.LocalApplicationData),"ZhihengLabAssistant","v1");
            Directory.CreateDirectory(dir);
            string manifest=Path.Combine(dir,"assistant.json");
            using(var reader=new StreamReader(typeof(LabWindow).Assembly.GetManifestResourceStream("AssistantSpec"),AgentUtf8)) {
                string data=reader.ReadToEnd();
                if(!File.Exists(manifest)||new FileInfo(manifest).Length>32768||File.ReadAllText(manifest,AgentUtf8)!=data){
                    string tmp=Path.Combine(dir,Guid.NewGuid().ToString("N")+".tmp");
                    File.WriteAllText(tmp,data,AgentUtf8);
                    try{
                        if(File.Exists(manifest)) File.Replace(tmp,manifest,null);
                        else File.Move(tmp,manifest);
                    }finally{RemoveMessage(tmp);}
                }
            }
            foreach(string file in Directory.EnumerateFiles(dir,"*.json")){
                string name=Path.GetFileName(file);
                Guid old;
                if(name.Length!=45||!name.EndsWith(".request.json",StringComparison.Ordinal)||
                   !Guid.TryParseExact(name.Substring(0,32),"N",out old))continue;
                if(File.GetLastWriteTimeUtc(file)<DateTime.UtcNow.AddMinutes(-3)){
                    RemoveMessage(file);
                    RemoveMessage(Path.Combine(dir,old.ToString("N")+".reply.txt"));
                }
            }
            return dir;
        }
        static void RemoveMessage(string path){
            try {File.Delete(path);} catch(IOException){} catch(UnauthorizedAccessException){}
        }
        static string ExternalReview(string body,bool ping,Func<bool> cancelled){
            var dir=PrepareMailbox();
            string id=Guid.NewGuid().ToString("N"),prefix=Path.Combine(dir,id);
            string tmp=prefix+".tmp",input=prefix+".request.json",output=prefix+".reply.txt";
            var end=DateTime.UtcNow.AddSeconds(105);
            string json="{\"protocol\":\"zhiheng.lab.assistant/v1\",\"id\":\""+id+
                "\",\"expiresAt\":\""+end.ToString("o")+"\",\"kind\":\""+(ping?"ping":"review")+
                "\",\"payload\":"+(ping?"{}":body)+"}";
            try{
                File.WriteAllText(tmp,json,AgentUtf8);
                File.Move(tmp,input);
                while(DateTime.UtcNow<end){
                    if(cancelled())return "error:本次请求已取消。";
                    if(File.Exists(output)){
                        if((File.GetAttributes(output)&FileAttributes.ReparsePoint)!=0)return "error:只接受普通文本文件。";
                        using(var file=new FileStream(output,FileMode.Open,FileAccess.Read,FileShare.Read)){
                            if(file.Length>14000)return "error:外部助教回复超出大小限制。";
                            using(var reader=new StreamReader(file,AgentUtf8,false)){
                                var text=reader.ReadToEnd().Trim().TrimStart('\uFEFF').Trim();
                                if(text.Length==0||text.Length>3500)return "error:外部助教需返回 1 至 3500 字符。";
                                return "ok:"+text;
                            }
                        }
                    }
                    Thread.Sleep(250);
                }
                return "error:未收到外部助教回复。请确认 Agent 有本机访问权限并正在等待请求。";
            }finally{RemoveMessage(input);RemoveMessage(output);RemoveMessage(tmp);}
        }
    }
}
