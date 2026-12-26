using System; using System.Collections.Generic; using System.Diagnostics; using System.Drawing; using System.IO; using System.IO.Pipes; using System.Management;
using System.Runtime.InteropServices; using System.Text; using System.Threading; using System.Threading.Tasks; using System.Web.Script.Serialization; using System.Windows.Forms;
using Microsoft.Web.WebView2.Core; using Microsoft.Win32;
using Dic = System.Collections.Generic.Dictionary<string, object>;
[assembly: System.Reflection.AssemblyTitle("K3rn")] [assembly: System.Reflection.AssemblyProduct("K3rn")] [assembly: System.Reflection.AssemblyVersion("1.9.0.0")]

static class Win {
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] public struct DD { public int cb;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string Nombre; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string Desc;
    public int Flags; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string Id; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string Clave; }
  [StructLayout(LayoutKind.Sequential)] public struct ULTIMA { public int cb; public uint tick; }
  public delegate bool Enum(IntPtr h, IntPtr l);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindow(string c, string t);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindowEx(IntPtr p, IntPtr a, string c, string t);
  [DllImport("user32.dll")] public static extern IntPtr SendMessageTimeout(IntPtr h, uint m, IntPtr w, IntPtr l, uint f, uint t, out IntPtr r);
  [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int w, int al, uint f);
  [DllImport("user32.dll")] public static extern bool SetLayeredWindowAttributes(IntPtr h, uint k, byte a, uint f);
  [DllImport("user32.dll")] public static extern int MapWindowPoints(IntPtr a, IntPtr b, ref RECT r, int n);
  [DllImport("user32.dll")] public static extern bool EnumWindows(Enum e, IntPtr l);
  [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr h);
  [StructLayout(LayoutKind.Sequential)] struct MONITOR { public int cb; public RECT Todo, Trabajo; public int Flags; }
  [DllImport("user32.dll")] static extern IntPtr MonitorFromRect(ref RECT r, int f);
  [DllImport("user32.dll")] static extern bool GetMonitorInfo(IntPtr h, ref MONITOR m);
  // Area libre de una pantalla, preguntada en el momento. Screen.WorkingArea guarda la referencia al monitor, y cuando Windows la renueva
  // devuelve 0x0: ahi cualquier ventana maximizada en la pantalla de al lado "tapaba" a esta y se congelaban las dos (24/12/2026).
  public static Rectangle Trabajo(Rectangle b) { RECT r = new RECT { L = b.Left, T = b.Top, R = b.Right, B = b.Bottom }; MONITOR m = new MONITOR(); m.cb = Marshal.SizeOf(m); if (!GetMonitorInfo(MonitorFromRect(ref r, 2), ref m)) return b;
    Rectangle t = Rectangle.Intersect(b, Rectangle.FromLTRB(m.Trabajo.L, m.Trabajo.T, m.Trabajo.R, m.Trabajo.B)); return t.Width < 50 || t.Height < 50 ? b : t; }
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, IntPtr p);
  [DllImport("user32.dll")] public static extern bool AttachThreadInput(uint a, uint b, bool si);
  [DllImport("kernel32.dll")] public static extern uint GetCurrentThreadId();
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool AllowSetForegroundWindow(int p);
  [DllImport("user32.dll")] public static extern int GetDpiForWindow(IntPtr h);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern bool EnumDisplayDevices(string d, int i, ref DD x, int f);
  [DllImport("user32.dll")] public static extern bool GetLastInputInfo(ref ULTIMA u);
  [DllImport("user32.dll")] public static extern bool SystemParametersInfo(int a, int p, out int v, int f);
  [DllImport("user32.dll")] public static extern bool SystemParametersInfo(int a, int p, IntPtr v, int f);
  [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int a, out int v, int n);
  [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr h, int a, out RECT v, int n);
  [DllImport("dwmapi.dll")] public static extern int DwmSetWindowAttribute(IntPtr h, int a, ref int v, int n);
}

// Una pantalla: la clave es la ruta del dispositivo, no "DISPLAY1" ni "principal", que cambian de un arranque a otro.
class Pantalla { public string Id, Nombre; public Screen S; }

// Al colgar una ventana del escritorio, Windows une la entrada de ese hilo con la del Explorador. Con los fondos en el hilo de la
// interfaz, cada vez que K3rn estaba ocupado el escritorio no tomaba los clics en ningun monitor (24/12/2026: 4 s trabado = 4 s sin
// escritorio). Por eso viven en un hilo aparte, que solo atiende mensajes y nunca espera a nadie.
static class Escritorio {
  static SynchronizationContext ctx;
  public static void Hacer(Action a) {
    if (ctx == null) { ManualResetEvent listo = new ManualResetEvent(false); Thread h = new Thread(() => { WindowsFormsSynchronizationContext.AutoInstall = false; WindowsFormsSynchronizationContext c = new WindowsFormsSynchronizationContext(); SynchronizationContext.SetSynchronizationContext(c); ctx = c; listo.Set(); Application.Run(); }); h.SetApartmentState(ApartmentState.STA); h.IsBackground = true; h.Name = "escritorio"; h.Start(); listo.WaitOne(); }
    Exception mal = null; ctx.Send(delegate { try { a(); } catch (Exception e) { mal = e; } }, null); if (mal != null) throw mal; }
}

