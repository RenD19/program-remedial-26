/* ==========================================================================
   SERVER REMEDIAL ASTS MATEMATIKA  (Google Apps Script + Google Sheets)
   Kelas X (bentuk pangkat & akar) dan Kelas XI (barisan & deret) · untuk remedial.html
   --------------------------------------------------------------------------
   Hanya soal ASTS yang memuat perhitungan. Setiap nomor punya 5 paket setara
   (A–E: struktur sama, angka berbeda). Setiap siswa mendapat paket yang diundi
   PER NOMOR, sehingga kombinasi soal antarsiswa berbeda
   (kelas X: 5^7 = 78.125 kombinasi, kelas XI: 5^6 = 15.625 kombinasi).
   Soal, kunci, dan data siswa hanya ada di Google Sheet ini (server);
   halaman siswa hanya menerima soal setelah siswa masuk, tanpa kunci.

   PASANG SEKALI SAJA
   1. Buat Google Sheet BARU (mis. "Remedial ASTS 2026").
   2. Ekstensi → Apps Script. Hapus isi Code.gs, tempel SELURUH isi file ini, Simpan.
      Lalu File → + → Skrip, beri nama "Bank Soal", tempel isi file  Bank Soal.gs  (Simpan).
      Bank Soal.gs hanya disimpan di komputer guru, TIDAK diunggah ke GitHub.
   3. Pilih fungsi  siapkan  → Jalankan → izinkan akses. Terbentuk sheet:
      Pengaturan, Parameter, Soal (65 soal = 13 nomor × 5 paket), Siswa, Sesi,
      Skor, Jawaban, Rekap, Analisis Butir, Panduan Template.
      Muat ulang Google Sheet: muncul menu "Remedial ASTS".
   4. Isi sheet "Siswa" dengan siswa yang ikut remedial:
        kelas | absen | nama | pin | ujian (X atau XI; boleh kosong bila nama kelas
        diawali X- atau XI-)
      Bila sheet Siswa kosong → MODE TERBUKA: siswa masuk dengan kelas + absen + nama,
      dan ujian ditentukan dari awalan kelas.
   5. Deploy → Penerapan baru → Aplikasi web:
        Jalankan sebagai : Saya      Yang memiliki akses : Siapa saja
      Salin URL yang berakhiran /exec.
   6. Di remedial.html isi  window.REMEDIAL_CONFIG={ENDPOINT:"URL /exec"}
   7. Uji: buka URL /exec → harus tampil {"ok":true,"layanan":"remedial-asts",...}
   8. Menu Remedial ASTS → "Aktifkan pembaruan otomatis".

   MENAMBAH PAKET SOAL SETARA (cukup mengubah angka)
   - Sheet "Parameter": satu baris = satu paket satu nomor. Salin baris, ganti huruf paket
     (mis. F), ubah angka p1, p2, …  → menu "Bangun soal dari Parameter".
     Teks soal, pilihan, KUNCI, dan pembahasan dihitung otomatis. Kolom status
     menunjukkan OK atau alasan bila angkanya tidak cocok (mis. hasil tidak bulat).
   - Arti setiap p1, p2, … ada di sheet "Panduan Template".
   - Soal yang diketik langsung di sheet Soal (sumber = MANUAL) tidak tertimpa.
   - Menonaktifkan satu paket: kolom aktif = TIDAK di sheet Soal (tetap setelah dibangun ulang).

   SEHARI-HARI
   - Pengaturan: STATUS, TOKEN, DURASI_MENIT, UJIAN_AKTIF, ACAK_SOAL, ACAK_OPSI,
     MAKS_PERCOBAAN, TAMPILKAN_NILAI, KKTP, NILAI_MAKS (batas nilai remedial), KELAS_ANALISIS.
   - Mengizinkan siswa mengulang: di sheet Sesi ubah statusnya menjadi  batal.
   - Hanya bila KODE ini diubah: Deploy → Kelola penerapan → pensil → Versi baru → Terapkan.

   PENILAIAN (di server)
   - PG benar 1 · PGK (benar − salah) ÷ jumlah kunci, min 0 · BS dan Menjodohkan:
     bagian yang tepat ÷ banyak bagian · Isian: 1 bila sama dengan kunci
     (bentuk akar dibandingkan sebagai koefisien dan bilangan di dalam akar).
   - Nilai = 100 × Σ(skor × bobot) ÷ Σ bobot. Nilai akhir = min(nilai, NILAI_MAKS).

   KUNCI OTOMATIS (Pengaturan KUNCI_OTOMATIS = YA)
   - Layar siswa terkunci bila siswa pindah tab, minimize, keluar dari jendela, atau mengubah
     ukuran jendela. Status terkunci disimpan di server (sheet Sesi), jadi memuat ulang
     halaman tidak membukanya. Guru memberikan KODE_BUKA (sheet Pengaturan) untuk membuka.
   - Jawaban yang diubah selama terkunci tidak disimpan. Riwayat penguncian tercatat di
     kolom catatan sheet Skor.
   - WAJIB_LAYAR_PENUH = YA: siswa hanya bisa masuk bila halaman dalam layar penuh (tombol Mulai
     membuka layar penuh). Keluar dari layar penuh saat mengerjakan → layar terkunci. Di Safe Exam
     Browser pemeriksaan ini dilewati karena SEB sudah layar penuh. iPhone (Safari) tidak mendukung
     layar penuh untuk halaman web; siswa ber-iPhone memakai perangkat lain atau guru mengisi TIDAK.
   - Memperbarui dari versi sebelumnya: tempel kode ini, jalankan  siapkan  sekali (menambah
     kolom & pengaturan baru), deploy versi baru, lalu menu "Bangun soal dari Parameter".

   SAFE EXAM BROWSER: sama seperti kuis bunga (jalur formulir; uji dengan ?kirim=form).
   Rumus ditampilkan dengan KaTeX dari cdnjs: di filter URL SEB izinkan juga cdnjs.cloudflare.com/*.
   ========================================================================== */
/* ==========================  GENERATOR SOAL SETARA  ==========================
   Setiap baris sheet "Parameter" = satu paket untuk satu nomor soal.
   Kolom: ujian | nomor | paket | template | p1 … p12
   Menu Remedial ASTS → "Bangun soal dari Parameter" mengubah angka-angka itu menjadi soal
   lengkap (teks, pilihan, kunci, pembahasan) di sheet "Soal". Kunci DIHITUNG oleh server,
   jadi guru cukup mengganti angka.
   Penulisan rumus di teks soal: LaTeX di antara tanda $ … $ (ditampilkan dengan KaTeX), mis.
     $\frac{a}{b}$ pecahan   $\sqrt{x}$ akar   $x^{2}$ pangkat   $U_{n}$ indeks   $2{,}5$ desimal
   ========================================================================== */

