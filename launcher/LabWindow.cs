using System;
using System.IO;
using System.Text;
using System.Drawing;
using System.Windows.Forms;
using System.Threading.Tasks;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace Zhiheng {
    internal sealed partial class LabWindow : Form {
        readonly LabWindow parentLab;
        readonly string startUrl;
        readonly WebView2 view;
        readonly Timer backupTimer=new Timer();
        readonly Label status;
        CoreWebView2Environment engine;
        CoreWebView2 Core {get {return view.CoreWebView2;}}
        bool full,closing,allowClose,writing,ready;
        Rectangle lastBounds;
        FormWindowState lastState;
        string previousSnapshot;
        internal bool IsStudy {get {return parentLab==null;}}
        string WindowFile {get {return Path.Combine(Program.Data,"window.txt");}}
        string BackupFile {get {return Path.Combine(Program.Data,"进度备份.json");}}
        static readonly Color Green=Color.FromArgb(9,83,71);
        static readonly Color Paper=Color.FromArgb(245,246,243);
        [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr handle,int attribute,ref int value,int size);
        [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr hwnd);

        public LabWindow(LabWindow owner,string url,CoreWebView2Environment runtime) {
            parentLab=owner;startUrl=url;engine=runtime;
            Text=Program.Title;
            BackColor=Paper;
            Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            MinimumSize=new Size(700,500);
            StartPosition=FormStartPosition.Manual;
            AutoScaleMode=AutoScaleMode.None;
            var area=(IsStudy?Screen.FromPoint(Cursor.Position):Screen.FromControl(owner)).WorkingArea;
            int width=Math.Min(IsStudy?2300:1530,(int)(area.Width*(IsStudy?0.87:0.80)));
            int height=Math.Min(IsStudy?1370:1290,(int)(area.Height*0.90));
            Bounds=new Rectangle(area.Left+(area.Width-width)/2,area.Top+(area.Height-height)/2,width,height);
            if(IsStudy&&!Program.Testing)RestoreBoundsFromDisk(area);
            if(Program.Testing) {
                ShowInTaskbar=false;
                Location=new Point(-24000,-24000);
                ClientSize=IsStudy?new Size(1440,900):new Size(1100,800);
            }
            status=new Label {Text="知衡    ·    正在准备实验室",ForeColor=Green,Font=new Font("Microsoft YaHei UI",15f,FontStyle.Bold),
                Dock=DockStyle.Fill,TextAlign=ContentAlignment.MiddleCenter,BackColor=Paper};
            view=new WebView2 {Dock=DockStyle.Fill,DefaultBackgroundColor=Paper,AllowExternalDrop=false};
            Controls.Add(view);
            Controls.Add(status);status.BringToFront();
            Shown+=Start;
            FormClosing+=BeforeClose;
            FormClosed+=delegate {backupTimer.Dispose();};
        }
        protected override void OnHandleCreated(EventArgs e) {
            base.OnHandleCreated(e);
            try {
                int bar=ColorTranslator.ToWin32(Green),ink=ColorTranslator.ToWin32(Color.White);
                DwmSetWindowAttribute(Handle,35,ref bar,4);
                DwmSetWindowAttribute(Handle,36,ref ink,4);
            } catch(DllNotFoundException) {}
        }
        protected override void WndProc(ref Message m) {
            if(m.Msg==Program.ShowMessage && IsStudy && !Program.Testing) {
                if(WindowState==FormWindowState.Minimized)WindowState=FormWindowState.Normal;
                Activate();SetForegroundWindow(Handle);view.Focus();
                return;
            }
            base.WndProc(ref m);
        }
        void RestoreBoundsFromDisk(Rectangle area) {
            if(!File.Exists(WindowFile)) {
                WindowState=FormWindowState.Maximized;
                return;
            }
            try {
                string[] b=File.ReadAllText(WindowFile).Split(',');
                if(b.Length!=5)return;
                Rectangle saved=new Rectangle(int.Parse(b[0]),int.Parse(b[1]),int.Parse(b[2]),int.Parse(b[3]));
                var work=Screen.FromRectangle(saved).WorkingArea;
                if(saved.Width>=700&&saved.Height>=500&&work.Contains(new Rectangle(saved.X+32,saved.Y+6,150,16)))
                    Bounds=new Rectangle(saved.X,saved.Y,Math.Min(saved.Width,work.Width),Math.Min(saved.Height,work.Height));
                if(b[4]=="1")WindowState=FormWindowState.Maximized;
            } catch(Exception) {}
        }
        void ChangeFullScreen(bool requested) {
            if(requested==full)return;
            full=requested;
            if(full) {
                lastState=WindowState;lastBounds=WindowState==FormWindowState.Normal?Bounds:RestoreBounds;
                var area=Screen.FromControl(this).Bounds;
                WindowState=FormWindowState.Normal;
                FormBorderStyle=FormBorderStyle.None;Bounds=area;
            } else {
                WindowState=FormWindowState.Normal;FormBorderStyle=FormBorderStyle.Sizable;
                Bounds=lastBounds;WindowState=lastState;
            }
        }
        async void Start(object sender,EventArgs args) {
            try {
                if(engine==null) {
                    var opts=new CoreWebView2EnvironmentOptions();
                    opts.Language="zh-CN";
                    engine=await CoreWebView2Environment.CreateAsync(null,Path.Combine(Program.Data,"Runtime"),opts);
                }
                if(IsDisposed||closing)return;
                await view.EnsureCoreWebView2Async(engine);
                if(IsDisposed||closing)return;
                Configure();
                Core.Navigate(startUrl);
                if(IsStudy&&Program.Testing){Program.TestBrowser=(int)Core.BrowserProcessId;await SelfTest();}
            } catch(Exception e) {
                if(IsDisposed||closing)return;
                Program.Failure("应用启动失败。请检查 WebView2 运行时及本机存储空间。",e);
                allowClose=true;Close();
            }
        }
        void Configure() {
            var c=Core;
            Resources.Install(c);
            c.IsMuted=Program.Testing;
            c.Profile.PreferredColorScheme=CoreWebView2PreferredColorScheme.Light;
            var s=c.Settings;
            s.IsStatusBarEnabled=false;s.AreDevToolsEnabled=false;s.AreDefaultContextMenusEnabled=false;
            s.AreBrowserAcceleratorKeysEnabled=false;s.IsSwipeNavigationEnabled=false;
            s.IsGeneralAutofillEnabled=false;s.IsPasswordAutosaveEnabled=false;
            s.IsWebMessageEnabled=true;
            c.PermissionRequested+=delegate(object o,CoreWebView2PermissionRequestedEventArgs a) {a.State=CoreWebView2PermissionState.Deny;};
            c.NavigationStarting+=Navigation;
            c.NewWindowRequested+=delegate(object o,CoreWebView2NewWindowRequestedEventArgs a) {
                a.Handled=true;
                var u=a.Uri;
                if(Resources.IsDocument(Resources.PathOf(u)))Later(delegate {OpenReference(u);});
            };
            c.NavigationCompleted+=delegate(object o,CoreWebView2NavigationCompletedEventArgs a) {
                if(a.IsSuccess) {
                    ready=true;status.Hide();view.Focus();RefreshCaption();
                } else if(a.WebErrorStatus!=CoreWebView2WebErrorStatus.OperationCanceled) {
                    status.Text="载入失败，请检查本机资料目录。";status.Show();status.BringToFront();
                }
            };
            c.DocumentTitleChanged+=delegate {RefreshCaption();};
            c.ContainsFullScreenElementChanged+=delegate {ChangeFullScreen(c.ContainsFullScreenElement);};
            c.WebMessageReceived+=OnMessage;
            c.DownloadStarting+=OnDownload;
            c.ProcessFailed+=delegate(object o,CoreWebView2ProcessFailedEventArgs a) {
                if(closing||a.ProcessFailedKind!=CoreWebView2ProcessFailedKind.RenderProcessExited)return;
                Later(delegate {if(!closing)c.Reload();});
            };
            if(IsStudy&&!Program.Testing) {
                backupTimer.Interval=180000;
                backupTimer.Tick+=async delegate {await Snapshot(false);};
                backupTimer.Start();
            }
        }
        void Later(Action job) {
            if(!IsDisposed&&IsHandleCreated)BeginInvoke(new Action(delegate {if(!IsDisposed&&!closing)job();}));
        }
        void RefreshCaption() {
            var name=Core.DocumentTitle;
            if(IsStudy) {
                if(String.IsNullOrEmpty(name)||!name.EndsWith(" · 知衡"))Text=Program.Title;
                else Text=Program.Title+"　｜　"+name.Replace(" · 知衡","");
            } else {
                var key=Resources.PathOf(startUrl);
                Text="知衡　｜　"+(key=="使用指南.html"?"使用指南":key.EndsWith(".jpg")?"设备实拍与原页":Path.GetFileName(key));
            }
        }
        void Navigation(object sender,CoreWebView2NavigationStartingEventArgs a) {
            string key=Resources.PathOf(a.Uri),url=a.Uri;
            if(Resources.IsMain(key)) {
                if(IsStudy)return;
                a.Cancel=true;
                string fragment=new Uri(url).Fragment;
                Later(delegate {
                    parentLab.Core.Navigate(Resources.Home+(fragment==""?"#home":fragment));
                    parentLab.Activate();Close();
                });
                return;
            }
            if(Resources.IsDocument(key)) {
                if(!IsStudy&&Resources.PathOf(startUrl)==key)return;
                a.Cancel=true;
                Later(delegate {OpenReference(url);});
                return;
            }
            a.Cancel=true;
        }
        void OpenReference(string url) {
            var root=parentLab??this;
            if(!Resources.IsDocument(Resources.PathOf(url)))return;
            foreach(Form form in root.OwnedForms) {
                var old=form as LabWindow;
                if(old!=null&&new Uri(old.startUrl).AbsoluteUri==new Uri(url).AbsoluteUri&&!old.IsDisposed) {
                    if(old.WindowState==FormWindowState.Minimized)old.WindowState=FormWindowState.Normal;
                    old.Activate();return;
                }
            }
            var doc=new LabWindow(root,url,engine);
            doc.Show(root);
        }
        void OnMessage(object sender,CoreWebView2WebMessageReceivedEventArgs a) {
            if(!IsStudy||!Resources.IsMain(Resources.PathOf(a.Source)))return;
            string action;
            try {action=a.TryGetWebMessageAsString();} catch(ArgumentException){return;}
            Later(delegate {
                if(action!=null&&action.StartsWith("coach:",StringComparison.Ordinal)){CoachMessage(action);return;}
                switch(action) {
                    case "guide":OpenReference(Resources.Guide);break;
                    case "back":if(Core.CanGoBack)Core.GoBack();break;
                    case "forward":if(Core.CanGoForward)Core.GoForward();break;
                    case "print":if(!Program.Testing)Core.ShowPrintUI(CoreWebView2PrintDialogKind.System);break;
                    case "zoom+":view.ZoomFactor=Math.Min(2.0,view.ZoomFactor+0.1);break;
                    case "zoom-":view.ZoomFactor=Math.Max(0.6,view.ZoomFactor-0.1);break;
                    case "zoom0":view.ZoomFactor=1;break;
                    case "recover":
                        try {
                            if(File.Exists(BackupFile)&&new FileInfo(BackupFile).Length<64000000)
                                Core.PostWebMessageAsString("recover:"+File.ReadAllText(BackupFile,Encoding.UTF8));
                            else Core.PostWebMessageAsString("unavailable");
                        } catch(IOException){Core.PostWebMessageAsString("unavailable");}
                        catch(UnauthorizedAccessException){Core.PostWebMessageAsString("unavailable");}
                        break;
                }
            });
        }
        void OnDownload(object sender,CoreWebView2DownloadStartingEventArgs a) {
            var deferral=a.GetDeferral();
            a.Handled=true;
            string filename=Path.GetFileName(a.ResultFilePath);
            string ext=Path.GetExtension(filename).ToLowerInvariant();
            string uri=a.DownloadOperation.Uri;
            bool allowed=uri.StartsWith("blob:"+Resources.Home,StringComparison.Ordinal)||Resources.IsDocument(Resources.PathOf(uri));
            string kind=ext==".json"?"知衡学习存档":ext==".csv"?"实验数据":ext==".html"?"实验报告":ext==".pdf"?"PDF 文档":ext==".jpg"?"实拍照片":null;
            if(!allowed||kind==null||closing) {a.Cancel=true;deferral.Complete();return;}
            BeginInvoke(new Action(delegate {
                try {
                    if(Program.Testing) {
                        a.ResultFilePath=Path.Combine(Program.Data,"export"+ext);
                        return;
                    }
                    using(var d=new SaveFileDialog()) {
                        d.Title="保存"+kind;d.FileName=filename;
                        d.DefaultExt=ext.TrimStart('.');d.Filter=kind+"|*"+ext;
                        d.OverwritePrompt=true;d.AddExtension=true;d.RestoreDirectory=true;
                        if(d.ShowDialog(this)==DialogResult.OK)a.ResultFilePath=d.FileName;
                        else a.Cancel=true;
                    }
                } catch(Exception){a.Cancel=true;}
                finally {deferral.Complete();}
            }));
        }
        async Task<bool> Snapshot(bool final) {
            if(!ready||!IsStudy||Core==null)return true;
            if(writing&&!final)return true;
            try {
                writing=true;
                var task=Core.ExecuteScriptAsync("window.zhihengSnapshot?.("+(final?"true":"false")+")");
                if(await Task.WhenAny(task,Task.Delay(4000))!=task)return false;
                string json=await task;
                if(String.IsNullOrEmpty(json)||json=="null"||json==previousSnapshot)return true;
                if(!json.StartsWith("{")||!json.EndsWith("}")||json.Length>64000000)return false;
                string temp=BackupFile+".tmp";
                File.WriteAllText(temp,json,new UTF8Encoding(false));
                if(File.Exists(BackupFile))File.Replace(temp,BackupFile,null);
                else File.Move(temp,BackupFile);
                previousSnapshot=json;
                return true;
            } catch(Exception) {return false;}
            finally {writing=false;}
        }
        async void BeforeClose(object sender,FormClosingEventArgs args) {
            if(!IsStudy||allowClose)return;
            if(closing){args.Cancel=true;return;}
            closing=true;backupTimer.Stop();
            bool cancelable=args.CloseReason==CloseReason.UserClosing;
            if(!Program.Testing) {
                if(full)ChangeFullScreen(false);
                var b=WindowState==FormWindowState.Normal?Bounds:RestoreBounds;
                try {File.WriteAllText(WindowFile,String.Join(",",b.X,b.Y,b.Width,b.Height,WindowState==FormWindowState.Maximized?1:0));}catch(Exception){}
            }
            if(!ready||!cancelable)return;
            args.Cancel=true;
            bool saved=await Snapshot(true);
            if(Program.Testing&&!saved)Program.Failure("close snapshot",new IOException("snapshot failed"));
            if(!saved&&!Program.Testing) {
                if(MessageBox.Show(this,"未能写入自动备份。你可以先在「存档与设置」中手动导出存档。仍要关闭吗？",Program.Title,MessageBoxButtons.YesNo,MessageBoxIcon.Warning)==DialogResult.No) {
                    backupTimer.Start();closing=false;return;
                }
            }
            allowClose=true;
            if(!IsDisposed)BeginInvoke(new Action(Close));
        }
    }
}