class Fondo : NativeWindow {
  public Pantalla P; public Lienzo L; public CoreWebView2Controller Ctrl; bool? tapado; bool dormido, cargado; int intentos; System.Windows.Forms.Timer reintento;
  public Fondo(Pantalla p, IntPtr padre, IntPtr iconos, bool nativo) {
    P = p; Rectangle b = p.S.Bounds; Win.RECT r = new Win.RECT { L = b.Left, T = b.Top, R = b.Right, B = b.Bottom }; Win.MapWindowPoints(IntPtr.Zero, padre, ref r, 2);
    // Capa opaca (WS_EX_LAYERED): desde Windows 11 24H2 Progman no tiene superficie propia y una hija comun no se dibuja.
    CreateHandle(new CreateParams { Caption = "K3rn fondo", Parent = padre, X = r.L, Y = r.T, Width = b.Width, Height = b.Height, Style = unchecked((int)(nativo ? 0x5E000000 : 0x56000000)), ExStyle = 0x08080000 });
    Win.SetLayeredWindowAttributes(Handle, 0, 255, 2); Win.SetWindowPos(Handle, iconos, 0, 0, 0, 0, 0x13); // justo debajo de los iconos
    // Deshabilitada (WS_DISABLED), como la del propio Windows: no recibe clics ni foco. Y se suelta la entrada compartida.
    if (nativo) Win.AttachThreadInput(Win.GetCurrentThreadId(), Win.GetWindowThreadProcessId(padre, IntPtr.Zero), false);
  }
  public Fondo(Pantalla p) { // protector de pantalla: ventana suelta, por encima de todo
    P = p; Rectangle b = p.S.Bounds; CreateHandle(new CreateParams { Caption = "K3rn protector", X = b.X, Y = b.Y, Width = b.Width, Height = b.Height, Style = unchecked((int)0x92000000), ExStyle = 0x8 });
  }
  protected override void WndProc(ref Message m) { if (L != null && m.Msg == 0x14) { m.Result = (IntPtr)1; return; } base.WndProc(ref m); } // sin borrar a negro entre cuadros
  public async Task Abrir(CoreWebView2Environment env) {
    try {
      Ctrl = await env.CreateCoreWebView2ControllerAsync(Handle); Ctrl.DefaultBackgroundColor = Color.Black;
      // Pixeles fisicos: en pantallas al 150 o 200 % el ASCII saldria borroso.
      Ctrl.ShouldDetectMonitorScaleChanges = false; Ctrl.BoundsMode = CoreWebView2BoundsMode.UseRawPixels; Ctrl.RasterizationScale = 1; Ctrl.Bounds = new Rectangle(0, 0, P.S.Bounds.Width, P.S.Bounds.Height);
      Nucleo.Asegurar(Ctrl.CoreWebView2); CoreWebView2 w = Ctrl.CoreWebView2;
      w.NavigationCompleted += delegate { cargado = true; tapado = null; Mandar(); }; w.ProcessFailed += delegate { K3rn.Reiniciar(); }; w.Navigate("https://k3rn.example/fondo.html");
    } catch (Exception e) {
      if (K3rn.Saliendo) return; K3rn.Log("intento " + intentos + ": " + e.Message); if (Ctrl != null) { try { Ctrl.Close(); } catch { } Ctrl = null; } if (++intentos > 5) return;
      reintento = new System.Windows.Forms.Timer { Interval = 2000 }; reintento.Tick += async delegate { reintento.Dispose(); await Abrir(await Nucleo.Entorno(true)); }; reintento.Start();
    }
  }
  public void Mandar() { if (L != null) { L.Poner(Config.FondoDe(P)); return; } if (cargado && Ctrl != null) Ctrl.CoreWebView2.PostWebMessageAsJson(K3rn.Json.Serialize(new Dic { { "t", "fondo" }, { "fondo", Config.FondoDe(P) }, { "fps", Config.Num("fps", 30) }, { "mascota", K3rn.MascotaPara(P) } })); }
  // Con un juego encima se suspende el navegador entero. Solo en la pantalla tapada: en la otra se congela
  // el ultimo cuadro, porque suspender la dejaria en negro.
  public async void Dormir(bool v) {
    if (L != null) return; // el motor nativo en pausa ya no gasta nada
    if (Ctrl == null || !cargado || dormido == v) return; dormido = v;
    try { if (v) { Ctrl.IsVisible = false; Ctrl.CoreWebView2.MemoryUsageTargetLevel = CoreWebView2MemoryUsageTargetLevel.Low; await Ctrl.CoreWebView2.TrySuspendAsync(); }
      if (!dormido) { Ctrl.CoreWebView2.Resume(); Ctrl.CoreWebView2.MemoryUsageTargetLevel = CoreWebView2MemoryUsageTargetLevel.Normal; Ctrl.IsVisible = true; tapado = null; Mandar(); } } catch (Exception e) { K3rn.Log(e.Message); }
  }
  public void Pausa(bool v) { if (L != null) { if (L.Quieto != v) { L.Quieto = v; K3rn.Pinta.Despertar(); } return; } if (Ctrl == null || !cargado || dormido || tapado == v) return; tapado = v; try { Ctrl.CoreWebView2.PostWebMessageAsJson(v ? "{\"t\":\"pausa\"}" : "{\"t\":\"sigue\"}"); } catch (Exception e) { K3rn.Log(e.Message); } }
  public void Cerrar() { if (reintento != null) reintento.Dispose(); if (Ctrl != null) try { Ctrl.Close(); } catch { } DestroyHandle(); }
}

static class Nucleo {
  static CoreWebView2Environment env; public static string Datos;
  public static async Task<CoreWebView2Environment> Entorno(bool nuevo) {
    if (env == null || nuevo) env = await CoreWebView2Environment.CreateAsync(null, Datos, new CoreWebView2EnvironmentOptions("--disable-features=CalculateNativeWinOcclusion --disable-background-timer-throttling --disable-background-networking --disable-component-update"));
    return env; }
  // La app solo muestra sus propios archivos: nada de navegar afuera ni abrir ventanas.
  public static void Asegurar(CoreWebView2 w) {
    w.Settings.AreDefaultContextMenusEnabled = false; w.Settings.AreDevToolsEnabled = false; w.Settings.IsStatusBarEnabled = false; w.Settings.IsZoomControlEnabled = false; w.Settings.IsGeneralAutofillEnabled = false; w.Settings.IsReputationCheckingRequired = false;
    w.SetVirtualHostNameToFolderMapping("k3rn.example", Path.Combine(K3rn.Dir, "ui"), CoreWebView2HostResourceAccessKind.Deny);
    w.NavigationStarting += (s, e) => { if (!e.Uri.StartsWith("https://k3rn.example/")) e.Cancel = true; }; w.NewWindowRequested += (s, e) => { e.Handled = true; if (e.Uri == K3rn.WEB || e.Uri.StartsWith(K3rn.WEB + "/")) Process.Start(e.Uri); };
  }
}

static class Config {
  public static Dic D = new Dic(); static string Ruta { get { return Path.Combine(K3rn.Perfil, "config.json"); } }
  public static void Leer() { try { if (File.Exists(Ruta)) D = K3rn.Json.Deserialize<Dic>(File.ReadAllText(Ruta)) ?? new Dic(); } catch (Exception e) { K3rn.Log("config: " + e.Message); try { File.Copy(Ruta, Ruta + ".roto", true); } catch { } D = new Dic(); } }
  // Se escribe aparte y se reemplaza: un corte de luz a mitad de camino no deja la configuracion vacia.
  public static void Guardar() { try { string t = Ruta + ".tmp"; File.WriteAllText(t, K3rn.Json.Serialize(D)); if (File.Exists(Ruta)) File.Replace(t, Ruta, null); else File.Move(t, Ruta); } catch (Exception e) { K3rn.Log("guardar: " + e.Message); } }
  public static Dic Sub(string k) { object o; if (!D.TryGetValue(k, out o) || !(o is Dic)) D[k] = o = new Dic(); return (Dic)o; }
  public static object Aj(string k, object def) { object o; return Sub("ajustes").TryGetValue(k, out o) && o != null ? o : def; }
  public static bool Si(string k, bool def) { object o = Aj(k, def); return o is bool ? (bool)o : def; }
  public static int Num(string k, int def) { try { return Convert.ToInt32(Aj(k, def)); } catch { return def; } }
  public static object FondoDe(Pantalla p) { object o; if (Sub("fondos").TryGetValue(p.Id, out o) && o != null) return o; return new Dic { { "id", p.S.Primary ? "etiqueta" : "tormenta" } }; }
}