var MINUS='−';
function gTeks(x){return String(x==null?'':x).trim();}
function gAngka(x,nama){
  var s=gTeks(x).replace(/−/g,'-').replace(/\s/g,'');
  if(/^-?\d+(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');            /* 12.800 → 12800 */
  s=s.replace(',','.');
  var v=Number(s);
  if(s===''||!isFinite(v))throw new Error('parameter '+nama+' harus angka (sekarang: "'+gTeks(x)+'")');
  return v;
}
function gBulat(x,nama){var v=gAngka(x,nama);if(v%1!==0)throw new Error('parameter '+nama+' harus bilangan bulat');return v;}
function fpb(a,b){a=Math.abs(a);b=Math.abs(b);while(b){var t=a%b;a=b;b=t;}return a||1;}
function sgn(n){return n<0?MINUS+Math.abs(n):String(n);}
/* bilangan Indonesia: 12800 → 12.800 ; 0.5 → 0,5 */
function rb(n){
  var neg=n<0,a=Math.abs(n),s=String(+a.toPrecision(12));
  if(/e/.test(s))s=a.toFixed(12).replace(/0+$/,'');
  var b=s.split('.'),ip=b[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.');
  return (neg?MINUS:'')+ip+(b[1]?','+b[1]:'');
}
/* angka desimal dari mantissa (teks "3,84") dan eksponen bulat, tanpa galat pembulatan */
function desimalBaku(mTeks,e){
  var s=gTeks(mTeks).replace(',','.');
  if(!/^\d+(\.\d+)?$/.test(s))throw new Error('mantissa "'+mTeks+'" tidak valid');
  var b=s.split('.'),dig=(b[0]+(b[1]||'')).replace(/^0+(?=\d)/,''),titik=b[0].replace(/^0+(?=\d)/,'').length+e;
  var ip,fp;
  if(titik<=0){ip='0';fp=new Array(1-titik).join('0')+dig;}
  else if(titik>=dig.length){ip=dig+new Array(titik-dig.length+1).join('0');fp='';}
  else{ip=dig.slice(0,titik);fp=dig.slice(titik);}
  fp=fp.replace(/0+$/,'');
  return ip.replace(/\B(?=(\d{3})+(?!\d))/g,'.')+(fp?','+fp:'');
}
function pecahan(n,d){
  if(d<0){n=-n;d=-d;}
  var g=fpb(n,d);n/=g;d/=g;
  if(d===1)return sgn(n);
  return (n<0?MINUS:'')+'\\frac{'+Math.abs(n)+'}{'+d+'}';
}
/* √n → k√m dengan m bebas kuadrat */
function akar(n){
  var k=1,m=n;
  for(var f=2;f*f<=m;f++)while(m%(f*f)===0){m/=f*f;k*=f;}
  return {k:k,m:m};
}
function bebasKuadrat(n){return akar(n).k===1;}
function fAkar(k,m){if(m===1)return String(k);return (k===1?'':String(k))+'\\sqrt{'+m+'}';}
function polosAkar(k,m){if(m===1)return String(k);return (k===1?'':String(k))+'√'+m;}
function cekBeda(arr,apa){
  for(var i=0;i<arr.length;i++)for(var j=i+1;j<arr.length;j++)if(arr[i]===arr[j])throw new Error(apa+' ke-'+(i+1)+' dan ke-'+(j+1)+' sama ("'+arr[i]+'"). Ganti angkanya.');
}
var KATA={2:'dua',3:'tiga',4:'empat',5:'lima',6:'enam',7:'tujuh',8:'delapan',9:'sembilan',10:'sepuluh'};
function kata(n){return KATA[n]||String(n);}
function lamaWaktu(menit){
  if(menit<60)return menit+' menit';
  var j=Math.floor(menit/60),m=menit%60;
  if(!m)return j+' jam';
  if(m===30)return j+',5 jam';
  return j+' jam '+m+' menit';
}
function pangkatTeks(a,e){ /* nilai a^e sebagai teks rumus */
  if(e===0)return '1';
  var v=Math.pow(a,Math.abs(e));
  return e>0?rb(v):'\\frac{1}{'+rb(v)+'}';
}
/* PG: opsi diurutkan menurut nilai, kunci = huruf opsi benar */
function pgUrut(daftar,benar){
  daftar.sort(function(x,y){return x.v-y.v;});
  var opsi=daftar.map(function(x){return x.t;});
  cekBeda(opsi,'Pilihan');
  for(var i=0;i<daftar.length;i++)if(daftar[i].t===benar)return {opsi:opsi,kunci:'ABCDE'.charAt(i)};
  throw new Error('kunci tidak ditemukan');
}
/* M(x): bungkus rumus untuk LaTeX ($…$); simbol Unicode diubah ke perintah LaTeX */
function M(x){
  return '$'+String(x).replace(/·/g,'\\cdot ').replace(/×/g,'\\times ').replace(/÷/g,'\\div ').replace(/−/g,'-')
    .replace(/…/g,'\\ldots ').replace(/≈/g,'\\approx ').replace(/(\d),(?=\d)/g,'$1{,}').replace(/(\d)\.(?=\d{3})/g,'$1{.}')+'$';
}
function bsKunci(arr){return arr.map(function(b){return b?'B':'S';}).join(',');}

var TEMPLATE={

/* ---------------- KELAS X ---------------- */
PANGKAT_SIFAT:{
  ujian:'X',materi:'Bentuk Pangkat',kesulitan:'Mudah',tipe:'PG',
  indikator:'Menentukan hasil perkalian dan pembagian bilangan berpangkat dengan bilangan pokok sama',
  param:['nama surah','banyak ayat surah itu (a)','pangkat ke-1 pembilang','pangkat ke-2 pembilang','pangkat ke-1 penyebut','pangkat ke-2 penyebut'],
  buat:function(p){
    var a=gBulat(p[1],'p2'),x=gBulat(p[2],'p3'),y=gBulat(p[3],'p4'),z=gBulat(p[4],'p5'),w=gBulat(p[5],'p6');
    if(!gTeks(p[0]))throw new Error('p1 (nama surah) kosong');
    if(a<2)throw new Error('p2 (banyak ayat) minimal 2');
    var e=x+y-z-w;
    if(e===0)throw new Error('hasil pangkat 0; ubah pangkatnya');
    if(Math.pow(a,Math.abs(2*e))>1e7)throw new Error('hasil terlalu besar; kecilkan pangkatnya');
    var cal=[e,-e,2*e,-2*e,0].map(function(k){return {v:Math.pow(a,k),t:M(pangkatTeks(a,k))};});
    var r=pgUrut(cal,M(pangkatTeks(a,e)));
    return {soal:'Jika '+M('a')+' merupakan banyak ayat pada Surah '+gTeks(p[0])+', nilai dari\n'+M('\\frac{a^{'+sgn(x)+'} · a^{'+sgn(y)+'}}{a^{'+sgn(z)+'} · a^{'+sgn(w)+'}} = …'),
      opsi:r.opsi,kunci:r.kunci,
      bahas:'a = '+a+'. Pangkat hasil = ('+sgn(x)+') + ('+sgn(y)+') − ('+sgn(z)+') − ('+sgn(w)+') = '+sgn(e)+', jadi nilainya a^{'+sgn(e)+'} = '+pangkatTeks(a,e)+'.'};
  }
},

BAKU_OPERASI:{
  ujian:'X',materi:'Bentuk Pangkat',kesulitan:'Mudah',tipe:'PG',
  indikator:'Menggunakan sifat-sifat pangkat pada operasi bilangan dalam bentuk baku',
  param:['bilangan desimal ke-1 (mis. 0,00024)','bilangan desimal ke-2 (mis. 0,018)','bilangan desimal yang dikuadratkan (mis. 0,06)'],
  buat:function(p){
    function urai(s,n){
      var t=gTeks(s).replace(',','.');if(!/^\d*\.?\d+$/.test(t))throw new Error(n+' harus bilangan desimal positif');
      var b=t.split('.'),f=b[1]||'',m=parseInt((b[0]+f).replace(/^0+/,'')||'0',10);
      if(!m)throw new Error(n+' tidak boleh 0');
      var e=-f.length;while(m%10===0){m/=10;e++;}
      return {m:m,e:e};
    }
    var A=urai(p[0],'p1'),B=urai(p[1],'p2'),C=urai(p[2],'p3');
    var num=A.m*B.m,den=C.m*C.m,ex=A.e+B.e-2*C.e,i=0;
    while(num%den!==0&&i<8){num*=10;ex--;i++;}
    if(num%den!==0)throw new Error('hasil bagi tidak berhenti; pilih angka lain');
    var q=num/den;while(q%10===0){q/=10;ex++;}
    var dg=String(q),n=ex+dg.length-1,c=dg.charAt(0)+(dg.length>1?','+dg.slice(1):'');
    if(dg.length>3)throw new Error('mantissa hasil terlalu panjang ('+c+'); pilih angka lain');
    function bentuk(k){return M(k===0?c:c+' × 10^{'+sgn(k)+'}');}
    var cal=[-2,-1,0,1,2].map(function(d){return {v:n+d,t:bentuk(n+d)};});
    var r=pgUrut(cal,bentuk(n));
    var t=[p[0],p[1],p[2]].map(function(s){return gTeks(s).replace('.',',');});
    return {soal:'Hasil dari '+M(t[0]+' × '+t[1]+' ÷ ('+t[2]+')^{2}')+' dalam bentuk baku adalah …',opsi:r.opsi,kunci:r.kunci,
      bahas:'Tulis dalam bentuk baku lalu pakai sifat a^{m} × a^{n} = a^{m+n}, a^{m} ÷ a^{n} = a^{m−n}, (a^{m})^{n} = a^{mn}. Hasil: '+bentuk(n)+'.'};
  }
},

BAKU_JODOH:{
  ujian:'X',materi:'Bentuk Pangkat',kesulitan:'Sedang',tipe:'JODOH',
  indikator:'Menentukan bentuk desimal atau pecahan dari bilangan dalam bentuk baku',
  param:['keterangan 1 ({} = tempat bilangan)','mantissa 1','eksponen 1','keterangan 2','mantissa 2','eksponen 2','keterangan 3','mantissa 3','eksponen 3','keterangan 4 (jawabannya pecahan)','mantissa 4','eksponen 4'],
  buat:function(p){
    var kiri=[],kanan=[],bahas=[];
    for(var i=0;i<4;i++){
      var L=gTeks(p[3*i]),m=gTeks(p[3*i+1]).replace('.',','),e=gBulat(p[3*i+2],'p'+(3*i+3));
      if(L.indexOf('{}')<0)throw new Error('p'+(3*i+1)+' harus memuat {} sebagai tempat bilangan');
      var baku=(m==='1'?'':m+' × ')+'10^{'+sgn(e)+'}';
      kiri.push(L.replace('{}',M(baku)));
      var hasil;
      if(i<3)hasil=desimalBaku(m,e);
      else{
        var v=gAngka(m,'p11')*Math.pow(10,e),d=Math.round(1/v);
        if(Math.abs(d*v-1)>1e-9)throw new Error('bilangan ke-4 harus sama dengan 1/n untuk suatu bilangan bulat n');
        hasil='\\frac{1}{'+d+'}';
      }
      hasil=M(hasil);
      kanan.push(hasil);bahas.push(baku+' = '+hasil);
    }
    var pengecoh=M(desimalBaku(gTeks(p[4]),gBulat(p[5],'p6')+1));
    kanan.push(pengecoh);
    cekBeda(kanan,'Jawaban jodoh');
    return {soal:'Dalam alam semesta, terdapat berbagai ukuran yang sangat kecil hingga yang sangat besar. Jodohkan setiap ukuran dalam bentuk baku berikut dengan bentuk desimal atau pecahannya!',
      kiri:kiri,kanan:kanan,bahas:bahas.join('; ')};
  }
},

AKAR_SEDERHANA:{
  ujian:'X',materi:'Bentuk Akar',kesulitan:'Sedang',tipe:'ISIAN',
  indikator:'Menyederhanakan bentuk akar',
  param:['bilangan di dalam akar (mis. 252)'],
  buat:function(p){
    var n=gBulat(p[0],'p1'),s=akar(n);
    if(s.k===1)throw new Error(n+' tidak dapat disederhanakan; pilih bilangan dengan faktor kuadrat');
    if(s.m===1)throw new Error(n+' bilangan kuadrat sempurna; pilih bilangan lain');
    return {soal:'Bentuk paling sederhana dari '+M('\\sqrt{'+n+'}')+' adalah …',isian:polosAkar(s.k,s.m),
      bahas:'\\sqrt{'+n+'} = \\sqrt{'+(s.k*s.k)+' × '+s.m+'} = '+fAkar(s.k,s.m)};
  }
},

AKAR_OPERASI:{
  ujian:'X',materi:'Bentuk Akar',kesulitan:'Sedang',tipe:'ISIAN',
  indikator:'Menyederhanakan dan mengoperasikan bentuk akar',
  param:['bilangan bebas kuadrat m (mis. 6)','koefisien akar ke-1','koefisien akar ke-2 (dikurangkan)','koefisien akar ke-3 (dijumlahkan)'],
  buat:function(p){
    var m=gBulat(p[0],'p1'),a=gBulat(p[1],'p2'),b=gBulat(p[2],'p3'),c=gBulat(p[3],'p4');
    if(m<2||!bebasKuadrat(m))throw new Error('p1 harus bilangan bebas kuadrat ≥ 2 (mis. 2, 3, 5, 6, 7)');
    if(a<2||b<2||c<2)throw new Error('koefisien minimal 2');
    var h=a-b+c;if(h<2)throw new Error('hasil koefisien harus ≥ 2');
    return {soal:'Tentukan bentuk akar paling sederhana dari hasil operasi berikut!\n'+M('\\sqrt{'+(a*a*m)+'} − \\sqrt{'+(b*b*m)+'} + \\sqrt{'+(c*c*m)+'} = …'),
      isian:polosAkar(h,m),bahas:fAkar(a,m)+' − '+fAkar(b,m)+' + '+fAkar(c,m)+' = '+fAkar(h,m)};
  }
},

AKAR_JODOH:{
  ujian:'X',materi:'Bentuk Akar',kesulitan:'Sulit',tipe:'JODOH',
  indikator:'Menentukan pasangan bentuk akar yang bernilai sama (menyederhanakan, mengoperasikan, merasionalkan)',
  param:['p (√p × √q)','q','r (√r ÷ √s)','s','c (c ÷ √d)','d','e (e ÷ (√f + √g))','f','g'],
  buat:function(p){
    var v=p.slice(0,9).map(function(x,i){return gBulat(x,'p'+(i+1));});
    var P=v[0],Q=v[1],R=v[2],S=v[3],C=v[4],D=v[5],E=v[6],F=v[7],G=v[8];
    var s1=akar(P*Q);
    if(R%S!==0)throw new Error('r harus habis dibagi s');
    var s2=akar(R/S);
    if(!bebasKuadrat(D)||C%D!==0)throw new Error('d harus bebas kuadrat dan c habis dibagi d');
    if(!bebasKuadrat(F)||!bebasKuadrat(G)||F<=G||E%(F-G)!==0)throw new Error('f > g, keduanya bebas kuadrat, dan e habis dibagi (f − g)');
    var h=E/(F-G);
    var j4=fAkar(h,F)+' − '+fAkar(h,G);
    var kiri=['\\sqrt{'+P+'} × \\sqrt{'+Q+'}','\\frac{\\sqrt{'+R+'}}{\\sqrt{'+S+'}}','\\frac{'+C+'}{\\sqrt{'+D+'}}','\\frac{'+E+'}{\\sqrt{'+F+'} + \\sqrt{'+G+'}}'];
    var kanan=[fAkar(s1.k,s1.m),fAkar(s2.k,s2.m),fAkar(C/D,D),j4,fAkar(h,F)+' + '+fAkar(h,G)];
    kiri=kiri.map(M);kanan=kanan.map(M);
    cekBeda(kanan,'Jawaban jodoh');
    return {soal:'Pasangkan setiap ekspresi di bawah dengan bentuk lain yang nilainya sama!',kiri:kiri,kanan:kanan,
      bahas:kiri.map(function(k,i){return k+' = '+kanan[i];}).join('; ')};
  }
},

SUHU_AKAR:{
  ujian:'X',materi:'Bentuk Akar',kesulitan:'Sulit',tipe:'BS',
  indikator:'Membandingkan nilai eksak bentuk akar dengan hasil pengukuran dalam bentuk desimal',
  param:['pembilang c (suhu = −c/√m)','m','nilai √m yang diketahui (mis. 2,236068)','bacaan alat A (mis. −4,4719)','bacaan alat B','bacaan alat C'],
  buat:function(p){
    var c=gBulat(p[0],'p1'),m=gBulat(p[1],'p2'),r=gAngka(p[2],'p3'),A=gAngka(p[3],'p4'),B=gAngka(p[4],'p5'),C=gAngka(p[5],'p6');
    if(!bebasKuadrat(m)||m<2||c%m!==0)throw new Error('m bebas kuadrat dan c habis dibagi m');
    if(Math.abs(r-Math.sqrt(m))>5e-7)throw new Error('p3 bukan nilai √'+m+' (6 angka desimal)');
    var k=c/m;
    function nilai(v){
      var dA=Math.abs(A-v),dB=Math.abs(B-v),dC=Math.abs(C-v);
      return [v<A,dC<dA&&dC<dB,dB>dA,Math.min(Math.abs(dA-dB),Math.abs(dC-dA),Math.abs(dC-dB))];
    }
    var x=nilai(-k*r),y=nilai(-k*Math.sqrt(m));
    if(x[0]!==y[0]||x[1]!==y[1]||x[2]!==y[2]||x[3]<5e-6)throw new Error('bacaan alat terlalu dekat satu sama lain; jarakkan minimal 0,00001');
    var fr=M('−\\frac{'+c+'}{\\sqrt{'+m+'}}');
    function bacaan(t){return gTeks(t).replace(/^-/,MINUS).replace('.',',');}
    return {soal:'Sebuah perusahaan pengekspor buah menggunakan ruang pendingin untuk menjaga kesegaran buah selama pengiriman jalur laut. Suhu ruangan harus dijaga pada batas yang presisi.\n'+
      'Teknisi menetapkan bahwa suhu optimal ruang pendingin tersebut tepat '+fr+' °C. Untuk memantau suhu, dipasang tiga alat ukur digital di titik yang sama. Saat suhu ruangan tepat bernilai optimal, ketiga alat menampilkan:\n'+
      '| Alat ukur | A | B | C\n| Bacaan | '+bacaan(p[3])+' °C | '+bacaan(p[4])+' °C | '+bacaan(p[5])+' °C\n'+
      'Diketahui '+M('\\sqrt{'+m+'} ≈ '+rb(r))+'. Membagi '+fr+' secara langsung amatlah sulit. Ingatlah QS. Al-Insyirah: "Sesungguhnya beserta kesulitan ada kemudahan."\nTentukan Benar atau Salah setiap pernyataan berikut.',
      opsi:['Suhu optimal sebenarnya lebih rendah daripada angka yang ditampilkan alat ukur A.','Alat ukur C menampilkan nilai yang paling akurat.','Pembacaan alat ukur B kurang akurat dibandingkan alat ukur A.'],
      kunci:bsKunci(x.slice(0,3)),
      bahas:fr+' = '+fAkar(-k,1).replace('-',MINUS)+'\\sqrt{'+m+'} ≈ '+rb(+(-k*r).toFixed(6))+'.'};
  }
},

/* ---------------- KELAS XI ---------------- */
BARISAN_ARIT:{
  ujian:'XI',materi:'Barisan Aritmetika',kesulitan:'Mudah',tipe:'PG',
  indikator:'Menentukan rumus suku ke-n barisan aritmetika',
  param:['suku pertama a','beda b'],
  buat:function(p){
    var a=gBulat(p[0],'p1'),b=gBulat(p[1],'p2');
    if(Math.abs(b)<2)throw new Error('beda minimal 2 atau −2');
    if(Math.abs(a)<2)throw new Error('|a| minimal 2');
    function lin(b,c){
      var bn=(Math.abs(b)===1?'':Math.abs(b))+'n';
      if(b>0)return bn+(c>0?' + '+c:c<0?' − '+Math.abs(c):'');
      return c===0?MINUS+bn:sgn(c)+' − '+bn;
    }
    var B=Math.abs(b),deret=[0,1,2,3,4].map(function(i){return sgn(a+i*b);}).join(', ');
    var opsi=[lin(b,a-b),lin(b,a),sgn(a)+' · '+B+'^{n}',sgn(a)+'n · '+B+'^{n}',B+' · '+(a<0?'('+sgn(a)+')':a)+'^{n}'].map(M);
    cekBeda(opsi,'Pilihan');
    return {soal:'Perhatikan barisan berikut!\n'+deret+', …\nRumus suku ke-'+M('n')+' ('+M('U_{n}')+') yang mewakili barisan di atas adalah …',opsi:opsi,kunci:'A',
      bahas:'a = '+sgn(a)+', b = '+sgn(b)+'. U_{n} = a + (n − 1)b = '+lin(b,a-b)+'.'};
  }
},

BARISAN_GEO:{
  ujian:'XI',materi:'Barisan Geometri',kesulitan:'Mudah',tipe:'PG',
  indikator:'Menentukan rumus suku ke-n barisan geometri',
  param:['suku pertama a (habis dibagi r)','rasio r'],
  buat:function(p){
    var a=gBulat(p[0],'p1'),r=gBulat(p[1],'p2');
    if(r<2)throw new Error('rasio minimal 2');
    if(a%r!==0)throw new Error('a harus habis dibagi r');
    var c=a/r;if(c===r||c<2)throw new Error('a ÷ r harus ≥ 2 dan berbeda dari r');
    var deret=[0,1,2,3,4].map(function(i){return rb(a*Math.pow(r,i));}).join(', ');
    var opsi=[c+' · '+r+'^{n}',a+' · '+r+'^{n}',c+'n · '+r+'^{n}',r+'n · '+c+'^{n}',r+' · '+c+'^{n}'].map(M);
    cekBeda(opsi,'Pilihan');
    return {soal:'Perhatikan barisan berikut!\n'+deret+', …\nRumus suku ke-'+M('n')+' ('+M('U_{n}')+') yang mewakili barisan di atas adalah …',opsi:opsi,kunci:'A',
      bahas:'a = '+a+', r = '+r+'. U_{n} = ar^{n−1} = '+a+' · '+r+'^{n−1} = \\frac{'+a+'}{'+r+'} · '+r+'^{n} = '+c+' · '+r+'^{n}.'};
  }
},

DERET_JODOH:{
  ujian:'XI',materi:'Deret',kesulitan:'Sedang',tipe:'JODOH',
  indikator:'Menentukan jumlah lima suku pertama dari rumus suku ke-n',
  param:['p pada U_n = n/p − 1/p','q pada U_n = qn − q','r pada U_n = r^(−n)','b pada U_n = b^(kn)','k pada U_n = b^(kn)'],
  buat:function(p){
    var P=gBulat(p[0],'p1'),Q=gBulat(p[1],'p2'),R=gBulat(p[2],'p3'),B=gBulat(p[3],'p4'),K=gBulat(p[4],'p5');
    if(P<2||Q<2||R<2||B<2||K<1)throw new Error('p, q, r, b ≥ 2 dan k ≥ 1');
    var r5=Math.pow(R,5),g=Math.pow(B,K),s4=0;for(var i=1;i<=5;i++)s4+=Math.pow(g,i);
    if(s4>1e7)throw new Error('b^(kn) terlalu besar');
    var kiri=['U_{n} = \\frac{n}{'+P+'} − \\frac{1}{'+P+'}','U_{n} = '+Q+'n − '+Q,'U_{n} = '+R+'^{−n}','U_{n} = '+B+'^{'+(K===1?'':K)+'n}'];
    var kanan=['S_{5} = '+pecahan(10,P),'S_{5} = '+rb(10*Q),'S_{5} = '+pecahan(r5-1,r5*(R-1)),'S_{5} = '+rb(s4)];
    kiri=kiri.map(M);kanan=kanan.map(M);
    cekBeda(kanan,'Jawaban jodoh');
    return {soal:'Pasangkan setiap rumus suku ke-n ('+M('U_{n}')+') dengan jumlah lima suku pertamanya ('+M('S_{5}')+')!',kiri:kiri,kanan:kanan,
      bahas:kiri.map(function(k,i){return k+' → '+kanan[i];}).join('; ')};
  }
},

RELAWAN:{
  ujian:'XI',materi:'Barisan Geometri',kesulitan:'Sulit',tipe:'BS',
  indikator:'Menyelesaikan masalah kontekstual barisan dan deret geometri',
  param:['nama tokoh','r = banyak relawan yang direkrut setiap orang','pekan ke-k (pernyataan 1)','klaim banyak relawan baru pekan ke-k','n pekan pertama (pernyataan 2)','klaim jumlah relawan n pekan pertama','klaim jumlah 3 pekan bila satu relawan pekan pertama merekrut r+1 orang'],
  buat:function(p){
    var nm=gTeks(p[0]),r=gBulat(p[1],'p2'),k=gBulat(p[2],'p3'),X=gBulat(p[3],'p4'),n=gBulat(p[4],'p5'),Y=gBulat(p[5],'p6'),Z=gBulat(p[6],'p7');
    if(!nm)throw new Error('p1 (nama) kosong');
    if(r<2||k<2||n<2)throw new Error('r, k, n minimal 2');
    var uk=Math.pow(r,k),sn=0;for(var i=1;i<=n;i++)sn+=Math.pow(r,i);
    var z=r+(r*r+1)+r*(r*r+1);
    return {soal:'Dalam kampanye sosial bertema "Satu Orang '+kata(r).charAt(0).toUpperCase()+kata(r).slice(1)+' Kebaikan", '+nm+' mengawali gerakan pada pekan pertama dengan merekrut '+r+' orang relawan untuk membagikan paket sembako kepada kaum dhuafa.\n'+
      'Setiap relawan yang telah bertugas mengader tepat '+r+' relawan baru pada pekan berikutnya. Pola ini berlangsung teratur setiap pekan tanpa ada rantai yang terputus.\nTentukan Benar atau Salah setiap pernyataan berikut.',
      opsi:['Relawan baru yang direkrut khusus pada pekan ke-'+k+' ada '+rb(X)+' orang.','Seluruh relawan yang direkrut pada '+n+' pekan pertama ada '+rb(Y)+' orang.',
        'Jika pada pekan kedua salah seorang relawan dari pekan pertama merekrut '+(r+1)+' orang (relawan lain tetap '+r+'), seluruh relawan yang direkrut pada 3 pekan pertama ada '+rb(Z)+' orang.'],
      kunci:bsKunci([X===uk,Y===sn,Z===z]),
      bahas:'U_{'+k+'} = '+r+'^{'+k+'} = '+rb(uk)+'; S_{'+n+'} = '+rb(sn)+'; skenario: '+r+' + '+(r*r+1)+' + '+(r*(r*r+1))+' = '+z+'.'};
  }
},

DERET_TAKHINGGA:{
  ujian:'XI',materi:'Deret',kesulitan:'Sulit',tipe:'BS',
  indikator:'Menentukan kekonvergenan dan jumlah deret geometri tak hingga',
  param:['a (pembilang suku pertama)','b (basis penyebut)','k pada pernyataan "konvergen"','k pada pernyataan "divergen"','k pada pernyataan nilai S','klaim nilai S (boleh pecahan, mis. 3/2)'],
  buat:function(p){
    var a=gBulat(p[0],'p1'),b=gBulat(p[1],'p2'),k1=gBulat(p[2],'p3'),k2=gBulat(p[3],'p4'),k3=gBulat(p[4],'p5');
    var cl=gTeks(p[5]).replace(/−/g,'-'),m=/^(-?\d+)(?:\/(\d+))?$/.exec(cl);
    if(!m)throw new Error('p6 harus bilangan bulat atau pecahan a/b');
    if(a<2||b<=a)throw new Error('2 ≤ a < b');
    function rasio(k){return a/Math.pow(b,k);}
    function konv(k){return Math.abs(rasio(k))<1;}
    var S3n=a,S3d=Math.pow(b,k3)-a; /* S = a/(b^k − a) untuk k ≥ 0; umum: r/(1−r) */
    var r3=rasio(k3),S=konv(k3)?r3/(1-r3):null,klaim=Number(m[1])/(m[2]?Number(m[2]):1);
    var benar3=S!==null&&Math.abs(S-klaim)<1e-9;
    var kl=m[2]?pecahan(Number(m[1]),Number(m[2])):sgn(Number(m[1]));
    return {soal:'Perhatikan deret geometri tak hingga berikut!\n'+M('S = \\frac{'+a+'}{'+b+'^{k}} + \\frac{'+(a*a)+'}{'+b+'^{2k}} + \\frac{'+(a*a*a)+'}{'+b+'^{3k}} + …')+'\ndengan '+M('k')+' bilangan bulat. Tentukan Benar atau Salah setiap pernyataan berikut.',
      opsi:['Deret '+M('S')+' konvergen ketika '+M('k = '+sgn(k1))+'.','Deret '+M('S')+' divergen ketika '+M('k = '+sgn(k2))+'.','Ketika '+M('k = '+sgn(k3))+', nilai deret '+M('S = '+kl)+'.'],
      kunci:bsKunci([konv(k1),!konv(k2),benar3]),
      bahas:'r = \\frac{'+a+'}{'+b+'^{k}}. Konvergen bila −1 < r < 1.'+(S!==null&&k3>=0?' Untuk k = '+k3+': S = \\frac{r}{1 − r} = '+pecahan(S3n,S3d)+'.':'')};
  }
},

BAKTERI:{
  ujian:'XI',materi:'Barisan Geometri',kesulitan:'Sulit',tipe:'BS',
  indikator:'Menyelesaikan masalah pertumbuhan dan peluruhan',
  param:['populasi awal A','A menjadi berapa kali lipat','populasi awal B','B menyusut berapa %','selang waktu (menit)','waktu pernyataan 1 (menit)','klaim populasi A','waktu pernyataan 2 (menit)','klaim populasi B','waktu pernyataan 3 (menit, A lebih banyak dari B?)'],
  buat:function(p){
    var A0=gBulat(p[0],'p1'),g=gBulat(p[1],'p2'),B0=gBulat(p[2],'p3'),pr=gAngka(p[3],'p4'),t=gBulat(p[4],'p5'),
        T1=gBulat(p[5],'p6'),X=gAngka(p[6],'p7'),T2=gBulat(p[7],'p8'),Y=gAngka(p[8],'p9'),T3=gBulat(p[9],'p10');
    if(g<2||pr<=0||pr>=100||t<1)throw new Error('kelipatan ≥ 2, persen antara 0 dan 100, selang ≥ 1 menit');
    [T1,T2,T3].forEach(function(T){if(T%t!==0||T<=0)throw new Error('setiap waktu harus kelipatan '+t+' menit');});
    function PA(T){return A0*Math.pow(g,T/t);}
    function PB(T){return B0*Math.pow(1-pr/100,T/t);}
    var dekat=function(x,y){return Math.abs(x-y)<1e-6;};
    if(dekat(PA(T3),PB(T3)))throw new Error('pada waktu pernyataan 3 populasi A dan B sama');
    var kl={2:'dua kali lipat',3:'tiga kali lipat',4:'empat kali lipat'}[g]||(g+' kali lipat');
    return {soal:'Populasi awal bakteri A sebanyak '+rb(A0)+', sedangkan bakteri B sebanyak '+rb(B0)+'. Populasi bakteri A bertumbuh menjadi '+kl+' setiap '+t+' menit, sedangkan populasi bakteri B menyusut '+rb(pr)+'% setiap '+t+' menit.\nTentukan Benar atau Salah setiap pernyataan berikut.',
      opsi:['Populasi bakteri A setelah '+lamaWaktu(T1)+' sebanyak '+rb(X)+'.','Populasi bakteri B setelah '+lamaWaktu(T2)+' sebanyak '+rb(Y)+'.','Populasi bakteri A lebih banyak daripada bakteri B setelah '+lamaWaktu(T3)+'.'],
      kunci:bsKunci([dekat(PA(T1),X),dekat(PB(T2),Y),PA(T3)>PB(T3)]),
      bahas:'A('+lamaWaktu(T1)+') = '+rb(PA(T1))+'; B('+lamaWaktu(T2)+') = '+rb(+PB(T2).toFixed(4))+'; A('+lamaWaktu(T3)+') = '+rb(PA(T3))+', B = '+rb(+PB(T3).toFixed(4))+'.'};
  }
}
};

/* Satu baris Parameter → satu soal (objek). Melempar Error bila angka tidak cocok. */
function bangunDariParameter(baris){
  var ujian=gTeks(baris[0]).toUpperCase(),nomor=parseInt(baris[1],10),paket=gTeks(baris[2]).toUpperCase(),nama=gTeks(baris[3]).toUpperCase();
  var T=TEMPLATE[nama];
  if(!T)throw new Error('template "'+baris[3]+'" tidak dikenal');
  if(!ujian)throw new Error('kolom ujian kosong');
  if(!(nomor>=1))throw new Error('nomor harus angka ≥ 1');
  if(!/^[A-Z]$/.test(paket))throw new Error('paket harus satu huruf');
  var h=T.buat(baris.slice(4).map(function(x){return x==null?'':x;}));
  var opsi,kunci;
  if(T.tipe==='JODOH'){
    var n=h.kiri.length;
    opsi=h.kanan.map(function(k,i){return (i<n?h.kiri[i]:'')+' || '+k;});
    kunci='berpasangan (lihat opsi)';
  }else if(T.tipe==='ISIAN'){opsi=[];kunci=h.isian;}
  else{opsi=h.opsi;kunci=h.kunci;}
  return {id:ujian+'-'+('0'+nomor).slice(-2)+paket,ujian:ujian,nomor:nomor,paket:paket,kesulitan:T.kesulitan,materi:T.materi,indikator:T.indikator,
    tipe:T.tipe,soal:h.soal,opsi:opsi,kunci:kunci,pembahasan:h.bahas||'',template:nama};
}

/* ==========================  KONFIGURASI  ========================== */
var KONFIG={
  ID_SPREADSHEET:'',     /* kosongkan bila skrip dibuat dari dalam Google Sheet */
  TOLERANSI_MENIT:2,     /* kelonggaran pengiriman setelah waktu habis */
  MAKS_SALAH_PIN:5,
  KUNCI_MENIT:10,
  LAYANAN:'remedial-asts'
};
var SH={atur:'Pengaturan',param:'Parameter',soal:'Soal',siswa:'Siswa',sesi:'Sesi',skor:'Skor',jawaban:'Jawaban',rekap:'Rekap',analisis:'Analisis Butir',panduan:'Panduan Template'};
var HDR={
  'Pengaturan':['kunci','nilai','keterangan'],
  'Parameter':['ujian','nomor','paket','template','p1','p2','p3','p4','p5','p6','p7','p8','p9','p10','p11','p12','status'],
  'Soal':['id','ujian','nomor','paket','kesulitan','materi','indikator','tipe','soal','opsi_A','opsi_B','opsi_C','opsi_D','opsi_E','kunci','bobot','aktif','sumber','pembahasan'],
  'Siswa':['kelas','absen','nama','pin','ujian'],
  'Sesi':['nonce','kelas','absen','nama','ujian','kombinasi','mulai_ms','batas_ms','status','susunan_json','simpanan_json','simpan_ms','nilai','mulai','lanjut','pindah_tab','hasil_json','terkunci','jumlah_kunci','riwayat_kunci'],
  'Skor':['waktu','kelas','absen','nama','ujian','kombinasi','nilai','nilai_akhir','skor','maks','soal_benar_penuh','jumlah_soal','per_materi','durasi_menit','pindah_tab','catatan','nonce'],
  'Jawaban':['nonce','waktu','kelas','absen','nama','ujian','kombinasi','nilai','jawaban_json','skor_json']
};
var CS={nonce:0,kelas:1,absen:2,nama:3,ujian:4,komb:5,mulai:6,batas:7,status:8,susunan:9,simpanan:10,simpanMs:11,nilai:12,teks:13,lanjut:14,tab:15,hasil:16,kunci:17,jmlKunci:18,riwKunci:19};
var KS={waktu:0,kelas:1,absen:2,nama:3,ujian:4,komb:5,nilai:6,akhir:7,materi:12,catatan:15,nonce:16};
var KQ={id:0,ujian:1,nomor:2,paket:3,kesulitan:4,materi:5,indikator:6,tipe:7,soal:8,opsi:9,kunci:14,bobot:15,aktif:16,sumber:17,bahas:18};
var ATUR_AWAL=[
  ['JUDUL','Remedial ASTS Matematika','Judul yang tampil di halaman siswa'],
  ['STATUS','BUKA','BUKA = siswa boleh mulai · TUTUP = siswa tidak bisa mulai (yang sedang mengerjakan tetap bisa menyelesaikan)'],
  ['TOKEN','','Kode yang dibagikan guru saat remedial dimulai. Kosongkan bila tanpa token.'],
  ['DURASI_MENIT','60','Batas waktu mengerjakan, dihitung sejak siswa mulai'],
  ['UJIAN_AKTIF','X, XI','Ujian yang boleh dikerjakan (pisahkan dengan koma)'],
  ['ACAK_SOAL','TIDAK','TIDAK = urutan nomor tetap (mudah ke sulit) · YA = urutan soal diacak per siswa'],
  ['ACAK_OPSI','YA','YA = urutan pilihan PG, PG kompleks, dan jawaban menjodohkan diacak per siswa'],
  ['MAKS_PERCOBAAN','1','Berapa kali satu siswa boleh mengerjakan'],
  ['TAMPILKAN_NILAI','YA','YA = siswa melihat nilainya setelah mengirim'],
  ['KKTP','75','Batas ketuntasan'],
  ['NILAI_MAKS','','Nilai akhir remedial paling tinggi (mis. 75). Kosong = tidak dibatasi'],
  ['KELAS_ANALISIS','','Kelas untuk Analisis Butir, mis. X-1, XI-2. Kosong = semua kelas'],
  ['KUNCI_OTOMATIS','YA','YA = layar siswa terkunci bila keluar/minimize/pindah tab/mengubah ukuran jendela; dibuka dengan KODE_BUKA'],
  ['WAJIB_LAYAR_PENUH','YA','YA = siswa hanya bisa masuk bila halaman dalam layar penuh; keluar dari layar penuh saat mengerjakan → layar terkunci (bila KUNCI_OTOMATIS = YA)'],
  ['KODE_BUKA','','Kode pembuka layar terkunci. Diberikan guru kepada siswa yang terkunci. Boleh diganti kapan saja (berlaku seketika).']
];

/* ==========================  UTILITAS  ========================== */
function agora(){return Date.now();}
function gagal(kode,pesan){return {kode:kode,pesan:pesan};}
function ss(){return KONFIG.ID_SPREADSHEET?SpreadsheetApp.openById(KONFIG.ID_SPREADSHEET):SpreadsheetApp.getActiveSpreadsheet();}
function lembar(nama){
  var s=ss().getSheetByName(nama);
  if(!s)throw gagal('setelan','Server belum disiapkan (sheet "'+nama+'" tidak ada). Guru perlu menjalankan siapkan().');
  return s;
}
function isi(nama){var s=lembar(nama);return s.getLastRow()<2?[]:s.getRange(2,1,s.getLastRow()-1,s.getLastColumn()).getValues();}
function norm(x){return String(x==null?'':x).toUpperCase().replace(/\s+/g,'').slice(0,20);}
function teks(x){return String(x==null?'':x).trim();}
function ya(x){return /^(YA|Y|YES|TRUE|1|BENAR)$/i.test(teks(x));}
function tanggal(ms){return Utilities.formatDate(new Date(ms),Session.getScriptTimeZone(),'yyyy-MM-dd HH:mm:ss');}
function bulat(x,d){var f=Math.pow(10,d||0);return Math.round(x*f)/f;}
function acak(arr){for(var i=arr.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=arr[i];arr[i]=arr[j];arr[j]=t;}return arr;}
function rentang(n){var a=[];for(var i=0;i<n;i++)a.push(i);return a;}
function rahasia(){
  var p=PropertiesService.getScriptProperties(),s=p.getProperty('RAHASIA');
  if(!s){s=Utilities.getUuid()+Utilities.getUuid();p.setProperty('RAHASIA',s);}
  return s;
}
function tanda(nonce){return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(nonce,rahasia())).replace(/=+$/,'');}
function sama(a,b){
  a=String(a);b=String(b);
  if(a.length!==b.length)return false;
  var d=0;for(var i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);
  return d===0;
}
function tokenAcak(){var h='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',s='';for(var i=0;i<6;i++)s+=h.charAt(Math.floor(Math.random()*h.length));return s;}
function ui(){try{return SpreadsheetApp.getUi();}catch(e){return null;}}
function lapor(pesan){var u=ui();if(u)u.alert(pesan);else Logger.log(pesan);}
var HURUF='ABCDE';

/* ==========================  PENGATURAN & BANK SOAL  ========================== */
function atur(){
  var m={};
  isi(SH.atur).forEach(function(r){var k=teks(r[0]).toUpperCase();if(k)m[k]=teks(r[1]);});
  function angka(k,def,min,max){var v=parseInt(m[k],10);if(!(v>=min))v=def;return Math.min(max,v);}
  function des(k){var v=parseFloat(String(m[k]||'').replace(',','.'));return v>=0?v:null;}
  return {
    judul:m.JUDUL||'Remedial ASTS Matematika',
    buka:(m.STATUS||'BUKA').toUpperCase()!=='TUTUP',
    token:(m.TOKEN||'').toUpperCase(),
    durasi:angka('DURASI_MENIT',60,1,600),
    ujianAktif:(m.UJIAN_AKTIF==null?'X,XI':m.UJIAN_AKTIF).split(/[,;]/).map(norm).filter(String),
    acakSoal:m.ACAK_SOAL==null?false:ya(m.ACAK_SOAL),
    acakOpsi:m.ACAK_OPSI==null?true:ya(m.ACAK_OPSI),
    maksPercobaan:angka('MAKS_PERCOBAAN',1,1,50),
    tampilNilai:m.TAMPILKAN_NILAI==null?true:ya(m.TAMPILKAN_NILAI),
    kktp:des('KKTP')==null?75:des('KKTP'),
    nilaiMaks:des('NILAI_MAKS'),
    kunciOtomatis:m.KUNCI_OTOMATIS==null?true:ya(m.KUNCI_OTOMATIS),
    kodeBuka:(m.KODE_BUKA||'').toUpperCase(),
    layarPenuh:m.WAJIB_LAYAR_PENUH==null?true:ya(m.WAJIB_LAYAR_PENUH),
    kelasAnalisis:(m.KELAS_ANALISIS||'').split(/[,;]/).map(norm).filter(String)
  };
}
function kesulitanBaku(x){
  var t=teks(x).toUpperCase();
  if(t==='MUDAH'||t==='LOTS')return 'Mudah';
  if(t==='SEDANG'||t==='MOTS')return 'Sedang';
  if(t==='SULIT'||t==='SUKAR'||t==='HOTS')return 'Sulit';
  return '';
}
/* ISIAN: "6√7" atau beberapa kunci "6√7 | 6 akar 7" */
function normIsian(s){
  return String(s==null?'':s).toLowerCase().replace(/−/g,'-').replace(/akar|sqrt|v/g,'√').replace(/[\s()]/g,'').replace(/\./g,'').replace(/^1√/,'√');
}
function urai(r,baris){
  var e=[];
  var b={baris:baris,id:teks(r[KQ.id]),ujian:norm(r[KQ.ujian]),paket:teks(r[KQ.paket]).toUpperCase(),nomor:parseInt(r[KQ.nomor],10),kesulitan:kesulitanBaku(r[KQ.kesulitan]),
    materi:teks(r[KQ.materi])||'Umum',tipe:teks(r[KQ.tipe]).toUpperCase(),soal:teks(r[KQ.soal]),opsi:[],
    bobot:parseFloat(String(r[KQ.bobot]===''||r[KQ.bobot]==null?'1':r[KQ.bobot]).replace(',','.')),aktif:teks(r[KQ.aktif])===''||ya(r[KQ.aktif])};
  for(var i=0;i<5;i++){var o=teks(r[KQ.opsi+i]);if(o)b.opsi.push(o);else break;}
  for(var j=b.opsi.length;j<5;j++)if(teks(r[KQ.opsi+j]))e.push('opsi '+HURUF[j]+' terisi padahal opsi sebelumnya kosong');
  var kt=teks(r[KQ.kunci]),k=kt.toUpperCase().split(/[\s,;]+/).filter(String);
  if(!b.id)e.push('id kosong');
  if(!b.ujian)e.push('ujian kosong (mis. X atau XI)');
  if(!/^[A-Z]$/.test(b.paket))e.push('paket harus satu huruf, mis. A');
  if(!(b.nomor>=1))e.push('nomor harus angka ≥ 1');
  if(!b.kesulitan)e.push('kesulitan harus Mudah, Sedang, atau Sulit');
  if(!b.soal)e.push('teks soal kosong');
  if(!(b.bobot>0))e.push('bobot harus angka > 0');
  if(b.tipe==='PG'||b.tipe==='PGK'){
    if(b.opsi.length<2)e.push('minimal 2 opsi');
    k=k.map(function(x){return HURUF.indexOf(x);});
    if(!k.length||k.some(function(x){return x<0||x>=b.opsi.length;}))e.push('kunci harus huruf opsi yang ada');
    if(b.tipe==='PG'&&k.length!==1)e.push('kunci PG harus tepat satu huruf');
    k=k.filter(function(x,i){return k.indexOf(x)===i;}).sort();
  }else if(b.tipe==='BS'){
    if(b.opsi.length<1)e.push('minimal 1 pernyataan');
    k=k.map(function(x){return x==='BENAR'?'B':x==='SALAH'?'S':x;});
    if(k.length!==b.opsi.length||k.some(function(x){return x!=='B'&&x!=='S';}))e.push('kunci BS harus B atau S sebanyak pernyataan ('+b.opsi.length+')');
  }else if(b.tipe==='JODOH'){
    /* opsi = "kiri || kanan"; baris pengecoh = "|| kanan" */
    b.kiri=[];b.kanan=[];
    b.opsi.forEach(function(o,i){
      var p=o.split('||');
      if(p.length!==2){e.push('opsi '+HURUF[i]+' menjodohkan harus berbentuk  kiri || kanan');return;}
      var ki=p[0].trim(),ka=p[1].trim();
      if(!ka)e.push('opsi '+HURUF[i]+': bagian kanan kosong');
      b.kanan.push(ka);if(ki)b.kiri.push({t:ki,j:i});
    });
    if(b.kiri.length<2)e.push('menjodohkan perlu minimal 2 pasangan');
    k=b.kiri.map(function(x){return x.j;});
  }else if(b.tipe==='ISIAN'){
    k=kt.split('|').map(normIsian).filter(String);
    if(!k.length)e.push('kunci isian kosong');
    b.format=k.every(function(x){return /^\d*√\d+$/.test(x);})?'akar':'teks';
  }else e.push('tipe harus PG, PGK, BS, JODOH, atau ISIAN');
  b.kunci=k;b.galat=e;
  return b;
}
function ujianDari(b){return b.ujian;}
function bacaBank(){
  var semua=isi(SH.soal).map(function(r,i){return urai(r,i+2);}).filter(function(b){return b.id||b.soal;});
  var id={},peta={},uj={};
  semua.forEach(function(b){
    if(id[b.id])b.galat.push('id ganda dengan baris '+id[b.id]);else id[b.id]=b.baris;
    peta[b.id]=b;
    if(!b.aktif||!b.ujian||!(b.nomor>=1))return;
    var u=uj[b.ujian]=uj[b.ujian]||{};
    var n=u[b.nomor]=u[b.nomor]||{};
    if(n[b.paket])b.galat.push('paket '+b.paket+' nomor '+b.nomor+' ganda');
    n[b.paket]=b;
  });
  return {semua:semua,aktif:semua.filter(function(b){return b.aktif;}),peta:peta,ujian:uj};
}
function nomorUjian(bk,u){return Object.keys(bk.ujian[u]||{}).map(Number).sort(function(a,b){return a-b;});}

/* ==========================  MENU GURU  ========================== */
function onOpen(){
  var u=ui();if(!u)return;
  u.createMenu('Remedial ASTS')
    .addItem('Perbarui rekap & analisis butir','perbaruiRekap')
    .addItem('Bangun soal dari Parameter','bangunSoal')
    .addItem('Periksa bank soal','periksaBank')
    .addItem('Buat token baru','tokenBaru')
    .addItem('Buat kode pembuka baru','kodeBukaBaru')
    .addSeparator()
    .addItem('Aktifkan pembaruan otomatis (tiap 5 menit)','aktifkanOtomatis')
    .addItem('Matikan pembaruan otomatis','matikanOtomatis')
    .addSeparator()
    .addItem('Siapkan / lengkapi sheet','siapkan')
    .addToUi();
}

/* Jalankan SEKALI dari editor (aman dijalankan ulang; tidak menimpa data). */
function siapkan(diam){
  var book=ss();
  Object.keys(HDR).concat([SH.rekap,SH.analisis,SH.panduan]).forEach(function(nama){
    var sh=book.getSheetByName(nama)||book.insertSheet(nama),h=HDR[nama];
    if(h&&(sh.getLastRow()===0||sh.getLastColumn()<h.length)){   /* juga melengkapi kolom baru pada sheet lama */
      sh.getRange(1,1,1,h.length).setValues([h]).setFontWeight('bold');
      sh.setFrozenRows(1);
    }
  });
  var at=book.getSheetByName(SH.atur);
  at.getRange('B:B').setNumberFormat('@');
  var ada={};
  if(at.getLastRow()>1)at.getRange(2,1,at.getLastRow()-1,1).getValues().forEach(function(r){ada[teks(r[0]).toUpperCase()]=1;});
  var baru=ATUR_AWAL.filter(function(r){return !ada[r[0]];}).map(function(r){return r[0]==='TOKEN'?[r[0],tokenAcak(),r[2]]:r[0]==='KODE_BUKA'?[r[0],kodeAcak(),r[2]]:r.slice();});
  if(baru.length)at.getRange(at.getLastRow()+1,1,baru.length,3).setValues(baru);
  at.setColumnWidth(1,170);at.setColumnWidth(2,220);at.setColumnWidth(3,560);

  var pr=book.getSheetByName(SH.param);
  pr.getRange('A:P').setNumberFormat('@');
  if(pr.getLastRow()<2&&typeof PARAM_AWAL==='undefined')Logger.log('File "Bank Soal" belum ditempel: sheet Parameter dibiarkan kosong.');
  if(pr.getLastRow()<2&&typeof PARAM_AWAL!=='undefined'){
    var rows=PARAM_AWAL.map(function(r){var x=r.map(String);while(x.length<16)x.push('');return x.concat(['']);});
    pr.getRange(2,1,rows.length,17).setValues(rows);
    pr.setColumnWidth(17,380);
  }
  tulisPanduan(book.getSheetByName(SH.panduan));
  var so=book.getSheetByName(SH.soal);
  so.getRange('A:S').setNumberFormat('@');
  so.getRange('I:N').setWrap(true);so.setColumnWidth(9,420);
  var sw=book.getSheetByName(SH.siswa);
  sw.getRange('A:A').setNumberFormat('@');sw.getRange('D:E').setNumberFormat('@');
  book.getSheetByName(SH.sesi).getRange('J:K').setNumberFormat('@');
  book.getSheetByName(SH.sesi).getRange('Q:Q').setNumberFormat('@');
  book.getSheetByName(SH.jawaban).getRange('I:J').setNumberFormat('@');
  rahasia();
  var hasil='';
  if(so.getLastRow()<2)hasil=bangunSoal(true)+'\n\n';
  var cek=periksaBank(true);
  if(diam!==true)lapor('Siap.\n\n'+hasil+cek+'\n\nToken ada di sheet Pengaturan. Langkah berikutnya: Deploy sebagai Aplikasi web (lihat petunjuk di bagian atas kode).');
  return cek;
}

function tulisPanduan(sh){
  sh.clear();
  var out=[['template','ujian','tipe','materi','kesulitan','arti p1, p2, p3, …']];
  Object.keys(TEMPLATE).forEach(function(n){var T=TEMPLATE[n];out.push([n,T.ujian,T.tipe,T.materi,T.kesulitan,T.param.map(function(x,i){return 'p'+(i+1)+' = '+x;}).join('\n')]);});
  out.push(['','','','','','']);
  out.push(['CARA MENAMBAH PAKET','','','','','1. Di sheet Parameter, salin satu baris nomor yang ingin ditambah.\n2. Ganti huruf paket (mis. F) dan ubah angka-angkanya.\n3. Menu Remedial ASTS → Bangun soal dari Parameter. Kunci dihitung otomatis; kolom status menunjukkan OK atau masalahnya.']);
  out.push(['MENULIS RUMUS','','','','','\\frac{a}{b} = pecahan · \\sqrt{x} = akar · x^{2} = pangkat · U_{n} = indeks · baris diawali | = tabel']);
  out.push(['SOAL MANUAL','','','','','Soal yang diketik langsung di sheet Soal diberi sumber = MANUAL agar tidak tertimpa saat soal dibangun ulang. Tipe: PG, PGK, BS, JODOH (opsi "kiri || kanan", pengecoh "|| kanan"), ISIAN (kunci mis. 6√7, beberapa kunci dipisah |).']);
  sh.getRange(1,1,out.length,6).setValues(out);
  sh.getRange(1,1,1,6).setFontWeight('bold');sh.setFrozenRows(1);
  sh.getRange('F:F').setWrap(true);sh.setColumnWidth(1,170);sh.setColumnWidth(6,560);
}

/* Parameter → Soal. Baris Soal bersumber PARAMETER diganti; baris MANUAL dipertahankan. */
function bangunSoal(diam){
  var lock=LockService.getScriptLock();lock.waitLock(25000);
  var ok=0,salah=[],pesan;
  try{
    var pr=lembar(SH.param),so=lembar(SH.soal);
    var data=isi(SH.param),status=[],baru=[],dipakai={};
    data.forEach(function(r,i){
      if(!teks(r[0])&&!teks(r[3])){status.push(['']);return;}
      try{
        var q=bangunDariParameter(r.slice(0,16));
        if(dipakai[q.id])throw new Error('ujian/nomor/paket ganda dengan baris '+dipakai[q.id]);
        dipakai[q.id]=i+2;
        var o=q.opsi.slice();while(o.length<5)o.push('');
        if(o.length>5)throw new Error('lebih dari 5 opsi');
        baru.push([q.id,q.ujian,String(q.nomor),q.paket,q.kesulitan,q.materi,q.indikator,q.tipe,q.soal].concat(o).concat([q.kunci,'1','YA','PARAMETER',q.pembahasan]));
        status.push(['OK · kunci '+q.kunci]);ok++;
      }catch(e){status.push(['MASALAH: '+(e.message||e)]);salah.push('Parameter baris '+(i+2)+': '+(e.message||e));}
    });
    if(status.length)pr.getRange(2,17,status.length,1).setValues(status);
    /* pertahankan baris manual, termasuk kolom aktif/bobot yang diubah guru pada baris parameter */
    var lama=isi(SH.soal),manual=[],setel={};
    lama.forEach(function(r){
      if(teks(r[KQ.sumber]).toUpperCase()==='PARAMETER')setel[teks(r[KQ.id])]={bobot:r[KQ.bobot],aktif:r[KQ.aktif]};
      else if(teks(r[KQ.id])||teks(r[KQ.soal]))manual.push(r.slice(0,HDR.Soal.length));
    });
    baru.forEach(function(r){var s=setel[r[0]];if(s){r[KQ.bobot]=String(s.bobot===''?'1':s.bobot);r[KQ.aktif]=String(s.aktif===''?'YA':s.aktif);}});
    var semua=baru.concat(manual).sort(function(x,y){return x[0]<y[0]?-1:x[0]>y[0]?1:0;});
    if(so.getLastRow()>1)so.getRange(2,1,so.getLastRow()-1,HDR.Soal.length).clearContent();
    if(semua.length)so.getRange(2,1,semua.length,HDR.Soal.length).setValues(semua);
    pesan='Soal dibangun dari Parameter: '+ok+' berhasil'+(salah.length?', '+salah.length+' bermasalah:\n'+salah.join('\n'):'.')+(manual.length?'\nSoal manual dipertahankan: '+manual.length+'.':'');
  }finally{lock.releaseLock();}
  if(diam===true)return pesan;
  lapor(pesan+'\n\n'+periksaBank(true));
}

function periksaBank(diam){
  var bk=bacaBank(),a=atur(),out=[];
  bk.semua.forEach(function(b){if(b.galat.length)out.push('Baris '+b.baris+' ('+(b.id||'tanpa id')+'): '+b.galat.join('; '));});
  var ring=Object.keys(bk.ujian).sort().map(function(u){
    var no=nomorUjian(bk,u),komb=1;
    var rinci=no.map(function(n){var pk=Object.keys(bk.ujian[u][n]).sort();komb*=pk.length;return n+'('+pk.join('')+')';});
    return 'Ujian '+u+': '+no.length+' nomor · '+rinci.join(' ')+' · '+komb.toLocaleString('id-ID')+' kombinasi'+(a.ujianAktif.indexOf(u)<0?' · TIDAK AKTIF (lihat UJIAN_AKTIF)':'');
  }).join('\n');
  if(!ring)ring='Belum ada soal aktif.';
  var pesan=out.length?('Ada '+out.length+' soal bermasalah (siswa tidak bisa mulai sebelum diperbaiki):\n'+out.join('\n')+'\n\n'+ring):('Bank soal baik.\n'+ring);
  if(diam===true)return pesan;
  lapor(pesan);
}
function kodeAcak(){var s='';for(var i=0;i<6;i++)s+=Math.floor(Math.random()*10);return s;}
function kodeBukaBaru(){
  var at=lembar(SH.atur),v=at.getLastRow()<2?[]:at.getRange(2,1,at.getLastRow()-1,1).getValues(),t=kodeAcak();
  for(var i=0;i<v.length;i++)if(teks(v[i][0]).toUpperCase()==='KODE_BUKA'){at.getRange(i+2,2).setValue(t);lapor('Kode pembuka baru: '+t+'\nKode lama tidak berlaku lagi.');return;}
  at.appendRow(['KODE_BUKA',t,'Kode pembuka layar terkunci']);lapor('Kode pembuka baru: '+t);
}
function tokenBaru(){
  var at=lembar(SH.atur),v=at.getLastRow()<2?[]:at.getRange(2,1,at.getLastRow()-1,1).getValues(),t=tokenAcak();
  for(var i=0;i<v.length;i++)if(teks(v[i][0]).toUpperCase()==='TOKEN'){at.getRange(i+2,2).setValue(t);lapor('Token baru: '+t+'\nSiswa yang sedang mengerjakan tidak terpengaruh.');return;}
  at.appendRow(['TOKEN',t,'Kode yang dibagikan guru']);lapor('Token baru: '+t);
}
function aktifkanOtomatis(){
  matikanOtomatis(true);
  ScriptApp.newTrigger('pemicuRekap').timeBased().everyMinutes(5).create();
  lapor('Pembaruan otomatis aktif: Rekap dan Analisis Butir diperbarui setiap 5 menit bila ada nilai baru, dan sesi yang waktunya habis dinilai otomatis.');
}
function matikanOtomatis(diam){
  ScriptApp.getProjectTriggers().forEach(function(t){if(t.getHandlerFunction()==='pemicuRekap')ScriptApp.deleteTrigger(t);});
  if(diam!==true)lapor('Pembaruan otomatis dimatikan.');
}
function pemicuRekap(){
  var p=PropertiesService.getScriptProperties();
  if(p.getProperty('REKAP_KOTOR')!=='1'&&p.getProperty('SESI_TERBUKA')!=='1')return;
  perbaruiRekap(true);
}

/* ==========================  WEB APP  ========================== */
function doGet(e){
  var a=null;try{a=atur();}catch(x){}
  return ContentService.createTextOutput(JSON.stringify({ok:true,layanan:KONFIG.LAYANAN,siap:!!a,judul:a?a.judul:''}))
    .setMimeType(ContentService.MimeType.JSON);
}
function doPost(e){
  var out,lewatForm=!!(e&&e.parameter&&e.parameter.transport==='form');
  try{
    var raw=lewatForm?String(e.parameter.payload||''):((e&&e.postData&&e.postData.contents)||'');
    if(raw.length>100000)throw gagal('besar','Data terlalu besar.');
    var req;
    try{req=JSON.parse(raw);}catch(x){throw gagal('format','Permintaan tidak valid.');}
    if(!req||typeof req!=='object')throw gagal('format','Permintaan tidak valid.');
    var f={info:aksiInfo,mulai:aksiMulai,lanjut:aksiLanjut,simpan:aksiSimpan,kirim:aksiKirim,kunci:aksiKunci,buka:aksiBuka}[req.action];
    if(!f)throw gagal('aksi','Aksi tidak dikenal.');
    out=f(req);
  }catch(err){
    if(err&&err.kode)out={ok:false,kode:err.kode,pesan:err.pesan};
    else{out={ok:false,kode:'galat',pesan:'Terjadi galat di server. Coba lagi atau hubungi gurumu.'};console.error(err&&err.stack?err.stack:err);}
  }
  if(lewatForm)return jawabForm(out,e.parameter);
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
/* Jalur Safe Exam Browser: formulir ke iframe tersembunyi, balasan lewat postMessage HANYA ke asal halaman. */
function jawabForm(out,p){
  var rid=String(p.rid||''),asal=String(p.asal||'');
  if(!/^[A-Za-z0-9]{1,40}$/.test(rid)||!/^(https:\/\/[A-Za-z0-9.-]+(:\d+)?|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/.test(asal)){
    return ContentService.createTextOutput(JSON.stringify({ok:false,kode:'format',pesan:'Permintaan tidak valid.'})).setMimeType(ContentService.MimeType.JSON);
  }
  var aman=function(x){return JSON.stringify(x).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');};
  return HtmlService.createHtmlOutput('<script>window.top.postMessage('+aman({remedialRid:rid,data:out})+','+aman(asal)+');<\/script>')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function daftarSiswa(){return isi(SH.siswa).filter(function(r){return teks(r[0])!==''||teks(r[1])!=='';});}
/* ujian siswa: kolom ujian di sheet Siswa, atau dari awalan kelas (XI-… → XI, X-… → X) */
function tebakUjian(kelas,daftarU){
  var k=norm(kelas),cocok=daftarU.filter(function(u){return k.indexOf(u)===0;}).sort(function(a,b){return b.length-a.length;});
  return cocok[0]||'';
}

function aksiInfo(){
  var a=atur(),bk=bacaBank();
  var uj=a.ujianAktif.filter(function(u){return bk.ujian[u];}).map(function(u){return {ujian:u,jumlah:nomorUjian(bk,u).length};});
  return {ok:true,judul:a.judul,buka:a.buka,durasi:a.durasi,ujian:uj,modeTerbuka:!daftarSiswa().length,perluToken:!!a.token,maksPercobaan:a.maksPercobaan,layarPenuh:a.layarPenuh};
}

function bukaSesi(tokenSesi){
  var bagian=String(tokenSesi||'').split('.');
  if(bagian.length!==2||!sama(bagian[1],tanda(bagian[0])))throw gagal('sesi','Sesi tidak valid. Masuk ulang dengan data dirimu.');
  var sh=lembar(SH.sesi),n=sh.getLastRow()-1;
  if(n<1)throw gagal('sesi','Sesi tidak ditemukan. Masuk ulang.');
  var kol=sh.getRange(2,1,n,1).getValues();
  for(var i=0;i<n;i++)if(String(kol[i][0])===bagian[0]){
    return {sh:sh,baris:i+2,row:sh.getRange(i+2,1,1,HDR.Sesi.length).getValues()[0]};
  }
  throw gagal('sesi','Sesi tidak ditemukan (mungkin dihapus guru). Masuk ulang.');
}
function sisaDetik(row){return Math.max(0,Math.floor((Number(row[CS.batas])-agora())/1000));}
/* bentuk soal yang dikirim ke peramban: TANPA kunci */
function soalKlien(susunan,peta){
  return susunan.map(function(s,i){
    var b=peta[s.id];
    if(!b)throw gagal('setelan','Soal '+s.id+' tidak ditemukan lagi di bank soal. Hubungi gurumu.');
    var q={no:i+1,tipe:b.tipe,soal:b.soal};
    if(b.tipe==='PG'||b.tipe==='PGK')q.opsi=s.p.map(function(k){return b.opsi[k];});
    else if(b.tipe==='BS')q.opsi=b.opsi.slice();
    else if(b.tipe==='JODOH'){q.kiri=b.kiri.map(function(x){return x.t;});q.opsi=s.p.map(function(k){return b.kanan[k];});}
    else{q.opsi=[];q.format=b.format;}
    return q;
  });
}
function paketSesi(row,lanjut){
  var bk=bacaBank(),sus=JSON.parse(row[CS.susunan]||'[]'),simp=null;
  try{simp=row[CS.simpanan]?JSON.parse(row[CS.simpanan]):null;}catch(x){simp=null;}
  return {ok:true,sesi:row[CS.nonce]+'.'+tanda(String(row[CS.nonce])),nama:String(row[CS.nama]),kelas:String(row[CS.kelas]),absen:Number(row[CS.absen]),ujian:String(row[CS.ujian]),
    sisaDetik:sisaDetik(row),durasi:Math.round((Number(row[CS.batas])-Number(row[CS.mulai]))/60000),
    soal:soalKlien(sus,bk.peta),simpanan:simp,pindahTab:Number(row[CS.tab]||0),lanjut:!!lanjut,
    kunciOtomatis:atur().kunciOtomatis,layarPenuh:atur().layarPenuh,terkunci:Number(row[CS.kunci]||0)===1};
}

/* Kombinasi paket per nomor: paket yang paling jarang dipakai di kelas itu didahulukan (acak bila seri),
   lalu dipastikan kombinasinya belum dipakai teman sekelas. */
function pilihKombinasi(bk,u,data,kelas){
  var no=nomorUjian(bk,u),hit={},sudah={};
  no.forEach(function(n){hit[n]={};Object.keys(bk.ujian[u][n]).forEach(function(p){hit[n][p]=0;});});
  data.forEach(function(row){
    if(norm(row[CS.kelas])!==kelas||String(row[CS.ujian])!==u||String(row[CS.status])==='batal')return;
    var k=String(row[CS.komb]||'');sudah[k]=1;
    k.split(' ').forEach(function(t){var m=/^(\d+)([A-Z])$/.exec(t);if(m&&hit[m[1]]&&hit[m[1]][m[2]]!=null)hit[m[1]][m[2]]++;});
  });
  function satu(seimbang){
    return no.map(function(n){
      var pk=Object.keys(hit[n]);
      if(seimbang){var min=Math.min.apply(null,pk.map(function(p){return hit[n][p];}));pk=pk.filter(function(p){return hit[n][p]===min;});}
      return n+pk[Math.floor(Math.random()*pk.length)];
    }).join(' ');
  }
  var k=satu(true);
  for(var i=0;i<20&&sudah[k];i++)k=satu(i<10);
  return k;
}

function aksiMulai(req){
  var a=atur();
  var kelas=norm(req.kelas),absen=parseInt(req.absen,10),pin=teks(req.pin),nama=teks(req.nama).slice(0,40),token=teks(req.token).toUpperCase();
  if(!kelas||!(absen>=1&&absen<=99))throw gagal('data','Isi kelas dan nomor absen dengan benar.');
  if(a.layarPenuh&&req.layarPenuh!==true)throw gagal('layar','Buka halaman dalam layar penuh dulu, lalu tekan Mulai lagi. Bila tombol tidak berhasil, muat ulang halaman remedial terbaru.');
  var cache=CacheService.getScriptCache(),kunci='gagal:'+kelas+':'+absen;
  if(Number(cache.get(kunci)||0)>=KONFIG.MAKS_SALAH_PIN)throw gagal('kunci','Terlalu banyak percobaan salah. Tunggu '+KONFIG.KUNCI_MENIT+' menit atau minta bantuan gurumu.');
  function salah(kode,pesan){cache.put(kunci,String(Number(cache.get(kunci)||0)+1),KONFIG.KUNCI_MENIT*60);throw gagal(kode,pesan);}
  if(a.token&&!sama(token,a.token))salah('token','Token salah. Periksa token dari gurumu.');

  var daftar=daftarSiswa(),ujian='';
  if(daftar.length){
    var s=null;
    for(var i=0;i<daftar.length;i++){if(norm(daftar[i][0])===kelas&&parseInt(daftar[i][1],10)===absen){s=daftar[i];break;}}
    if(!s||!sama(teks(s[3]),pin))salah('masuk','Kelas, nomor absen, atau PIN tidak cocok. Hanya siswa yang terdaftar remedial yang dapat masuk.');
    nama=teks(s[2])||('No. '+absen);ujian=norm(s[4]);
  }else if(!nama)throw gagal('nama','Isi nama lengkapmu.');
  cache.remove(kunci);

  var bk=bacaBank();
  if(!ujian)ujian=tebakUjian(kelas,Object.keys(bk.ujian));
  if(!ujian||!bk.ujian[ujian])throw gagal('ujian','Soal untuk kelas '+kelas+' tidak ditemukan. Tulis kelas diawali X atau XI (mis. X-1), atau hubungi gurumu.');

  var lock=LockService.getScriptLock();lock.waitLock(25000);
  try{
    var sh=lembar(SH.sesi),data=sh.getLastRow()<2?[]:sh.getRange(2,1,sh.getLastRow()-1,HDR.Sesi.length).getValues(),now=agora(),pakai=0,terbuka=-1,habis=false;
    for(var r=0;r<data.length;r++){
      var row=data[r];
      if(norm(row[CS.kelas])!==kelas||parseInt(row[CS.absen],10)!==absen||String(row[CS.status])==='batal')continue;
      pakai++;
      if(String(row[CS.status])==='mulai'){
        if(Number(row[CS.batas])+KONFIG.TOLERANSI_MENIT*60000>now)terbuka=r;else habis=true;
      }
    }
    if(terbuka>=0){
      var rw=data[terbuka];rw[CS.lanjut]=Number(rw[CS.lanjut]||0)+1;
      sh.getRange(terbuka+2,CS.lanjut+1).setValue(rw[CS.lanjut]);
      return paketSesi(rw,true);
    }
    if(!a.buka)throw gagal('tutup','Remedial sedang ditutup oleh guru.');
    if(a.ujianAktif.indexOf(ujian)<0)throw gagal('tutup','Remedial kelas '+ujian+' belum dibuka.');
    if(pakai>=a.maksPercobaan)throw gagal('sudah',habis?'Waktumu sudah habis. Jawaban yang sempat tersimpan akan dinilai. Hubungi gurumu bila perlu.':'Kamu sudah mengerjakan remedial ini.');
    var rusak=bk.aktif.filter(function(b){return b.ujian===ujian&&b.galat.length;});
    if(rusak.length)throw gagal('setelan','Bank soal belum siap (soal '+rusak[0].id+' bermasalah). Hubungi gurumu.');
    var komb=pilihKombinasi(bk,ujian,data,kelas);
    var pilih=komb.split(' ').map(function(t){var m=/^(\d+)([A-Z])$/.exec(t);return bk.ujian[ujian][m[1]][m[2]];});
    if(a.acakSoal)acak(pilih);
    var susunan=pilih.map(function(b){
      var n=b.tipe==='JODOH'?b.kanan.length:(b.tipe==='PG'||b.tipe==='PGK')?b.opsi.length:0,p=rentang(n);
      if(a.acakOpsi)acak(p);
      return {id:b.id,p:p};
    });
    var nonce=Utilities.getUuid();
    var baru=[nonce,kelas,absen,nama,ujian,komb,now,now+a.durasi*60000,'mulai',JSON.stringify(susunan),'','','',tanggal(now),0,0,'',0,0,''];
    sh.appendRow(baru);
    PropertiesService.getScriptProperties().setProperty('SESI_TERBUKA','1');
    return paketSesi(baru,false);
  }finally{lock.releaseLock();}
}

function aksiLanjut(req){
  var s=bukaSesi(req.sesi),row=s.row;
  if(String(row[CS.status])==='selesai')return {ok:true,selesai:true,hasil:JSON.parse(row[CS.hasil]||'{"ok":true}')};
  if(String(row[CS.status])!=='mulai')throw gagal('sesi','Sesi ini sudah dibatalkan guru. Masuk ulang.');
  if(Number(row[CS.batas])+KONFIG.TOLERANSI_MENIT*60000<agora())return {ok:true,habis:true,simpanan:row[CS.simpanan]?JSON.parse(row[CS.simpanan]):null};
  var j=Number(row[CS.lanjut]||0)+1;row[CS.lanjut]=j;s.sh.getRange(s.baris,CS.lanjut+1).setValue(j);
  return paketSesi(row,true);
}

/* ---------- kunci otomatis: layar dikunci di server; hanya KODE_BUKA yang membukanya ---------- */
function aksiKunci(req){
  var lock=LockService.getScriptLock();lock.waitLock(25000);
  try{
    var s=bukaSesi(req.sesi),row=s.row,now=agora();
    if(String(row[CS.status])!=='mulai')return {ok:true,selesai:String(row[CS.status])==='selesai'};
    if(now>Number(row[CS.batas])+KONFIG.TOLERANSI_MENIT*60000)return {ok:true,habis:true};
    var alasan={tab:'pindah tab/minimize',fokus:'keluar jendela',ukuran:'ubah ukuran jendela',layar:'keluar layar penuh'}[req.alasan]||'lainnya';
    var menit=Math.max(0,Math.floor((now-Number(row[CS.mulai]))/60000));
    if(Number(row[CS.kunci]||0)!==1){
      /* jawaban terakhir sebelum terkunci disimpan */
      var soal=soalKlien(JSON.parse(row[CS.susunan]),bacaBank().peta);
      if(Array.isArray(req.jawaban))s.sh.getRange(s.baris,CS.simpanan+1,1,2).setValues([[JSON.stringify(bersihkan(req.jawaban,soal)),now]]);
      var riw=String(row[CS.riwKunci]||'');riw=(riw?riw+'; ':'')+'menit '+menit+' '+alasan;
      s.sh.getRange(s.baris,CS.kunci+1,1,3).setValues([[1,Number(row[CS.jmlKunci]||0)+1,riw.slice(0,2000)]]);
    }
    return {ok:true,terkunci:true};
  }finally{lock.releaseLock();}
}
function aksiBuka(req){
  var s=bukaSesi(req.sesi),row=s.row,a=atur();
  if(Number(row[CS.kunci]||0)!==1)return {ok:true};
  var cache=CacheService.getScriptCache(),k='buka:'+row[CS.nonce],n=Number(cache.get(k)||0);
  if(n>=KONFIG.MAKS_SALAH_PIN)throw gagal('kunci','Terlalu banyak kode salah. Tunggu '+KONFIG.KUNCI_MENIT+' menit atau panggil gurumu.');
  if(!a.kodeBuka||!sama(teks(req.kode).toUpperCase(),a.kodeBuka)){cache.put(k,String(n+1),KONFIG.KUNCI_MENIT*60);throw gagal('kode','Kode pembuka salah. Minta kode kepada gurumu.');}
  cache.remove(k);
  s.sh.getRange(s.baris,CS.kunci+1).setValue(0);
  return {ok:true,sisaDetik:sisaDetik(row)};
}

/* memeriksa bentuk jawaban dari peramban (indeks tampilan) */
function bersihkan(jwb,soal){
  if(!Array.isArray(jwb))jwb=[];
  return soal.map(function(q,i){
    var v=jwb[i],n=q.opsi.length;
    function idx(x){return typeof x==='number'&&x>=0&&x<n&&x%1===0;}
    if(q.tipe==='PG')return idx(v)?v:null;
    if(q.tipe==='PGK'){
      if(!Array.isArray(v))return [];
      return v.filter(function(x,k){return idx(x)&&v.indexOf(x)===k;}).sort();
    }
    if(q.tipe==='JODOH'){var o=[];for(var k=0;k<q.kiri.length;k++)o.push(Array.isArray(v)&&idx(v[k])?v[k]:null);return o;}
    if(q.tipe==='ISIAN')return typeof v==='string'?v.slice(0,40):'';
    var b=[];for(var j=0;j<n;j++)b.push(Array.isArray(v)&&(v[j]==='B'||v[j]==='S')?v[j]:null);
    return b;
  });
}

function aksiSimpan(req){
  var s=bukaSesi(req.sesi),row=s.row,now=agora();
  if(String(row[CS.status])==='selesai')return {ok:true,selesai:true};
  if(String(row[CS.status])!=='mulai')throw gagal('sesi','Sesi ini sudah dibatalkan guru.');
  if(now>Number(row[CS.batas])+KONFIG.TOLERANSI_MENIT*60000)return {ok:true,habis:true,sisaDetik:0};
  if(Number(row[CS.kunci]||0)===1)return {ok:true,terkunci:true,sisaDetik:sisaDetik(row)};   /* jawaban tidak berubah selama terkunci */
  var soal=soalKlien(JSON.parse(row[CS.susunan]),bacaBank().peta);
  var jw=bersihkan(req.jawaban,soal),tab=Math.max(Number(row[CS.tab]||0),Math.min(9999,parseInt(req.pindahTab,10)||0));
  s.sh.getRange(s.baris,CS.simpanan+1,1,2).setValues([[JSON.stringify(jw),now]]);
  s.sh.getRange(s.baris,CS.tab+1).setValue(tab);
  return {ok:true,sisaDetik:sisaDetik(row)};
}

/* ---------- penilaian ---------- */
function cocokIsian(b,jawab){
  var j=normIsian(jawab);if(!j)return 0;
  for(var i=0;i<b.kunci.length;i++){
    var k=b.kunci[i];
    if(b.format==='akar'){
      var x=/^(\d*)√(\d+)$/.exec(k),y=/^(\d*)√(\d+)$/.exec(j);
      if(x&&y&&parseInt(x[1]||'1',10)===parseInt(y[1]||'1',10)&&parseInt(x[2],10)===parseInt(y[2],10))return 1;
    }else if(j===k)return 1;
  }
  return 0;
}
function nilaiButir(b,jOrig){
  var k=b.kunci;
  if(b.tipe==='PG')return jOrig===k[0]?1:0;
  if(b.tipe==='PGK'){
    var benar=0,salah=0;jOrig.forEach(function(x){if(k.indexOf(x)>=0)benar++;else salah++;});
    return bulat(Math.max(0,(benar-salah)/k.length),4);
  }
  if(b.tipe==='ISIAN')return cocokIsian(b,jOrig);
  var t=0;for(var i=0;i<k.length;i++)if(jOrig[i]===k[i])t++;   /* BS dan JODOH */
  return bulat(t/k.length,4);
}
/* jawaban tampilan → jawaban asli (indeks opsi di sheet Soal) */
function keAsli(sus,jw,bk){
  return sus.map(function(s,i){
    var v=jw[i],b=bk.peta[s.id];
    if(!b||!s.p.length)return v;
    if(b.tipe==='PGK')return v.map(function(x){return s.p[x];}).sort();
    if(b.tipe==='JODOH')return v.map(function(x){return x==null?null:s.p[x];});
    return v==null?null:s.p[v];
  });
}
function hurufkan(b,v){
  if(b.tipe==='PG')return v==null?'':HURUF[v];
  if(b.tipe==='PGK')return v.map(function(x){return HURUF[x];}).join(',');
  if(b.tipe==='JODOH')return v.map(function(x,i){return (i+1)+'-'+(x==null?'?':HURUF[x]);}).join(',');
  if(b.tipe==='ISIAN')return String(v||'');
  return v.map(function(x){return x||'-';}).join(',');
}
function hitung(sus,jw,bk){
  var asli=keAsli(sus,jw,bk),skor=0,maks=0,penuh=0,grup={},urut=[],perButir={},jwButir={};
  sus.forEach(function(s,i){
    var b=bk.peta[s.id],f=nilaiButir(b,asli[i]);
    skor+=f*b.bobot;maks+=b.bobot;if(f===1)penuh++;
    if(!grup[b.materi]){grup[b.materi]={s:0,m:0};urut.push(b.materi);}
    grup[b.materi].s+=f*b.bobot;grup[b.materi].m+=b.bobot;
    perButir[s.id]=f;jwButir[s.id]=hurufkan(b,asli[i]);
  });
  return {nilai:maks?bulat(100*skor/maks,1):0,skor:bulat(skor,2),maks:maks,penuh:penuh,jumlah:sus.length,
    perMateri:urut.map(function(m){return {materi:m,persen:bulat(100*grup[m].s/grup[m].m,1)};}),perButir:perButir,jwButir:jwButir};
}
function selesaikan(sh,baris,row,jw,catatan,now){
  var bk=bacaBank(),sus=JSON.parse(row[CS.susunan]),a=atur();
  var h=hitung(sus,jw,bk),durasi=bulat((Math.min(now,Number(row[CS.batas])+KONFIG.TOLERANSI_MENIT*60000)-Number(row[CS.mulai]))/60000,1);
  var lanjut=Number(row[CS.lanjut]||0),tab=Number(row[CS.tab]||0),cat=catatan.slice();
  if(lanjut>0)cat.push('dibuka ulang '+lanjut+'x');
  if(tab>0)cat.push('keluar halaman '+tab+'x');
  if(Number(row[CS.jmlKunci]||0)>0)cat.push('terkunci '+row[CS.jmlKunci]+'x ('+String(row[CS.riwKunci]||'').slice(0,200)+')');
  var akhir=a.nilaiMaks!=null?Math.min(h.nilai,a.nilaiMaks):h.nilai;
  var hasil={ok:true,tampil:a.tampilNilai,nama:String(row[CS.nama])};
  if(a.tampilNilai){hasil.nilai=h.nilai;hasil.penuh=h.penuh;hasil.jumlah=h.jumlah;hasil.perMateri=h.perMateri;hasil.kktp=a.kktp;}
  var pm=h.perMateri.map(function(x){return x.materi+' '+x.persen+'%';}).join('; ');
  lembar(SH.skor).appendRow([tanggal(now),row[CS.kelas],row[CS.absen],row[CS.nama],row[CS.ujian],row[CS.komb],h.nilai,akhir,h.skor,h.maks,h.penuh,h.jumlah,pm,durasi,tab,cat.join('; '),row[CS.nonce]]);
  lembar(SH.jawaban).appendRow([row[CS.nonce],tanggal(now),row[CS.kelas],row[CS.absen],row[CS.nama],row[CS.ujian],row[CS.komb],h.nilai,JSON.stringify(h.jwButir),JSON.stringify(h.perButir)]);
  sh.getRange(baris,CS.status+1).setValue('selesai');
  sh.getRange(baris,CS.simpanan+1,1,3).setValues([[JSON.stringify(jw),now,h.nilai]]);
  sh.getRange(baris,CS.hasil+1).setValue(JSON.stringify(hasil));
  PropertiesService.getScriptProperties().setProperty('REKAP_KOTOR','1');
  return hasil;
}

function aksiKirim(req){
  var lock=LockService.getScriptLock();lock.waitLock(25000);
  try{
    var s=bukaSesi(req.sesi),row=s.row,now=agora();
    if(String(row[CS.status])==='selesai'){var lama=JSON.parse(row[CS.hasil]||'{"ok":true}');lama.ulang=true;return lama;}
    if(String(row[CS.status])!=='mulai')throw gagal('sesi','Sesi ini sudah dibatalkan guru.');
    var soal=soalKlien(JSON.parse(row[CS.susunan]),bacaBank().peta),cat=[],jw;
    var tab=Math.max(Number(row[CS.tab]||0),Math.min(9999,parseInt(req.pindahTab,10)||0));row[CS.tab]=tab;
    s.sh.getRange(s.baris,CS.tab+1).setValue(tab);
    if(now>Number(row[CS.batas])+KONFIG.TOLERANSI_MENIT*60000){
      var simp=null;try{simp=row[CS.simpanan]?JSON.parse(row[CS.simpanan]):null;}catch(x){}
      jw=bersihkan(simp,soal);cat.push('terlambat dikirim; dinilai dari simpanan otomatis terakhir');
    }else{
      if(Number(row[CS.kunci]||0)===1){
        var sk=null;try{sk=row[CS.simpanan]?JSON.parse(row[CS.simpanan]):null;}catch(x){}
        jw=bersihkan(sk,soal);cat.push('dikirim saat terkunci; dinilai dari jawaban saat layar terkunci');
      }else jw=bersihkan(req.jawaban,soal);
      if(req.otomatis)cat.push('dikirim otomatis saat waktu habis');
    }
    return selesaikan(s.sh,s.baris,row,jw,cat,now);
  }finally{lock.releaseLock();}
}

function nilaiSesiHabis(){
  var lock=LockService.getScriptLock();lock.waitLock(25000);
  var jml=0,terbuka=false;
  try{
    var sh=lembar(SH.sesi);if(sh.getLastRow()<2)return 0;
    var data=sh.getRange(2,1,sh.getLastRow()-1,HDR.Sesi.length).getValues(),now=agora(),bk=null;
    for(var r=0;r<data.length;r++){
      var row=data[r];
      if(String(row[CS.status])!=='mulai')continue;
      if(Number(row[CS.batas])+KONFIG.TOLERANSI_MENIT*60000>now){terbuka=true;continue;}
      bk=bk||bacaBank();
      var simp=null;try{simp=row[CS.simpanan]?JSON.parse(row[CS.simpanan]):null;}catch(x){}
      var soal=soalKlien(JSON.parse(row[CS.susunan]),bk.peta);
      selesaikan(sh,r+2,row,bersihkan(simp,soal),['waktu habis tanpa dikirim; dinilai dari simpanan otomatis terakhir'],Number(row[CS.batas]));
      jml++;
    }
    PropertiesService.getScriptProperties().setProperty('SESI_TERBUKA',terbuka?'1':'0');
  }finally{lock.releaseLock();}
  return jml;
}

/* ==========================  REKAP & ANALISIS BUTIR  ========================== */
function perbaruiRekap(diam){
  var habis=nilaiSesiHabis();
  PropertiesService.getScriptProperties().setProperty('REKAP_KOTOR','0');
  var a=atur(),bk=bacaBank(),skor=isi(SH.skor),now=agora();
  var terbaik={},percobaan={};
  skor.forEach(function(r){
    var k=norm(r[KS.kelas])+'|'+parseInt(r[KS.absen],10);percobaan[k]=(percobaan[k]||0)+1;
    if(!terbaik[k]||Number(r[KS.nilai])>Number(terbaik[k][KS.nilai]))terbaik[k]=r;
  });
  var siswa=Object.keys(terbaik).map(function(k){return terbaik[k];});
  tulisRekap(a,bk,siswa,percobaan,now);
  var n=tulisAnalisis(a,bk,terbaik,now);
  if(diam!==true)lapor('Rekap diperbarui ('+siswa.length+' siswa). Analisis butir: '+n+' peserta.'+(habis?'\n'+habis+' sesi yang waktunya habis telah dinilai.':''));
}

function tulisRekap(a,bk,siswa,percobaan,now){
  var sh=lembar(SH.rekap);sh.clear();
  var out=[],tebal=[],w=9;
  function baris(arr,b){while(arr.length<w)arr.push('');out.push(arr.slice(0,w));if(b)tebal.push(out.length);}
  function ringkas(lbl,rs){
    var v=rs.map(function(r){return Number(r[KS.akhir]);}),t=v.filter(function(x){return x>=a.kktp;}).length;
    var rata=v.length?bulat(v.reduce(function(p,q){return p+q;},0)/v.length,1):'';
    baris([lbl,v.length,rata,v.length?Math.max.apply(null,v):'',v.length?Math.min.apply(null,v):'',t,v.length-t,v.length?bulat(100*t/v.length,1):'']);
  }
  baris(['REKAP NILAI · '+a.judul],true);
  baris(['Diperbarui '+tanggal(now)+' · KKTP '+a.kktp+(a.nilaiMaks!=null?' · nilai akhir dibatasi '+a.nilaiMaks:'')+' · dipakai nilai tertinggi setiap siswa']);
  baris([]);
  var kelasL={};siswa.forEach(function(r){kelasL[norm(r[KS.kelas])]=1;});
  var ds=daftarSiswa();ds.forEach(function(r){kelasL[norm(r[0])]=1;});
  var kelas=Object.keys(kelasL).sort();
  baris(['1. Ringkasan per kelas (nilai akhir)'],true);
  baris(['Kelas','Peserta','Rata-rata','Tertinggi','Terendah','Tuntas','Belum tuntas','% Tuntas'],true);
  kelas.forEach(function(k){ringkas(k,siswa.filter(function(r){return norm(r[KS.kelas])===k;}));});
  baris([]);
  baris(['2. Kesetaraan paket per nomor — rata-rata skor butir (0–1). Selisih antarpaket > 0,25 ditandai: paket itu mungkin kurang setara'],true);
  baris(['Ujian · nomor','Paket A','Paket B','Paket C','Paket D','Paket E','Paket lain','Selisih','Catatan'],true);
  var jw=isi(SH.jawaban),nonce={};siswa.forEach(function(r){nonce[String(r[KS.nonce])]=1;});
  var skorId={};
  jw.forEach(function(r){if(!nonce[String(r[0])])return;var s={};try{s=JSON.parse(r[9]);}catch(x){}Object.keys(s).forEach(function(id){(skorId[id]=skorId[id]||[]).push(Number(s[id]));});});
  Object.keys(bk.ujian).sort().forEach(function(u){
    nomorUjian(bk,u).forEach(function(n){
      var pk=bk.ujian[u][n],rata={},lain=[];
      Object.keys(pk).forEach(function(p){var v=skorId[pk[p].id]||[];if(v.length)rata[p]=bulat(v.reduce(function(x,y){return x+y;},0)/v.length,2)+' (n='+v.length+')';});
      var angka=Object.keys(rata).map(function(p){return parseFloat(rata[p]);});
      Object.keys(pk).forEach(function(p){if('ABCDE'.indexOf(p)<0&&rata[p])lain.push(p+': '+rata[p]);});
      var sel=angka.length>1?bulat(Math.max.apply(null,angka)-Math.min.apply(null,angka),2):'';
      baris([u+' · no '+n,rata.A||'',rata.B||'',rata.C||'',rata.D||'',rata.E||'',lain.join('; '),sel,sel!==''&&sel>0.25?'periksa paket dengan rata-rata paling rendah/tinggi':'']);
    });
  });
  baris([]);
  baris(['3. Daftar nilai siswa'],true);
  baris(['Kelas','Absen','Nama','Ujian','Kombinasi paket','Nilai','Nilai akhir','Keterangan','Catatan'],true);
  var mulai=out.length+1,warna=[];
  var semua={};siswa.forEach(function(r){semua[norm(r[KS.kelas])+'|'+parseInt(r[KS.absen],10)]={r:r};});
  ds.forEach(function(r){var k=norm(r[0])+'|'+parseInt(r[1],10);if(!semua[k])semua[k]={kosong:[norm(r[0]),parseInt(r[1],10),teks(r[2]),norm(r[4])]};});
  Object.keys(semua).sort(function(x,y){var p=x.split('|'),q=y.split('|');return p[0]<q[0]?-1:p[0]>q[0]?1:Number(p[1])-Number(q[1]);}).forEach(function(k){
    var d=semua[k];
    if(d.r){var t=Number(d.r[KS.akhir])>=a.kktp;baris([d.r[KS.kelas],d.r[KS.absen],d.r[KS.nama],d.r[KS.ujian],d.r[KS.komb],d.r[KS.nilai],d.r[KS.akhir],t?'Tuntas':'Belum tuntas',(percobaan[k]>1?percobaan[k]+' percobaan; ':'')+d.r[KS.catatan]]);warna.push(t?'#e8f5e9':'#fdecea');}
    else{baris([d.kosong[0],d.kosong[1],d.kosong[2],d.kosong[3],'','','','Belum mengerjakan','']);warna.push('#f3f4f6');}
  });
  sh.getRange(1,1,out.length,w).setValues(out);
  tebal.forEach(function(r){sh.getRange(r,1,1,w).setFontWeight('bold');});
  if(warna.length)sh.getRange(mulai,1,warna.length,w).setBackgrounds(warna.map(function(c){var x=[];for(var i=0;i<w;i++)x.push(c);return x;}));
  sh.setColumnWidth(1,130);sh.setColumnWidth(3,220);sh.setColumnWidth(5,200);sh.setColumnWidth(9,300);
}

/* Analisis butir: per ujian, setiap nomor dirinci per paket. Kelompok atas/bawah = 27% peserta ujian itu. */
function tulisAnalisis(a,bk,terbaik,now){
  var sh=lembar(SH.analisis);sh.clear();
  var nonce={};Object.keys(terbaik).forEach(function(k){var r=terbaik[k];if(!a.kelasAnalisis.length||a.kelasAnalisis.indexOf(norm(r[KS.kelas]))>=0)nonce[String(r[KS.nonce])]=1;});
  var peserta=isi(SH.jawaban).filter(function(r){return nonce[String(r[0])];}).map(function(r){
    var j={},s={};try{j=JSON.parse(r[8]);s=JSON.parse(r[9]);}catch(x){}
    return {ujian:String(r[5]),nilai:Number(r[7]),j:j,s:s};
  });
  var w=11,out=[],tebal=[],warna=[];
  function baris(arr,b,c){while(arr.length<w)arr.push('');out.push(arr.slice(0,w));if(b)tebal.push(out.length);warna.push(c||null);}
  baris(['ANALISIS BUTIR · '+a.judul],true);
  baris(['Diperbarui '+tanggal(now)+' · Kelas: '+(a.kelasAnalisis.length?a.kelasAnalisis.join(', '):'semua')+' · Peserta: '+peserta.length]);
  baris(['p = rata-rata skor butir (0–1): > 0,70 mudah; 0,30–0,70 sedang; < 0,30 sukar. D = p kelompok atas − p kelompok bawah (27% nilai tertinggi/terendah di ujian itu): ≥ 0,30 baik; 0,20–0,29 cukup; < 0,20 kurang. Karena tiap siswa hanya mendapat satu paket per nomor, n per paket kecil; tafsirkan dengan hati-hati.']);
  Object.keys(bk.ujian).sort().forEach(function(u){
    var ps=peserta.filter(function(p){return p.ujian===u;}).sort(function(x,y){return y.nilai-x.nilai;});
    var N=ps.length,g=Math.max(1,Math.round(0.27*N)),atas=ps.slice(0,g),bawah=ps.slice(Math.max(g,N-g));
    baris([]);
    baris(['UJIAN '+u+' · peserta '+N+(N?' · rata-rata '+bulat(ps.reduce(function(x,p){return x+p.nilai;},0)/N,1):'')],true,'#e8eefc');
    baris(['No','Paket','ID','Tipe','Kesulitan','Kunci','n','p','D','Keputusan','Jawaban terbanyak'],true);
    function rata(kel,id){var v=kel.filter(function(p){return p.s[id]!=null;}).map(function(p){return Number(p.s[id]);});return v.length?v.reduce(function(x,y){return x+y;},0)/v.length:null;}
    nomorUjian(bk,u).forEach(function(n){
      Object.keys(bk.ujian[u][n]).sort().forEach(function(pk){
        var b=bk.ujian[u][n][pk],ikut=ps.filter(function(p){return p.s[b.id]!=null;}),m=ikut.length;
        var p=rata(ps,b.id),pa=rata(atas,b.id),pb=rata(bawah,b.id),D=(pa!=null&&pb!=null&&N>=8)?pa-pb:null;
        var kes=p==null?'':p>0.7?'mudah':p>=0.3?'sedang':'sukar';
        var kp=m===0?'Belum dikerjakan':D==null?'Data belum cukup':D>=0.3?'Dipakai':D>=0.2?'Diperbaiki':'Diperbaiki / diganti';
        var hit={};ikut.forEach(function(q){var x=String(q.j[b.id]||'(kosong)');hit[x]=(hit[x]||0)+1;});
        var top=Object.keys(hit).sort(function(x,y){return hit[y]-hit[x];}).slice(0,2).map(function(x){return x+' ('+hit[x]+')';}).join('; ');
        var kt=b.tipe==='BS'?b.kunci.join(','):b.tipe==='JODOH'?b.kunci.map(function(x,i){return (i+1)+'-'+HURUF[x];}).join(','):b.tipe==='ISIAN'?b.kunci.join(' | '):b.kunci.map(function(x){return HURUF[x];}).join(',');
        baris([n,pk,b.id,b.tipe,b.kesulitan,kt,m,p==null?'':bulat(p,2)+' '+kes,D==null?'':bulat(D,2),kp,top],false,D==null?null:D>=0.3?'#e8f5e9':D>=0.2?'#fff8e1':'#fdecea');
      });
    });
  });
  sh.getRange(1,1,out.length,w).setValues(out);
  tebal.forEach(function(r){sh.getRange(r,1,1,w).setFontWeight('bold');});
  sh.getRange(1,1,out.length,w).setBackgrounds(warna.map(function(c){var x=[];for(var i=0;i<w;i++)x.push(c||'#ffffff');return x;}));
  sh.setFrozenRows(3);sh.setColumnWidth(10,180);sh.setColumnWidth(11,260);
  return peserta.length;
}
