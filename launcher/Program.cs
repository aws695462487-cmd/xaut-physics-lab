using System;
using System.IO;
using System.Reflection;
using System.Text;
using System.Windows.Forms;
using System.Security.Cryptography;
using System.Runtime.InteropServices;
using System.Threading;
using Microsoft.Web.WebView2.Core;

[assembly: AssemblyTitle("知衡 · 大学物理实验")]
[assembly: AssemblyCompany("知衡")]
[assembly: AssemblyDescription("知衡 · 大学物理实验桌面应用")]
[assembly: AssemblyProduct("知衡 · 大学物理实验复习系统")]
[assembly: AssemblyVersion("2.4.1.0")]
[assembly: AssemblyFileVersion("2.4.1.0")]
namespace Zhiheng {
    internal static class Program {
        internal const string Title = "知衡 · 大学物理实验";
        internal static readonly string Root = AppDomain.CurrentDomain.BaseDirectory;
        internal static readonly string QA = Path.Combine(Root, "work", "qa", "desktop");
        internal static readonly uint ShowMessage = RegisterWindowMessage("Zhiheng.PhysicsLab.Open.Activate.v2.389B5E");
        internal static bool Testing,ResumeTest;
        internal static int TestBrowser;
        internal static string Data;
        internal static int Exit;
        [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern uint RegisterWindowMessage(string text);
        [DllImport("user32.dll")] static extern bool PostMessage(IntPtr hwnd,uint msg,IntPtr w,IntPtr l);
        [DllImport("user32.dll")] static extern bool AllowSetForegroundWindow(int id);
        [DllImport("shell32.dll", CharSet=CharSet.Unicode)] static extern int SetCurrentProcessExplicitAppUserModelID(string id);

        internal static string Local(string relative) {
            string target = Path.GetFullPath(Path.Combine(Root,relative));
            if(!target.StartsWith(Root,StringComparison.OrdinalIgnoreCase)) throw new InvalidDataException();
            return target;
        }
        static int Check() {
            string hashes=Local("static/资源校验.txt");
            if(!File.Exists(hashes)) return 2;
            var checkedFiles=new System.Collections.Generic.HashSet<string>(StringComparer.OrdinalIgnoreCase);
            using(var sha=SHA256.Create()) {
                foreach(string line in File.ReadAllLines(hashes,Encoding.UTF8)) {
                    if(line.Length<67) return 3;
                    string path=Local(line.Substring(66));
                    if(!File.Exists(path)) return 4;
                    using(var input=File.OpenRead(path)) {
                        string hex=BitConverter.ToString(sha.ComputeHash(input)).Replace("-","");
                        if(!hex.Equals(line.Substring(0,64),StringComparison.OrdinalIgnoreCase)) return 5;
                    }
                    if(!checkedFiles.Add(line.Substring(66))) return 6;
                }
            }
            return checkedFiles.IsSupersetOf(new[]{"知衡.exe","知衡.exe.config","desktop/WebView2Loader.dll","desktop/Microsoft.Web.WebView2.Core.dll","desktop/Microsoft.Web.WebView2.WinForms.dll","media/art/hero.jpg","static/app.js","static/style.css","使用指南.html","开始复习.html"}) ? 0 : 6;
        }
        internal static void Failure(string what, Exception ex) {
            Exit=1;
            if(Testing) {
                try { File.AppendAllText(Path.Combine(QA,"test.log"),"FAIL  "+what+"\r\n"+ex+"\r\n",Encoding.UTF8); } catch {}
                return;
            }
            MessageBox.Show(what+"\r\n\r\n"+ex.Message,Title,MessageBoxButtons.OK,MessageBoxIcon.Warning);
        }
        static int Run() {
            CoreWebView2Environment.SetLoaderDllFolderPath(Local("desktop"));
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.SetUnhandledExceptionMode(UnhandledExceptionMode.CatchException);
            Application.ThreadException+=delegate(object s,ThreadExceptionEventArgs e) {
                Failure("应用遇到问题，请重新打开知衡。",e.Exception);
                Application.Exit();
            };
            SetCurrentProcessExplicitAppUserModelID(Testing ? "Zhiheng.PhysicsLab.Tests" : "Zhiheng.PhysicsLab.Open");
            Data=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"ZhihengLabOpen");
            if(Testing) {
                string marker=Path.Combine(QA,"profile.id");
                var id=ResumeTest?Guid.ParseExact(File.ReadAllText(marker),"N"):Guid.NewGuid();
                Data=Path.Combine(QA,"profiles",id.ToString("N"));
                if(!ResumeTest)File.WriteAllText(marker,id.ToString("N"));
                if(ResumeTest&&!File.Exists(Path.Combine(Data,"进度备份.json")))throw new InvalidDataException("Missing test backup");
            }
            Directory.CreateDirectory(Data);
            if(!Directory.Exists(Local("media/video"))||!File.Exists(Local("media/art/hero.jpg")))
                throw new FileNotFoundException("没有找到 media 文件夹。请在完整解压的目录中运行知衡。");
            using(var win=new LabWindow(null,Resources.Home,null)) Application.Run(win);
            if(Testing&&TestBrowser!=0) {
                try {using(var runtime=System.Diagnostics.Process.GetProcessById(TestBrowser))runtime.WaitForExit(6500);}
                catch(ArgumentException) {} catch(InvalidOperationException) {}
            }
            return Exit;
        }
        [STAThread]
        static int Main(string[] args) {
            bool verify=args.Length==1 && args[0]=="--verify";
            try {
                if(verify) return Check();
                ResumeTest=args.Length==1 && args[0]=="--self-test-resume";
                Testing=ResumeTest||(args.Length==1 && args[0]=="--self-test");
                if(Testing) {
                    Directory.CreateDirectory(QA);
                    if(!ResumeTest)File.WriteAllText(Path.Combine(QA,"test.log"),"Windows desktop integration test\r\n",Encoding.UTF8);
                    return Run();
                }
                bool created;
                using(var instance=new Mutex(true,@"Local\Zhiheng.PhysicsLab.Open.B23C2A85",out created)) {
                    if(!created) {
                        // Only the already running study window handles this message.
                        foreach(var process in System.Diagnostics.Process.GetProcessesByName("知衡")) {
                            using(process) {
                                try {
                                    if(process.Id!=System.Diagnostics.Process.GetCurrentProcess().Id &&
                                       process.MainWindowHandle!=IntPtr.Zero) {
                                        AllowSetForegroundWindow(process.Id);
                                        PostMessage(process.MainWindowHandle,ShowMessage,IntPtr.Zero,IntPtr.Zero);
                                    }
                                } catch(InvalidOperationException) {}
                            }
                        }
                        return 0;
                    }
                    try {return Run();} finally {instance.ReleaseMutex();}
                }
            } catch(Exception e) {
                if(!verify) Failure("无法启动桌面应用。请保留 desktop、media 文件夹及知衡.exe.config，确保系统已安装 Microsoft Edge WebView2 运行时。",e);
                return 7;
            }
        }
    }
}