static class Pantallas {
  public static List<Pantalla> Lista() {
    Dictionary<string, string> nom = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
    try { HashSet<string> internas = new HashSet<string>(); foreach (ManagementObject m in new ManagementObjectSearcher("root\\wmi", "SELECT InstanceName,VideoOutputTechnology FROM WmiMonitorConnectionParams").Get()) { uint v = Convert.ToUInt32(m["VideoOutputTechnology"]); if (v == 0x80000000 || v == 11 || v == 13 || v == 6) internas.Add((string)m["InstanceName"]); }
      foreach (ManagementObject m in new ManagementObjectSearcher("root\\wmi", "SELECT InstanceName,UserFriendlyName FROM WmiMonitorID").Get()) { string i = (string)m["InstanceName"]; ushort[] u = m["UserFriendlyName"] as ushort[]; StringBuilder b = new StringBuilder(); if (u != null) foreach (ushort c in u) if (c != 0) b.Append((char)c);
        string n = internas.Contains(i) ? "Pantalla integrada" : b.ToString().Trim(); if (n != "") nom[i.Substring(0, i.LastIndexOf('_') < 0 ? i.Length : i.LastIndexOf('_')).Replace('\\', '#')] = n; } } catch (Exception e) { K3rn.Log("pantallas: " + e.Message); }
    List<Pantalla> l = new List<Pantalla>(); int k = 1;
    foreach (Screen s in Screen.AllScreens) { Win.DD d = new Win.DD(); d.cb = Marshal.SizeOf(typeof(Win.DD)); string id = Win.EnumDisplayDevices(s.DeviceName, 0, ref d, 1) && !string.IsNullOrEmpty(d.Id) ? d.Id : s.DeviceName; string n = "Pantalla " + k++; foreach (KeyValuePair<string, string> x in nom) if (id.IndexOf(x.Key, StringComparison.OrdinalIgnoreCase) >= 0) n = x.Value; l.Add(new Pantalla { Id = id, Nombre = n, S = s }); }
    return l; }
}

// Ventana de control. Al cerrarla se libera su navegador: solo quedan los fondos.
class Ventana : Form {
  CoreWebView2Controller ctrl; bool lista; readonly Queue<string> cola = new Queue<string>();
  public Ventana() {
    Text = "K3rn"; Icon = K3rn.Icono; BackColor = Color.Black; StartPosition = FormStartPosition.CenterScreen; AutoScaleMode = AutoScaleMode.None; float e = 1; try { e = Win.GetDpiForWindow(Handle) / 96f; } catch { }
    Rectangle z = Win.Trabajo(Screen.PrimaryScreen.Bounds); Size = new Size(Math.Min((int)(1220 * e), z.Width - 40), Math.Min((int)(800 * e), z.Height - 40)); MinimumSize = new Size((int)(760 * e), (int)(520 * e)); int si = 1; try { Win.DwmSetWindowAttribute(Handle, 20, ref si, 4); } catch { }
    Resize += delegate { Ajustar(); }; Move += delegate { if (ctrl != null) ctrl.NotifyParentWindowPositionChanged(); }; FormClosed += delegate { if (ctrl != null) { ctrl.Close(); ctrl = null; } K3rn.CerroVentana(); };
  }
  void Ajustar() { if (ctrl == null) return; ctrl.IsVisible = WindowState != FormWindowState.Minimized; ctrl.Bounds = ClientRectangle; }
  public async void Abrir() {
    try { CoreWebView2Environment env = await Nucleo.Entorno(false); if (IsDisposed) return; ctrl = await env.CreateCoreWebView2ControllerAsync(Handle); if (IsDisposed) { ctrl.Close(); return; } ctrl.DefaultBackgroundColor = Color.Black; Nucleo.Asegurar(ctrl.CoreWebView2); Ajustar();
      ctrl.CoreWebView2.WebMessageReceived += (s, a) => { try { K3rn.Mensaje(K3rn.Json.Deserialize<Dic>(a.WebMessageAsJson), this); } catch (Exception e) { K3rn.Log("mensaje: " + e); } }; ctrl.CoreWebView2.ProcessFailed += delegate { Close(); }; ctrl.CoreWebView2.Navigate("https://k3rn.example/index.html"); ctrl.MoveFocus(CoreWebView2MoveFocusReason.Programmatic);
    } catch (Exception e) { K3rn.Log("ventana: " + e); MessageBox.Show(this, "No pude abrir la ventana de K3rn. Prueba de nuevo en unos segundos.", "K3rn"); } }
  public void Lista() { lista = true; while (cola.Count > 0) Enviar(cola.Dequeue()); }
  public void Enviar(object o) { Enviar(K3rn.Json.Serialize(o)); }
  void Enviar(string j) { if (!lista || ctrl == null) { cola.Enqueue(j); return; } ctrl.CoreWebView2.PostWebMessageAsJson(j); }
}

