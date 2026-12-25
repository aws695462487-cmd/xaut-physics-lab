using System;
using System.IO;
using System.Reflection;
using System.Text;
using System.Text.RegularExpressions;
using Microsoft.Web.WebView2.Core;

namespace Zhiheng {
    // The content origin is resolved in-process. No HTTP listener or web site is needed.
    internal static class Resources {
        internal const string AppHost="study.zhiheng.example";
        internal const string Films="films.zhiheng.example";
        internal const string Home="https://"+AppHost+"/";
        internal const string Guide=Home+"使用指南.html";
        static readonly Regex media=new Regex(@"^media/(?:(?:art|photos|report)/[a-z0-9_]+\.jpg|pdf/[0-9]{2}\.pdf)$",RegexOptions.CultureInvariant);
        static readonly Regex film=new Regex(@"^/[0-9]{2}\.mp4$",RegexOptions.CultureInvariant);
        internal static string PathOf(string url) {
            Uri u;
            if(String.IsNullOrEmpty(url)||!Uri.TryCreate(url,UriKind.Absolute,out u)||u.Scheme!="https"||
                !u.IsDefaultPort||u.Host!=AppHost||u.UserInfo!=""||u.Query!="")return null;
            return Uri.UnescapeDataString(u.AbsolutePath.Substring(1));
        }
        internal static bool IsMain(string p) {return p==""||p=="开始复习.html";}
        internal static bool IsDocument(string p) {
            return p!=null && (p=="使用指南.html"||p=="考前速查.pdf"||p=="纸笔短卷.pdf"||
                p=="短卷解析.pdf"||p=="实拍认机自测卡.pdf"||media.IsMatch(p));
        }
        internal static void Install(CoreWebView2 core) {
            // The runtime serves seekable MP4 files directly, including byte-range requests.
            core.SetVirtualHostNameToFolderMapping(Films,Program.Local("media/video"),CoreWebView2HostResourceAccessKind.DenyCors);
            core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All,CoreWebView2WebResourceRequestSourceKinds.All);
            core.WebResourceRequested+=delegate(object sender,CoreWebView2WebResourceRequestedEventArgs e) {
                string url=e.Request.Uri;
                if(url.StartsWith("blob:"+Home,StringComparison.Ordinal)||url.StartsWith("data:",StringComparison.Ordinal))return;
                Uri u;
                if(Uri.TryCreate(url,UriKind.Absolute,out u)&&u.Scheme=="https"&&u.IsDefaultPort&&u.Host==Films&&film.IsMatch(u.AbsolutePath))return;
                if(!url.StartsWith("https:",StringComparison.Ordinal)&&!url.StartsWith("http:",StringComparison.Ordinal))return;
                string key=PathOf(url);
                try {
                    string ext=null,mime=null;
                    Stream stream=null;
                    string headers="Cache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\n";
                    if(key!=null && e.Request.Method=="GET") {
                        if(IsMain(key)){ext="Home";mime="text/html; charset=utf-8";}
                        else if(key=="使用指南.html"){ext="Guide";mime="text/html; charset=utf-8";}
                        else if(key=="static/app.js"){ext="Client";mime="application/javascript; charset=utf-8";}
                        else if(key=="static/style.css"){ext="Style";mime="text/css; charset=utf-8";}
                        else if(key=="static/mark.svg"||key=="favicon.ico"){ext="Mark";mime="image/svg+xml";}
                        else if(IsDocument(key)) {
                            mime=key.EndsWith(".pdf") ? "application/pdf" : "image/jpeg";
                            stream=File.Open(Program.Local(key),FileMode.Open,FileAccess.Read,FileShare.Read);
                            if(mime=="application/pdf")headers+="Content-Disposition: inline; filename*=UTF-8''"+Uri.EscapeDataString(Path.GetFileName(key))+"\r\n";
                        }
                        if(ext!=null)stream=Assembly.GetExecutingAssembly().GetManifestResourceStream(ext);
                    }
                    if(stream!=null) {
                        if(ext=="Home"||ext=="Guide")
                            headers+="Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src https://"+Films+"; font-src 'self' data:; base-uri 'none'; form-action 'none'\r\n";
                        headers+="Content-Type: "+mime+"\r\nContent-Length: "+stream.Length;
                        e.Response=core.Environment.CreateWebResourceResponse(stream,200,"OK",headers);
                        return;
                    }
                } catch(IOException) {} catch(UnauthorizedAccessException) {}
                e.Response=core.Environment.CreateWebResourceResponse(new MemoryStream(Encoding.UTF8.GetBytes("未找到资料。请检查离线包的内容是否完整。")),404,"Not Found","Content-Type: text/plain; charset=utf-8");
            };
        }
    }
}
