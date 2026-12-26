// Escucha lo que suena en la PC (Spotify, el navegador, lo que sea) para que el fondo Graves se mueva con la musica.
// Es la mezcla que va a los parlantes, no el microfono. No se graba ni se guarda nada: de cada pedacito quedan 32 alturas y se descarta.
using System; using System.Diagnostics; using System.Runtime.InteropServices; using System.Threading;

[ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IMMDeviceEnumerator { [PreserveSig] int EnumAudioEndpoints(int f, int m, out IntPtr l); [PreserveSig] int GetDefaultAudioEndpoint(int flujo, int rol, out IMMDevice d); }
[ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IMMDevice { [PreserveSig] int Activate(ref Guid id, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); [PreserveSig] int OpenPropertyStore(int a, out IntPtr p); [PreserveSig] int GetId([MarshalAs(UnmanagedType.LPWStr)] out string id); }
[ComImport, Guid("1CB9AD4C-DBFA-4C32-B178-C2F568A703B2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IAudioClient { [PreserveSig] int Initialize(int modo, int flags, long buf, long per, IntPtr fmt, IntPtr ses); [PreserveSig] int GetBufferSize(out uint n); [PreserveSig] int GetStreamLatency(out long l); [PreserveSig] int GetCurrentPadding(out uint n); [PreserveSig] int IsFormatSupported(int m, IntPtr f, out IntPtr c); [PreserveSig] int GetMixFormat(out IntPtr f); [PreserveSig] int GetDevicePeriod(out long a, out long b); [PreserveSig] int Start(); [PreserveSig] int Stop(); [PreserveSig] int Reset(); [PreserveSig] int SetEventHandle(IntPtr h); [PreserveSig] int GetService(ref Guid id, [MarshalAs(UnmanagedType.IUnknown)] out object o); }
[ComImport, Guid("C8ADBD64-E71E-48A0-A4DE-185C395CD317"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IAudioCaptureClient { [PreserveSig] int GetBuffer(out IntPtr d, out uint n, out uint flags, out ulong pos, out ulong qpc); [PreserveSig] int ReleaseBuffer(uint n); [PreserveSig] int GetNextPacketSize(out uint n); }
[ComImport, Guid("C02216F6-8C67-4B5B-9D00-D008E73E0064"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IAudioMeterInformation { [PreserveSig] int GetPeakValue(out float p); }

class Sonido {
  public const int N = 32; const int L = 2048;
  // Pares (altura, pico) de cada banda, del grave al agudo. Se reemplaza entero: quien dibuja nunca ve uno a medio llenar.
  public volatile float[] Bandas = new float[N * 2]; public volatile bool Suena;
  volatile bool quiere; Thread hilo; readonly float[] anillo = new float[L]; int pos; readonly double[] re = new double[L], im = new double[L]; readonly float[] niv = new float[N], pico = new float[N], cae = new float[N]; double tope = -52;

  public bool Quiere { set { if (value == quiere) return; quiere = value; if (value && (hilo == null || !hilo.IsAlive)) { hilo = new Thread(Vive) { IsBackground = true }; hilo.SetApartmentState(ApartmentState.MTA); hilo.Start(); } } }
  static void Ok(int hr) { if (hr < 0) Marshal.ThrowExceptionForHR(hr); }
  static void Suelta(object o) { if (o != null) Marshal.ReleaseComObject(o); }
  static object Activa(IMMDevice d, string guid) { Guid g = new Guid(guid); object o; Ok(d.Activate(ref g, 23, IntPtr.Zero, out o)); return o; }

  void Vive() { bool aviso = false; while (quiere) { try { Dispositivo(); } catch (Exception e) { if (!aviso) K3rn.Log("sonido: " + e.Message); aviso = true; } Suena = false; for (int i = 0; i < 10 && quiere; i++) Thread.Sleep(100); } }
  // Mientras no suena nada solo se mira el medidor de Windows: una captura abierta gasta y no deja suspender el equipo.
  void Dispositivo() { object en = Activator.CreateInstance(Type.GetTypeFromCLSID(new Guid("BCDE0395-E52F-467C-8E3D-C4579291692E"))), me = null; IMMDevice d = null; try { Ok(((IMMDeviceEnumerator)en).GetDefaultAudioEndpoint(0, 1, out d)); string id; Ok(d.GetId(out id)); me = Activa(d, "C02216F6-8C67-4B5B-9D00-D008E73E0064"); int v = 0;
      while (quiere) { float p; Ok(((IAudioMeterInformation)me).GetPeakValue(out p)); if (p > .0004f) { Captura(en, d, id); return; } Thread.Sleep(150); if (++v % 12 == 0 && !Mismo(en, id)) return; } }
    finally { Suelta(me); Suelta(d); Suelta(en); } }
  // Si se enchufan auriculares, el audio pasa a otro aparato: hay que seguirlo.
  static bool Mismo(object en, string id) { IMMDevice d; if (((IMMDeviceEnumerator)en).GetDefaultAudioEndpoint(0, 1, out d) < 0) return false; string x; d.GetId(out x); Suelta(d); return x == id; }
  void Captura(object en, IMMDevice d, string id) { IAudioClient c = null; object s = null; IntPtr f = IntPtr.Zero; try { c = (IAudioClient)Activa(d, "1CB9AD4C-DBFA-4C32-B178-C2F568A703B2"); Ok(c.GetMixFormat(out f)); int can = Marshal.ReadInt16(f, 2), hz = Marshal.ReadInt32(f, 4), bits = Marshal.ReadInt16(f, 14); if (bits != 32 && bits != 16) throw new Exception("formato de " + bits + " bits");
      Ok(c.Initialize(0, 0x20000, 2000000, 0, f, IntPtr.Zero)); Guid g = new Guid("C8ADBD64-E71E-48A0-A4DE-185C395CD317"); Ok(c.GetService(ref g, out s)); IAudioCaptureClient q = (IAudioCaptureClient)s; Ok(c.Start()); Stopwatch r = Stopwatch.StartNew(); double antes = 0, oyo = 0; int v = 0; float[] fl = new float[0]; short[] sh = new short[0];
      while (quiere) { uint n; Ok(q.GetNextPacketSize(out n)); bool hubo = false; while (n > 0) { IntPtr b; uint k, fg; ulong x, y; Ok(q.GetBuffer(out b, out k, out fg, out x, out y)); int t = (int)k * can; bool mudo = (fg & 2) != 0; if (!mudo && bits == 32) { if (fl.Length < t) fl = new float[t]; Marshal.Copy(b, fl, 0, t); } else if (!mudo) { if (sh.Length < t) sh = new short[t]; Marshal.Copy(b, sh, 0, t); }
            for (int i = 0; i < k; i++) { float m = 0; if (!mudo) for (int j = 0; j < can; j++) m += bits == 32 ? fl[i * can + j] : sh[i * can + j] / 32768f; Mete(m / can); if (m > .0004f || m < -.0004f) hubo = true; } Ok(q.ReleaseBuffer(k)); Ok(q.GetNextPacketSize(out n)); }
        double a = r.Elapsed.TotalSeconds; if (hubo) oyo = a; else if (a - oyo > .06) for (int i = 0; i < 800; i++) Mete(0); // en silencio Windows no manda nada: sin esto la ultima nota quedaba clavada
        Suena = a - oyo < 3; if (a - oyo > 6) return; Analiza(hz, (float)(a - antes)); antes = a; if (++v % 120 == 0 && !Mismo(en, id)) return; Thread.Sleep(14); } c.Stop(); }
    finally { if (f != IntPtr.Zero) Marshal.FreeCoTaskMem(f); Suelta(s); Suelta(c); } }

  public void Mete(float x) { anillo[pos] = x; pos = (pos + 1) % L; }
  // Fourier de los ultimos 43 ms y 32 bandas parejas al oido, de 42 Hz para arriba.
  public void Analiza(int hz, float dt) { for (int i = 0; i < L; i++) { re[i] = anillo[(pos + i) % L] * (.5 - .5 * Math.Cos(2 * Math.PI * i / (L - 1))); im[i] = 0; } Fft();
    float[] o = new float[N * 2]; double[] db = new double[N]; double max = -90; for (int k = 0; k < N; k++) { double f = 42 * Math.Pow(1.215, k), a = f / 1.1 * L / hz, b = f * 1.1 * L / hz, m = 0; if (b - a < 1) { int i = (int)(f * L / hz); double u = f * L / hz - i; m = Mod(i) * (1 - u) + Mod(i + 1) * u; } else for (int i = (int)Math.Ceiling(a); i <= b && i < L / 2; i++) m = Math.Max(m, Mod(i)); db[k] = 20 * Math.Log10(m * 4 / L + 1e-7) + k * .75; /* los agudos traen menos energia */ max = Math.Max(max, db[k]); }
    // El volumen de Spotify cambia todo: la escala sigue al pico reciente, rapido para arriba y lento para abajo.
    tope = Math.Max(-52, max > tope ? tope + (max - tope) * Math.Min(1, dt * 8) : tope - dt * 3);
    for (int k = 0; k < N; k++) { float x = (float)Math.Pow(Math.Min(1, Math.Max(0, (db[k] - tope + 34) / 34)), 1.7); niv[k] = x > niv[k] ? niv[k] + (x - niv[k]) * Math.Min(1, dt * 45) : Math.Max(x, niv[k] - dt * 2.4f); if (niv[k] >= pico[k]) { pico[k] = niv[k]; cae[k] = -.25f; } else { cae[k] += dt * 1.6f; pico[k] = Math.Max(niv[k], pico[k] - Math.Max(0, cae[k]) * dt); } o[k * 2] = niv[k]; o[k * 2 + 1] = pico[k]; }
    Bandas = o; }
  double Mod(int i) { return Math.Sqrt(re[i] * re[i] + im[i] * im[i]); }
  void Fft() { for (int i = 1, j = 0; i < L; i++) { int b = L >> 1; for (; (j & b) != 0; b >>= 1) j ^= b; j ^= b; if (i < j) { double t = re[i]; re[i] = re[j]; re[j] = t; } }
    for (int n = 2; n <= L; n <<= 1) { double an = -2 * Math.PI / n, wr = Math.Cos(an), wi = Math.Sin(an); for (int i = 0; i < L; i += n) { double cr = 1, ci = 0; for (int j = 0; j < n / 2; j++) { int a = i + j, b = a + n / 2; double xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; double q = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = q; } } } }

  // K3rn.exe --oir ARCHIVO: primero tonos conocidos, que tienen que caer en su banda; despues 8 segundos de lo que este sonando. Solo anota alturas.
  public static void Probar(string sale) { System.Text.StringBuilder o = new System.Text.StringBuilder(); foreach (int f in new[] { 60, 440, 4000 }) { Sonido s = new Sonido(); for (int i = 0; i < 48000; i++) { s.Mete((float)Math.Sin(i * 2 * Math.PI * f / 48000) * .3f); if (i % 768 == 0) s.Analiza(48000, .016f); } int m = 0; for (int k = 0; k < N; k++) if (s.niv[k] > s.niv[m]) m = k; double c = 42 * Math.Pow(1.215, m); o.AppendLine("tono " + f + " Hz: banda " + m + " (" + (int)c + " Hz) " + (c / f < 1.25 && f / c < 1.25 ? "OK" : "FALLA")); }
    Sonido v = new Sonido(); v.Quiere = true; TimeSpan cpu = Process.GetCurrentProcess().TotalProcessorTime; for (int i = 0; i < 80; i++) { Thread.Sleep(100); float[] b = v.Bandas; if (i % 4 == 0) { o.Append(v.Suena ? "suena " : "silencio "); for (int k = 0; k < N; k++) o.Append(" .:-=+*#%@"[(int)(b[k * 2] * 9.99f)]); o.AppendLine(); } } o.AppendLine("CPU en 8 s: " + (int)(Process.GetCurrentProcess().TotalProcessorTime - cpu).TotalMilliseconds + " ms"); v.Quiere = false; System.IO.File.WriteAllText(sale, o.ToString()); }
}