// Version nueva: la direccion es fija, y lo que se baja solo se ejecuta si su huella coincide con la publicada.
static class Novedad {
  static int ocupado; static string Base { get { string p = Environment.GetEnvironmentVariable("K3RN_ACTUALIZAR"); return p != null && p.StartsWith("file:///") ? p : K3rn.WEB + "/"; } } // solo para probar con archivos locales
  public static string Mia { get { return System.Reflection.Assembly.GetExecutingAssembly().GetName().Version.ToString(3); } }
  static void Paso(string p, string k = "texto", string v = "") { K3rn.Decir(new Dic { { "t", "version" }, { "paso", p }, { k, v } }); }
  static byte[] Bajar(string f) { System.Net.ServicePointManager.SecurityProtocol |= System.Net.SecurityProtocolType.Tls12; using (System.Net.WebClient c = new System.Net.WebClient()) { c.CachePolicy = new System.Net.Cache.RequestCachePolicy(System.Net.Cache.RequestCacheLevel.NoCacheNoStore); return c.DownloadData(Base + f); } }
  static Dic Publicada() { return (Dic)new JavaScriptSerializer().Deserialize<Dic>(Encoding.UTF8.GetString(Bajar("version.json")))["win"]; }
  static bool EsNueva(Dic d) { return new Version((string)d["version"]) > new Version(Mia); }
  static void Correr(Action a, string falla) { if (Interlocked.Exchange(ref ocupado, 1) == 1) return; Task.Run(() => { try { a(); } catch (Exception e) { K3rn.Log("actualizar: " + e.Message); Paso("error", "texto", falla); } finally { ocupado = 0; } }); }
  public static void Buscar() { Correr(() => { Dic d = Publicada(); if (EsNueva(d)) Paso("hay", "version", (string)d["version"]); else Paso("aldia"); }, "No pude buscar. Revisa tu conexión."); }
  public static void Instalar() { Correr(() => { Dic d = Publicada(); if (!EsNueva(d)) { Paso("aldia"); return; } Paso("bajando"); byte[] b = Bajar("descargas/K3rn-Setup.exe"); string h; using (System.Security.Cryptography.SHA256 s = System.Security.Cryptography.SHA256.Create()) h = BitConverter.ToString(s.ComputeHash(b)).Replace("-", "");
      if (!h.Equals((string)d["sha256"], StringComparison.OrdinalIgnoreCase)) throw new Exception("la huella no coincide: " + h);
      string c = Path.Combine(K3rn.Perfil, "actualizar"), f = Path.Combine(c, "K3rn-Setup.exe"); Directory.CreateDirectory(c); File.WriteAllBytes(f, b); Paso("instalando"); Process.Start(new ProcessStartInfo(f, "/S /ABRIR") { UseShellExecute = false, WorkingDirectory = c });
      Thread.Sleep(45000); throw new Exception("el instalador no cerro la app"); }, "No se pudo actualizar. Sigues con la versión " + Mia + "."); }
  public static void Limpiar() { try { string c = Path.Combine(K3rn.Perfil, "actualizar"); if (Directory.Exists(c)) Directory.Delete(c, true); } catch { } }
}

static class K3rn {
  public const string WEB = "https://k3rn.vercel.app"; const string RUN = @"Software\Microsoft\Windows\CurrentVersion\Run", ESCR = @"Control Panel\Desktop";
  public static readonly string Dir = AppDomain.CurrentDomain.BaseDirectory; public static string Perfil; public static bool Saliendo; public static Icon Icono; public static readonly JavaScriptSerializer Json = new JavaScriptSerializer { MaxJsonLength = 64000000 };
  public static Pintor Pinta; static readonly List<Fondo> fondos = new List<Fondo>(); static List<Pantalla> pantallas; static Ventana ventana; static NotifyIcon bandeja; static ToolStripMenuItem mPausa; static Mutex mutex; static bool manual, bloqueada, armando; static string firma; static SynchronizationContext hilo;
  public static void Log(string s) { try { string r = Path.Combine(Perfil, "k3rn.log"); if (File.Exists(r) && new FileInfo(r).Length > 300000) File.Delete(r); File.AppendAllText(r, DateTime.Now + " " + s + "\r\n"); } catch { } }

  [STAThread] static void Main(string[] args) {
    // WebView2 exige volver siempre al hilo de la interfaz, tambien en modo protector, que no crea controles antes del primer await.
    hilo = new WindowsFormsSynchronizationContext(); SynchronizationContext.SetSynchronizationContext(hilo); WindowsFormsSynchronizationContext.AutoInstall = false; Application.EnableVisualStyles();
    string a = args.Length > 0 ? args[0] : "", modo = a.ToLowerInvariant(), local = Environment.GetEnvironmentVariable("K3RN_PERFIL") ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "K3rn");
    Perfil = local; Directory.CreateDirectory(Perfil); Nucleo.Datos = Path.Combine(Perfil, "web"); Config.Leer();
    if (modo == "--oir") { Sonido.Probar(args[1]); return; } if (modo == "--medir") { LeerMotor(); Pintor.Medir(args[1], args.Length > 3 ? int.Parse(args[2]) : 2880, args.Length > 3 ? int.Parse(args[3]) : 1800); return; }
    try { Icono = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { Icono = SystemIcons.Application; }
    if (Application.ExecutablePath.EndsWith(".scr", StringComparison.OrdinalIgnoreCase)) { if (modo.StartsWith("/s")) { Protector(args.Length > 1 && args[1] == "/prueba"); return; } if (modo.StartsWith("/p")) return; Process.Start(Path.Combine(Dir, "K3rn.exe")); return; }
    if (modo == "--cerrar") { Avisar("salir"); return; } if (modo == "--desinstalar") { Avisar("salir"); Desinstalar(); return; }
    bool mio; mutex = new Mutex(false, "K3rn_unico" + Aparte); try { mio = mutex.WaitOne(modo == "--reinicio" ? 8000 : 0); } catch (AbandonedMutexException) { mio = true; }
    if (!mio) { Win.AllowSetForegroundWindow(-1); Avisar(modo == "--inicio" ? "" : "abrir " + a); return; }
    try { CoreWebView2Environment.GetAvailableBrowserVersionString(); } catch { if (MessageBox.Show("K3rn necesita Microsoft Edge WebView2, que en este equipo no esta instalado. ¿Abrir la pagina oficial de Microsoft para descargarlo?", "K3rn", MessageBoxButtons.YesNo) == DialogResult.Yes) Process.Start("https://go.microsoft.com/fwlink/p/?LinkId=2124703"); return; }
    // La prioridad baja va solo en el hilo que dibuja los fondos: en el proceso entero la heredaba la ventana y se sentia pesada.
    Task.Delay(20000).ContinueWith(x => Novedad.Limpiar()); Bandeja(); Escuchar(); SystemEvents.SessionSwitch += (o, e) => { if (e.Reason == SessionSwitchReason.SessionLock) bloqueada = true; else if (e.Reason == SessionSwitchReason.SessionUnlock) bloqueada = false; };
    System.Windows.Forms.Timer t = new System.Windows.Forms.Timer { Interval = 1000 }; t.Tick += delegate { Revisar(); }; t.Start(); pantallas = Pantallas.Lista(); Armar();
    if (modo != "--inicio" && !(modo == "--reinicio" && args.Length < 2)) Abrir(modo == "--reinicio" ? "" : a); Application.Run(); Cerrar();
  }
  static void Cerrar() { bandeja.Dispose(); if (Pinta != null) Pinta.Cerrar(); foreach (Fondo f in fondos) f.Cerrar(); }
  public static void Salir() { Saliendo = true; if (ventana != null) ventana.Close(); Application.Exit(); }
  public static void Reiniciar() { if (Saliendo) return; Saliendo = true; bandeja.Visible = false; try { mutex.ReleaseMutex(); } catch { } Process.Start(Application.ExecutablePath, "--reinicio" + (ventana != null ? " ventana" : "")); Environment.Exit(0); }

  static void LeerMotor() { Cfg.Datos = Json.Deserialize<Dic>(File.ReadAllText(Path.Combine(Dir, "ui", "motor", "datos.json"))); }
  // Arranca el motor nativo en todas las ventanas. Si la placa no puede, se anota y la app se reabre con WebView2.
  static bool Puede() { if (Config.Si("web", false) || Environment.GetEnvironmentVariable("K3RN_WEB") == "1") return false; try { LeerMotor(); return true; } catch (Exception e) { Log("motor: " + e.Message); return false; } }
  static bool Nativo() { if (!Puede()) return false;
    Pinta = new Pintor { Fps = Fps }; Pinta.Fallo = e => hilo.Post(delegate { if (Saliendo) return; Log("motor nativo: " + e.Message); if (!e.Message.StartsWith("la placa")) { Config.Sub("ajustes")["web"] = true; Config.Guardar(); } if (enProtector) Application.Exit(); else Reiniciar(); }, null);
    foreach (Fondo f in fondos) { f.L = Pinta.Agregar(f.Handle, f.P.S.Bounds.Width, f.P.S.Bounds.Height); f.L.X = f.P.S.Bounds.X; f.L.Y = f.P.S.Bounds.Y; } Pinta.Escucha = Config.Si("musica", true); Soltar(); foreach (Fondo f in fondos) f.Mandar(); Pinta.Andar(); return true; }
  // Mascota elegida, con todas las pantallas donde anda. El piso es el borde de la barra de tareas; en el protector, el de la pantalla.
  static List<float[]> Suelos() { List<float[]> l = new List<float[]>(); foreach (Fondo f in fondos) { Rectangle b = f.P.S.Bounds; l.Add(new float[] { b.X, b.Y, b.Width, b.Height, enProtector ? b.Bottom : Win.Trabajo(b).Bottom }); } return l; }
  // La 1.8.0 guardaba una sola mascota y un tamano de 1 a 3: quien ya la habia elegido la conserva.
  static Dic Opciones() { Dic o = Config.Aj("mascotas", null) as Dic; if (o != null) return o; string id = Config.Aj("mascota", "") as string ?? ""; return new Dic { { "ids", id == "" ? new string[0] : new[] { id } }, { "cant", Config.Num("mascotaCant", 1) }, { "tam", new[] { 67, 100, 147 }[Math.Min(3, Math.Max(1, Config.Num("mascotaTam", 2))) - 1] } }; }
  static bool Entra(Dic o, Pantalla p) { object x; if (enProtector && o.TryGetValue("prot", out x) && x is bool && !(bool)x) return false; System.Collections.IList l = o.TryGetValue("fuera", out x) ? x as System.Collections.IList : null; return l == null || !l.Contains(p.Id); }
  static void Soltar() { if (Pinta == null) return; Mascota m = null; try { Dic o = Opciones(); List<float[]> todos = Suelos(), l = new List<float[]>(); for (int i = 0; i < fondos.Count; i++) { bool si = Entra(o, fondos[i].P); if (fondos[i].L != null) fondos[i].L.SinMascota = !si; if (si) l.Add(todos[i]); } if (l.Count > 0) { m = new Mascota(o, l); if (m.E.Count == 0) m = null; } } catch (Exception e) { m = null; Log("mascota: " + e.Message); } Pinta.Masc = m; Pinta.Despertar(); }
  public static Dic MascotaPara(Pantalla p) { int yo = fondos.FindIndex(f => f.P == p); if (yo < 0) return null; Dic d = new Dic(Opciones()); d["pantallas"] = Suelos(); d["claves"] = fondos.ConvertAll(f => f.P.Id); d["yo"] = yo; if (!Entra(d, p)) d["ids"] = new string[0]; return d; }
  static bool enProtector; static int Fps { get { return Math.Min(240, Math.Max(10, Config.Num("fps", 30))); } }
  static void Bandeja() {
    ContextMenuStrip m = new ContextMenuStrip(); m.Items.Add("Abrir K3rn", null, delegate { Abrir(""); }); mPausa = new ToolStripMenuItem("Pausar fondos") { CheckOnClick = true }; mPausa.Click += delegate { manual = mPausa.Checked; Revisar(); }; m.Items.Add(mPausa); m.Items.Add("Cambiar fondos ahora", null, delegate { Cambiar(); }); m.Items.Add(new ToolStripSeparator()); m.Items.Add("Salir", null, delegate { Salir(); });
    bandeja = new NotifyIcon { Icon = Icono, Text = "K3rn", Visible = true, ContextMenuStrip = m }; bandeja.MouseClick += (o, e) => { if (e.Button == MouseButtons.Left) Abrir(""); };
  }
  // Una sola instancia: la segunda (doble clic, archivo .k3rn, enlace k3rn://) le pasa el encargo a la primera.
  // Con un perfil de prueba corre al lado de la instalada: sin esto, para probar habia que cerrarle la app a quien la esta usando.
  static string Aparte { get { string p = Environment.GetEnvironmentVariable("K3RN_PERFIL"); return string.IsNullOrEmpty(p) ? "" : "_" + (uint)p.ToLowerInvariant().GetHashCode(); } }
  static string Tubo { get { return "K3rn_" + Process.GetCurrentProcess().SessionId + Aparte; } }
  static void Avisar(string s) { if (s == "") return; try { using (NamedPipeClientStream c = new NamedPipeClientStream(".", Tubo, PipeDirection.Out)) { c.Connect(2500); byte[] b = Encoding.UTF8.GetBytes(s); c.Write(b, 0, b.Length); } } catch { } }
  static void Escuchar() { Thread h = new Thread(() => { while (true) try { using (NamedPipeServerStream s = new NamedPipeServerStream(Tubo, PipeDirection.In)) { s.WaitForConnection(); byte[] b = new byte[8192]; int n = 0, k; while (n < b.Length && (k = s.Read(b, n, b.Length - n)) > 0) n += k; string t = Encoding.UTF8.GetString(b, 0, n); hilo.Post(delegate { if (t == "salir") Salir(); else if (t.StartsWith("abrir ")) Abrir(t.Substring(6)); }, null); } } catch { Thread.Sleep(500); } }); h.IsBackground = true; h.Start(); }

  static void Abrir(string que) {
    if (ventana == null) { ventana = new Ventana(); ventana.Show(); ventana.Abrir(); } if (ventana.WindowState == FormWindowState.Minimized) ventana.WindowState = FormWindowState.Normal; ventana.Activate(); Win.SetForegroundWindow(ventana.Handle);
    try { if (que.StartsWith("k3rn://pegar", StringComparison.OrdinalIgnoreCase)) { // el Estudio deja ahi los fondos con imagen, que no entran en un enlace
        string t = Clipboard.GetText(); if (t.StartsWith("K3RN1:") && t.Length < 200000) { ventana.Enviar(new Dic { { "t", "importar" }, { "texto", t.Substring(6) } }); Clipboard.Clear(); } else ventana.Enviar(new Dic { { "t", "importar" }, { "texto", "" } }); }
      else if (que.StartsWith("k3rn://", StringComparison.OrdinalIgnoreCase)) { string c = que.Substring(que.IndexOf("fondo/", StringComparison.OrdinalIgnoreCase) + 6).TrimEnd('/'); if (c.Length < 4000) ventana.Enviar(new Dic { { "t", "importar" }, { "codigo", c } }); }
      else if (que.EndsWith(".k3rn", StringComparison.OrdinalIgnoreCase) && File.Exists(que) && new FileInfo(que).Length < 5000000) ventana.Enviar(new Dic { { "t", "importar" }, { "texto", File.ReadAllText(que) } }); } catch (Exception e) { Log("importar: " + e.Message); }
  }
  public static void CerroVentana() { ventana = null; }

  static Dic Estado() { List<object> l = new List<object>(); foreach (Pantalla p in pantallas) l.Add(new Dic { { "id", p.Id }, { "nombre", p.Nombre }, { "x", p.S.Bounds.X }, { "y", p.S.Bounds.Y }, { "ancho", p.S.Bounds.Width }, { "alto", p.S.Bounds.Height }, { "principal", p.S.Primary }, { "fondo", Config.FondoDe(p) } });
    object mios; Config.D.TryGetValue("mios", out mios); using (RegistryKey k = Registry.CurrentUser.OpenSubKey(RUN)) using (RegistryKey e = Registry.CurrentUser.OpenSubKey(ESCR)) return new Dic { { "t", "estado" }, { "version", Novedad.Mia }, { "pantallas", l }, { "mios", mios ?? new object[0] }, { "favoritos", Favoritos() }, { "ajustes", new Dic { { "inicio", k != null && k.GetValue("K3rn") != null }, { "juego", Config.Si("juego", true) }, { "bateria", Config.Si("bateria", false) }, { "musica", Config.Si("musica", true) }, { "fps", Config.Num("fps", 30) }, { "cambio", Config.Num("cambio", 0) }, { "cambioDe", Config.Num("cambioDe", 0) }, { "cambioGrupo", Config.Aj("cambioGrupo", "") }, { "mascotas", Opciones() },
      { "protector", string.Equals(e.GetValue("SCRNSAVE.EXE") as string, Scr, StringComparison.OrdinalIgnoreCase) }, { "minutos", Math.Max(1, Entero(e.GetValue("ScreenSaveTimeOut"), 300) / 60) }, { "clave", (e.GetValue("ScreenSaverIsSecure") as string) == "1" } } } }; }
  static int Entero(object o, int d) { int n; return int.TryParse(o as string, out n) ? n : d; }
  static string Scr { get { return Path.Combine(Dir, "K3rn.scr"); } }

  public static void Mensaje(Dic m, Ventana v) {
    switch (m["t"] as string) {
      case "hola": v.Lista(); v.Enviar(Estado()); break;
      case "poner": { string id = m["pantalla"] as string; foreach (Pantalla p in pantallas) if (id == "*" || p.Id == id) Config.Sub("fondos")[p.Id] = m["fondo"]; foreach (Fondo f in fondos) if (id == "*" || f.P.Id == id) f.Mandar(); Config.Guardar(); break; }
      case "mios": Config.D["mios"] = m["lista"]; Config.Guardar(); break;
      case "favoritos": Config.D["favoritos"] = m["lista"]; Config.Guardar(); break;
      case "cambiar": Cambiar(); break;
      case "ajustes": Ajustar((Dic)m["a"]); v.Enviar(Estado()); break;
      case "bloqueo": { byte[] png = Convert.FromBase64String((string)m["png"]); Task.Run(() => Decir(new Dic { { "t", "aviso" }, { "texto", Bloqueo(png) } })); break; } // tarda unos segundos: aparte, para no congelar la ventana
      case "buscar": Novedad.Buscar(); break;
      case "actualizar": Novedad.Instalar(); break;
      case "salir": Salir(); break;
    } }
  public static void Decir(Dic d) { hilo.Post(delegate { if (ventana != null) ventana.Enviar(d); }, null); }
  static void Ajustar(Dic a) {
    foreach (KeyValuePair<string, object> x in a) switch (x.Key) {
      case "inicio": using (RegistryKey k = Registry.CurrentUser.CreateSubKey(RUN)) if ((bool)x.Value) k.SetValue("K3rn", "\"" + Path.Combine(Dir, "K3rn.exe") + "\" --inicio"); else k.DeleteValue("K3rn", false); break;
      case "protector": PonerProtector((bool)x.Value); break;
      case "minutos": Win.SystemParametersInfo(0x0F, Math.Min(120, Math.Max(1, Convert.ToInt32(x.Value))) * 60, IntPtr.Zero, 3); break;
      case "clave": Win.SystemParametersInfo(0x77, (bool)x.Value ? 1 : 0, IntPtr.Zero, 3); break;
      case "cambio": Config.D["cambiado"] = Ahora; Config.Sub("ajustes")[x.Key] = x.Value; break;
      case "juego": case "bateria": case "musica": case "cambioDe": case "cambioGrupo": case "mascotas": case "fps": Config.Sub("ajustes")[x.Key] = x.Value; break; }
    Config.Guardar(); if (Pinta != null) { Pinta.Fps = Fps; Pinta.Escucha = Config.Si("musica", true); Soltar(); } foreach (Fondo f in fondos) f.Mandar(); Revisar(); }
  // Antes de tocar el protector se guarda el que habia, para devolverlo igual al desactivarlo o desinstalar.
  static void PonerProtector(bool si) { using (RegistryKey k = Registry.CurrentUser.CreateSubKey(ESCR)) { bool mio = string.Equals(k.GetValue("SCRNSAVE.EXE") as string, Scr, StringComparison.OrdinalIgnoreCase); if (si == mio) return;
      if (si) { Dic p = new Dic(); foreach (string n in new[] { "SCRNSAVE.EXE", "ScreenSaveActive", "ScreenSaverIsSecure", "ScreenSaveTimeOut" }) p[n] = k.GetValue(n) as string; Config.D["protectorPrevio"] = p; k.SetValue("SCRNSAVE.EXE", Scr); Win.SystemParametersInfo(0x11, 1, IntPtr.Zero, 3); }
      else { Dic p = Config.Sub("protectorPrevio"); foreach (KeyValuePair<string, object> x in p) if (x.Value == null) k.DeleteValue(x.Key, false); else k.SetValue(x.Key, x.Value); if (p.Count == 0) k.DeleteValue("SCRNSAVE.EXE", false); object o; bool habia = p.TryGetValue("SCRNSAVE.EXE", out o) && o != null; Win.SystemParametersInfo(0x77, p.TryGetValue("ScreenSaverIsSecure", out o) && (o as string) == "1" ? 1 : 0, IntPtr.Zero, 2); if (p.TryGetValue("ScreenSaveTimeOut", out o)) Win.SystemParametersInfo(0x0F, Entero(o, 300), IntPtr.Zero, 2); Win.SystemParametersInfo(0x11, habia ? 1 : 0, IntPtr.Zero, 2); Config.D.Remove("protectorPrevio"); } } }
  static void Desinstalar() { try { PonerProtector(false); Config.Guardar(); } catch { } using (RegistryKey k = Registry.CurrentUser.CreateSubKey(RUN)) k.DeleteValue("K3rn", false); }
  // La imagen de bloqueo se cambia con la API de Windows desde PowerShell: asi la app no depende de las librerias del SDK.
  static string Bloqueo(byte[] png) { try { string r = Path.Combine(Perfil, "bloqueo.png"); File.WriteAllBytes(r, png); string s = "$ErrorActionPreference='Stop';Add-Type -AssemblyName System.Runtime.WindowsRuntime;[void][Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime];[void][Windows.System.UserProfile.LockScreen,Windows.System.UserProfile,ContentType=WindowsRuntime];$m=[System.WindowsRuntimeSystemExtensions].GetMethods()|?{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1};$o=($m|?{$_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'})[0].MakeGenericMethod([Windows.Storage.StorageFile]);$a=($m|?{$_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction'})[0];$f=$o.Invoke($null,@([Windows.Storage.StorageFile]::GetFileFromPathAsync('" + r.Replace("'", "''") + "'))).Result;[void]$a.Invoke($null,@([Windows.System.UserProfile.LockScreen]::SetImageFileAsync($f))).Wait(15000)";
      Process p = Process.Start(new ProcessStartInfo("powershell.exe", "-NoProfile -NonInteractive -EncodedCommand " + Convert.ToBase64String(Encoding.Unicode.GetBytes(s))) { UseShellExecute = false, CreateNoWindow = true }); return p.WaitForExit(20000) && p.ExitCode == 0 ? "Imagen de bloqueo cambiada" : "Windows no dejó cambiar la imagen de bloqueo"; } catch (Exception e) { Log("bloqueo: " + e.Message); return "No pude cambiar la imagen de bloqueo"; } }

  static string Firma() { StringBuilder b = new StringBuilder(); foreach (Screen s in Screen.AllScreens) b.Append(s.DeviceName).Append(s.Bounds); return b.ToString(); }
  static async void Armar() {
    armando = true; try { IntPtr prog, x; while ((prog = Win.FindWindow("Progman", null)) == IntPtr.Zero) await Task.Delay(500); // al iniciar sesion puede arrancar antes que el escritorio
      Win.SendMessageTimeout(prog, 0x052C, (IntPtr)0xD, (IntPtr)1, 0, 1000, out x); await Task.Delay(400); IntPtr padre = prog, iconos = Win.FindWindowEx(prog, IntPtr.Zero, "SHELLDLL_DefView", null), papel = Win.FindWindowEx(prog, IntPtr.Zero, "WorkerW", null);
      if (iconos == IntPtr.Zero || papel == IntPtr.Zero) { IntPtr h0 = IntPtr.Zero; Win.EnumWindows((h, l) => { if (Win.FindWindowEx(h, IntPtr.Zero, "SHELLDLL_DefView", null) != IntPtr.Zero) h0 = Win.FindWindowEx(IntPtr.Zero, h, "WorkerW", null); return true; }, IntPtr.Zero); if (h0 != IntPtr.Zero) { padre = h0; iconos = IntPtr.Zero; } } // Windows anterior a 24H2
      firma = Firma(); bool nat = Puede(); Action crear = () => { foreach (Pantalla p in pantallas) fondos.Add(new Fondo(p, padre, iconos, nat)); }; if (nat) Escritorio.Hacer(crear); else crear(); if (padre == prog && papel != IntPtr.Zero) Win.SetWindowPos(papel, (IntPtr)1, 0, 0, 0, 0, 0x13); if (!nat || !Nativo()) { CoreWebView2Environment env = await Nucleo.Entorno(false); foreach (Fondo f in fondos.ToArray()) await f.Abrir(env); }
    } catch (Exception e) { Log("armar: " + e); } armando = false; }

  // --- Cambio automatico de fondos
  static double Ahora { get { return Math.Floor((DateTime.UtcNow - new DateTime(1970, 1, 1)).TotalSeconds); } } static readonly Random azar = new Random();
  static System.Collections.ArrayList ListaDe(string k) { object o; System.Collections.ArrayList l = new System.Collections.ArrayList(); if (Config.D.TryGetValue(k, out o) && o is System.Collections.IEnumerable && !(o is string)) foreach (object x in (System.Collections.IEnumerable)o) l.Add(x); return l; }
  static System.Collections.ArrayList Favoritos() { return ListaDe("favoritos"); }
  static string IdDe(object f) { Dic d = f as Dic; object i; return d != null && d.TryGetValue("id", out i) ? i as string ?? "" : ""; }
  static void Cambiar() { try {
      if (Cfg.Datos == null) LeerMotor(); Config.D["cambiado"] = Ahora; Dictionary<string, object> hay = new Dictionary<string, object>(); foreach (Dic f in (System.Collections.ArrayList)Cfg.Datos["fondos"]) hay[(string)f["id"]] = new Dic { { "id", f["id"] } };
      List<string> de = new List<string>(hay.Keys); System.Collections.ArrayList mios = ListaDe("mios"); foreach (object o in mios) { Dic c = o as Dic; object u; if (c == null || !c.TryGetValue("uid", out u)) continue; Dic n = new Dic(c); n["id"] = "mio-" + u; hay["mio-" + u] = n; }
      List<string> fav = new List<string>(); foreach (object x in Favoritos()) { string i = x as string; if (i != null && hay.ContainsKey(i)) fav.Add(i); } if (Config.Num("cambioDe", 0) == 1 && fav.Count > 0) de = fav;
      object gr; if (Config.Num("cambioDe", 0) == 2 && ((Dic)Cfg.Datos["grupos"]).TryGetValue(Config.Aj("cambioGrupo", "") as string ?? "", out gr)) { de = new List<string>(); foreach (object x in (System.Collections.ArrayList)gr) de.Add((string)x); }
      // Ningun fondo sin guardar se pierde: antes de reemplazarlo pasa a Mios.
      bool sumo = false; List<string> puestos = new List<string>(); foreach (Pantalla p in pantallas) { object f = Config.FondoDe(p); string i = IdDe(f); if (i != "" && hay.ContainsKey(i)) { puestos.Add(i); continue; } Dic c = f as Dic; if (c == null || !c.ContainsKey("escena")) continue; c = new Dic(c); c.Remove("id"); string clave = Json.Serialize(c); bool ya = false; foreach (object o in mios) { Dic x = o as Dic; if (x == null) continue; x = new Dic(x); x.Remove("uid"); if (Json.Serialize(x) == clave) ya = true; } if (ya) continue; c["uid"] = Guid.NewGuid().ToString("N").Substring(0, 14); mios.Insert(0, c); sumo = true; } if (sumo) Config.D["mios"] = mios;
      List<string> usados = new List<string>(); foreach (Pantalla p in pantallas) { string antes = IdDe(Config.FondoDe(p)); List<string> l = de.FindAll(i => !puestos.Contains(i) && !usados.Contains(i)); if (l.Count == 0) l = de.FindAll(i => i != antes && !usados.Contains(i)); if (l.Count == 0) l = de.FindAll(i => i != antes); if (l.Count == 0) continue; string va = l[azar.Next(l.Count)]; usados.Add(va); Config.Sub("fondos")[p.Id] = hay[va]; }
      Config.Guardar(); foreach (Fondo f in fondos) f.Mandar(); if (ventana != null) { Dic e = Estado(); e["cambio"] = true; ventana.Enviar(e); }
    } catch (Exception e) { Config.D["cambiado"] = Ahora; Log("cambiar: " + e); } }
  static void Revisar() {
    if (fondos.Count == 0 || Saliendo || armando) return; List<Rectangle> tapan = new List<Rectangle>(), sinMarco = new List<Rectangle>();
    Win.EnumWindows((h, l) => { if (!Win.IsWindowVisible(h) || Win.IsIconic(h) || (Win.GetWindowLong(h, -20) & (0x20 | 0x80 | 0x80000)) != 0) return true; // overlays transparentes (Discord, AMD) no tapan
      int oculto; if (Win.DwmGetWindowAttribute(h, 14, out oculto, 4) == 0 && oculto != 0) return true; StringBuilder c = new StringBuilder(64); Win.GetClassName(h, c, 64); string n = c.ToString(); if (n == "Progman" || n == "WorkerW") return true;
      Win.RECT r; if (Win.DwmGetWindowAttribute(h, 9, out r, 16) == 0) { Rectangle q = Rectangle.FromLTRB(r.L, r.T, r.R, r.B); tapan.Add(q); if ((Win.GetWindowLong(h, -16) & 0xC00000) != 0xC00000) sinMarco.Add(q); } return true; }, IntPtr.Zero);
    // Juego = ventana sin barra de titulo que cubre una pantalla entera. Solo se miran ventanas, nunca procesos, para no molestar a los anticheat.
    bool juego = false; foreach (Screen p in Screen.AllScreens) foreach (Rectangle r in sinMarco) if (r.Contains(p.Bounds)) juego = true;
    // SHQueryUserNotificationState no sirve: devuelve "D3D a pantalla completa" con el escritorio vacio (24/12/2026).
    int ps; bool prot = Win.SystemParametersInfo(0x72, 0, out ps, 0) && ps != 0;
    // Nunca se rearma en medio de una partida: los juegos con resolucion estirada la cambian al entrar y la devuelven al salir.
    if (!juego && !bloqueada && !prot) { if (firma != Firma()) { Reiniciar(); return; } foreach (Fondo f in fondos) if (!Win.IsWindow(f.Handle)) { Reiniciar(); return; } }
    bool todo = manual || bloqueada || prot || (juego && Config.Si("juego", true)) || (Config.Si("bateria", false) && SystemInformation.PowerStatus.PowerLineStatus == PowerLineStatus.Offline);
    int cada = Config.Num("cambio", 0); if (cada > 0 && !todo && !juego) { double u = 0; object cu; if (Config.D.TryGetValue("cambiado", out cu)) try { u = Convert.ToDouble(cu); } catch { } if (Ahora - u >= cada * 60 || Ahora < u) Cambiar(); }
    foreach (Fondo f in fondos) { Rectangle z = Win.Trabajo(f.P.S.Bounds); z.Inflate(-2, -2); bool t = false; foreach (Rectangle r in tapan) if (r.Contains(z)) t = true; f.Dormir(juego && t); f.Pausa(t || todo); } }

  static async void MostrarProtector() { try { enProtector = true; Cursor.Hide(); foreach (Pantalla p in Pantallas.Lista()) fondos.Add(new Fondo(p)); if (Nativo()) return;
      // Carpeta de datos aparte: con contrasena, Windows lo corre en otro escritorio y no puede compartir el navegador del fondo.
      Nucleo.Datos = Path.Combine(Perfil, "web-protector"); CoreWebView2Environment env = await Nucleo.Entorno(true); foreach (Fondo f in fondos.ToArray()) await f.Abrir(env); } catch (Exception e) { if (!Saliendo) Log("protector: " + e); } }
  static void Protector(bool prueba) { int hasta = Environment.TickCount + 9000; Point raton = Cursor.Position; Win.ULTIMA u = new Win.ULTIMA(); u.cb = Marshal.SizeOf(u); Win.GetLastInputInfo(ref u); uint tick = u.tick; System.Windows.Forms.Timer t = new System.Windows.Forms.Timer { Interval = 60 };
    t.Tick += delegate { if (prueba) { if (Environment.TickCount - hasta < 0) return; } else { Win.GetLastInputInfo(ref u); if (u.tick == tick) return; tick = u.tick; Point p = Cursor.Position; int d = Math.Abs(p.X - raton.X) + Math.Abs(p.Y - raton.Y); if (d > 0 && d < 12) return; } // un temblor del mouse no lo cierra
      t.Stop(); Saliendo = true; Application.Exit(); }; t.Start(); MostrarProtector(); Application.Run(); if (Pinta != null) Pinta.Cerrar(); foreach (Fondo f in fondos) f.Cerrar(); }
}
