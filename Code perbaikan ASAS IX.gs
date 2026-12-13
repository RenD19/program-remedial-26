/* ==========================================================================
   SERVER PERBAIKAN ASAS MATEMATIKA KELAS IX  (Google Apps Script + Google Sheets)
   Untuk halaman siswa  perbaikan ASAS IX.html
   --------------------------------------------------------------------------
   Setiap siswa hanya mengerjakan ulang NOMOR YANG SALAH pada ASAS, dengan soal
   SETARA (angka berbeda). Soal, kunci, dan data siswa hanya ada di Google Sheet
   ini (server). Halaman siswa menerima soal setelah siswa masuk, tanpa kunci.
   Gambar soal dibuat otomatis oleh server (SVG) dari angka di kolom "gambar".

   PASANG SEKALI SAJA
   1. Buka Google Sheet "Perbaikan ASAS IX 2026/2027" (sudah berisi sheet Siswa & Soal).
   2. Ekstensi → Apps Script. Hapus isi Code.gs, tempel SELURUH isi file ini, Simpan.
   3. Pilih fungsi  siapkan  → Jalankan → izinkan akses. Sheet yang belum ada dibuat
      (Pengaturan, Sesi, Hasil, Rekap); data Siswa dan Soal TIDAK ditimpa.
      Muat ulang Google Sheet: muncul menu "Perbaikan ASAS".
   4. Deploy → Penerapan baru → Aplikasi web:
        Jalankan sebagai : Saya      Yang memiliki akses : Siapa saja
      Salin URL yang berakhiran /exec.
   5. Di  perbaikan ASAS IX.html  isi  window.PERBAIKAN_CONFIG={ENDPOINT:"URL /exec"}
   6. Uji: buka URL /exec → harus tampil {"ok":true,"layanan":"perbaikan-asas-ix",...}
   7. Menu Perbaikan ASAS → "Aktifkan pembaruan otomatis".

   SHEET SISWA (guru boleh mengubah kapan saja)
     nis | nama | kelas | pin | 1 | 2 | … | 14 | nilai_awal | nomor_ulang
   - Kolom 1–14 = skor ASAS per nomor (dari Analisa Nilai). Nomor yang skornya di bawah
     bobot nomor itu (sheet Soal) otomatis harus diulang.
   - nomor_ulang (opsional): isi mis.  2, 5, 7  untuk menentukan sendiri nomor yang diulang.
     Kosong = otomatis dari skor.
   - Siswa memilih kelas dan namanya dari daftar (diambil dari sheet ini saat halaman dibuka,
     setelah token benar), lalu mengetik PIN. Daftar nama tidak tersimpan di halaman siswa.
   - Menu "Buat PIN untuk siswa yang belum punya" mengisi PIN 4 angka.

   SHEET SOAL (satu baris = satu paket satu nomor)
     id | nomor | paket | tipe | bobot | materi | aktif | soal | gambar | pernyataan | opsi | kunci | pembahasan
   - tipe  PG · PGK (pilihan ganda kompleks) · BS (benar/salah) · JODOH (menjodohkan) · ISIAN
   - kunci PG  B · PGK  A,B,D · BS  B,S,B · JODOH  1-A, 2-C, 3-B · ISIAN  1232  atau  6√2
           (ISIAN angka: 1.232 / 1232 / 1232 cm² dianggap sama; beberapa kunci dipisah | )
   - soal: rumus LaTeX di antara $…$; baris yang diawali | menjadi tabel;
           baris  [gambar]  = letak gambar (bila tidak ada, gambar tampil setelah teks).
   - gambar: jenis + angka, mis.
       tabungKerucut d=14 t=12 T=36
       dilatasi A=(1,1) B=(3,1) C=(3,4) D=(1,4) P=(2,2) xmax=7 ymax=6
       gelasBola r=14 air=15 n=3 R=7
       tabungBola r=6
       tabung r=35 t=80
       kartesius xmin=-7 xmax=7 ymin=-1 ymax=10 P=(-6,9) Q=(0,7) R=(-3,4) K=(0,7) L=(6,5) M=(3,2) bangun=PQR,KLM
     Ubah angkanya → gambar ikut berubah. Menu "Lihat gambar soal" menampilkan semua gambar.
   - PAKET SETARA: salin baris, ganti huruf paket (mis. D), ubah angka di soal, gambar, opsi,
     dan kuncinya. Siswa mendapat paket yang belum pernah ia kerjakan untuk nomor itu.
   - Menu "Periksa bank soal" menunjukkan baris yang bermasalah.

   PENILAIAN (di server)
   - PG/ISIAN: benar = bobot. BS/JODOH: (tepat ÷ banyak pernyataan) × bobot.
   - PGK: ((benar dipilih ÷ banyak kunci) − (salah dipilih ÷ banyak bukan kunci)) × bobot, min 0.
   - Skor nomor = skor terbaik antara ASAS dan semua percobaan perbaikan.
   - Nilai perbaikan = 100 × Σ skor terbaik ÷ Σ bobot (dibatasi NILAI_MAKS bila diisi).
     Nilai akhir tidak pernah lebih rendah dari nilai awal.
   - Nomor yang belum mendapat skor penuh boleh diulang lagi (paket lain) sampai MAKS_PERCOBAAN.

   SEHARI-HARI
   - Pengaturan: STATUS, TOKEN, MENIT_PER_SOAL, DURASI_MIN, MAKS_PERCOBAAN, TAMPILKAN_NILAI,
     KKTP, NILAI_MAKS, ACAK_OPSI, KUNCI_OTOMATIS, WAJIB_LAYAR_PENUH, KODE_BUKA.
   - Membatalkan satu percobaan siswa: di sheet Sesi ubah statusnya menjadi  batal
     (lalu hapus baris yang sama di sheet Hasil bila sudah dinilai).
   - Hanya bila KODE ini diubah: Deploy → Kelola penerapan → pensil → Versi baru → Terapkan.

   SAFE EXAM BROWSER: jalur formulir (uji dengan ?kirim=form). Izinkan juga cdnjs.cloudflare.com/*.
   ========================================================================== */

/* ==========================  KONFIGURASI  ========================== */
var KONFIG={
  ID_SPREADSHEET:'',     /* kosongkan bila skrip dibuat dari dalam Google Sheet */
  TOLERANSI_MENIT:2,     /* kelonggaran pengiriman setelah waktu habis */
  MAKS_SALAH_PIN:5,
  KUNCI_MENIT:10,
  LAYANAN:'perbaikan-asas-ix'
};
var SH={atur:'Pengaturan',soal:'Soal',siswa:'Siswa',sesi:'Sesi',hasil:'Hasil',rekap:'Rekap'};
var HDR={
  'Pengaturan':['kunci','nilai','keterangan'],
  'Soal':['id','nomor','paket','tipe','bobot','materi','aktif','soal','gambar','pernyataan','opsi','kunci','pembahasan'],
  'Siswa':['nis','nama','kelas','pin','1','2','3','4','5','6','7','8','9','10','11','12','13','14','nilai_awal','nomor_ulang'],
  'Sesi':['nonce','nis','nama','kelas','percobaan','kombinasi','mulai_ms','batas_ms','status','susunan_json','simpanan_json','simpan_ms','poin','mulai','lanjut','pindah_tab','hasil_json','terkunci','jumlah_kunci','riwayat_kunci'],
  'Hasil':['waktu','nis','nama','kelas','percobaan','kombinasi','nomor_diulang','poin','maks','skor_json','jawaban_json','durasi_menit','pindah_tab','catatan','nonce']
};
var CS={nonce:0,nis:1,nama:2,kelas:3,ke:4,komb:5,mulai:6,batas:7,status:8,susunan:9,simpanan:10,simpanMs:11,poin:12,teks:13,lanjut:14,tab:15,hasil:16,kunci:17,jmlKunci:18,riwKunci:19};
var KH={waktu:0,nis:1,nama:2,kelas:3,ke:4,komb:5,nomor:6,poin:7,maks:8,skor:9,jawab:10,durasi:11,tab:12,catatan:13,nonce:14};
var KQ={id:0,nomor:1,paket:2,tipe:3,bobot:4,materi:5,aktif:6,soal:7,gambar:8,pernyataan:9,opsi:10,kunci:11,bahas:12};
var ATUR_AWAL=[
  ['JUDUL','Perbaikan ASAS Matematika Kelas IX','Judul yang tampil di halaman siswa'],
  ['STATUS','BUKA','BUKA = siswa boleh mulai · TUTUP = siswa tidak bisa mulai (yang sedang mengerjakan tetap bisa menyelesaikan)'],
  ['TOKEN','','Kode yang dibagikan guru saat perbaikan dimulai. Kosongkan bila tanpa token.'],
  ['MENIT_PER_SOAL','6','Waktu mengerjakan = banyak nomor yang diulang × menit ini'],
  ['DURASI_MIN','15','Waktu mengerjakan paling sedikit (menit)'],
  ['MAKS_PERCOBAAN','2','Berapa kali siswa boleh mengulang. Percobaan berikutnya hanya berisi nomor yang masih belum benar, dengan paket lain.'],
  ['TAMPILKAN_NILAI','YA','YA = setelah mengirim, siswa melihat nomor mana yang sudah benar dan nilai perbaikannya'],
  ['KKTP','75','Batas ketuntasan'],
  ['NILAI_MAKS','','Nilai perbaikan paling tinggi, mis. 75. Kosong = tidak dibatasi'],
  ['ACAK_SOAL','TIDAK','TIDAK = urutan nomor tetap · YA = urutan nomor diacak per siswa'],
  ['ACAK_OPSI','YA','YA = urutan pilihan PG, PG kompleks, dan jawaban menjodohkan diacak per siswa'],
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
function barisTeks(x){return String(x==null?'':x).split(/\r?\n/).map(function(s){return s.trim();}).filter(String);}
function angkaId(x){if(typeof x==='number')return x;var v=parseFloat(String(x==null?'':x).replace(',','.'));return isFinite(v)?v:NaN;}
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
function kodeAcak(n){var s='';for(var i=0;i<(n||6);i++)s+=Math.floor(Math.random()*10);return s;}
function ui(){try{return SpreadsheetApp.getUi();}catch(e){return null;}}
function lapor(pesan){var u=ui();if(u)u.alert(pesan);else Logger.log(pesan);}
var HURUF='ABCDEFGHIJ';

/* ==========================  PENGATURAN  ========================== */
function atur(){
  var m={};
  isi(SH.atur).forEach(function(r){var k=teks(r[0]).toUpperCase();if(k)m[k]=teks(r[1]);});
  function angka(k,def,min,max){var v=parseInt(m[k],10);if(!(v>=min))v=def;return Math.min(max,v);}
  function des(k){var v=parseFloat(String(m[k]||'').replace(',','.'));return v>=0?v:null;}
  return {
    judul:m.JUDUL||'Perbaikan ASAS Matematika',
    buka:(m.STATUS||'BUKA').toUpperCase()!=='TUTUP',
    token:(m.TOKEN||'').toUpperCase(),
    menitPerSoal:angka('MENIT_PER_SOAL',6,1,60),
    durasiMin:angka('DURASI_MIN',15,1,600),
    maksPercobaan:angka('MAKS_PERCOBAAN',2,1,20),
    tampilNilai:m.TAMPILKAN_NILAI==null?true:ya(m.TAMPILKAN_NILAI),
    kktp:des('KKTP')==null?75:des('KKTP'),
    nilaiMaks:des('NILAI_MAKS'),
    acakSoal:m.ACAK_SOAL==null?false:ya(m.ACAK_SOAL),
    acakOpsi:m.ACAK_OPSI==null?true:ya(m.ACAK_OPSI),
    kunciOtomatis:m.KUNCI_OTOMATIS==null?true:ya(m.KUNCI_OTOMATIS),
    kodeBuka:(m.KODE_BUKA||'').toUpperCase(),
    layarPenuh:m.WAJIB_LAYAR_PENUH==null?true:ya(m.WAJIB_LAYAR_PENUH)
  };
}

/* ==========================  BANK SOAL  ========================== */
/* ISIAN: "6√7", "1232", beberapa kunci dipisah | */
function normAkar(s){
  return String(s==null?'':s).toLowerCase().replace(/−/g,'-').replace(/akar|sqrt/g,'√').replace(/[\s()]/g,'').replace(/\./g,'').replace(/^1√/,'√');
}
/* angka gaya Indonesia: 1.232 = 1232 · 452,16 = 452.16 · satuan di belakang diabaikan */
function angkaJawab(s){
  var t=String(s==null?'':s).replace(/\s+/g,'').replace(/−/g,'-');
  var m=/^-?[\d.,]*\d/.exec(t);if(!m)return NaN;
  var x=m[0],sisa=t.slice(x.length);
  if(/^[\d.,]/.test(sisa))return NaN;
  if(sisa&&!/^[a-zA-Z²³^0-9\/]*$/.test(sisa.replace(/[³²]/g,'')))return NaN;
  if(x.indexOf(',')>=0){if(x.split(',').length>2)return NaN;x=x.replace(/\./g,'').replace(',','.');}
  else if(/^-?\d{1,3}(\.\d{3})+$/.test(x))x=x.replace(/\./g,'');
  else if(x.split('.').length>2)return NaN;
  var v=parseFloat(x);return isFinite(v)?v:NaN;
}
function urai(r,baris){
  var e=[];
  var bobotT=teks(r[KQ.bobot]);
  var b={baris:baris,id:teks(r[KQ.id]),paket:teks(r[KQ.paket]).toUpperCase(),nomor:parseInt(r[KQ.nomor],10),
    tipe:teks(r[KQ.tipe]).toUpperCase(),bobot:bobotT===''?1:angkaId(bobotT),materi:teks(r[KQ.materi])||'Umum',
    aktif:teks(r[KQ.aktif])===''||ya(r[KQ.aktif]),soal:String(r[KQ.soal]==null?'':r[KQ.soal]).replace(/\r/g,'').trim(),
    gambar:teks(r[KQ.gambar]),kiri:barisTeks(r[KQ.pernyataan]),opsi:barisTeks(r[KQ.opsi]),kunci:[],pembahasan:teks(r[KQ.bahas])};
  var kt=teks(r[KQ.kunci]).toUpperCase();
  if(/^PG\s*K/.test(b.tipe)||b.tipe==='PG_KOMPLEKS')b.tipe='PGK';
  if(b.tipe==='MENJODOHKAN')b.tipe='JODOH';
  if(b.tipe==='BENAR_SALAH'||b.tipe==='B/S')b.tipe='BS';
  if(!b.id)e.push('id kosong');
  if(!/^[A-Z]$/.test(b.paket))e.push('paket harus satu huruf, mis. A');
  if(!(b.nomor>=1))e.push('nomor harus angka ≥ 1');
  if(!b.soal)e.push('teks soal kosong');
  if(!(b.bobot>0))e.push('bobot harus angka > 0');
  if(b.opsi.length>HURUF.length)e.push('opsi paling banyak '+HURUF.length);
  if(b.gambar){try{gambarSVG(b.gambar);}catch(x){e.push('gambar: '+(x&&x.pesan?x.pesan:x));}}
  if(b.tipe==='PG'||b.tipe==='PGK'){
    if(b.opsi.length<2)e.push('minimal 2 opsi (satu per baris)');
    var k=kt.split(/[\s,;]+/).filter(String).map(function(x){return HURUF.indexOf(x);});
    if(!k.length||k.some(function(x){return x<0||x>=b.opsi.length;}))e.push('kunci harus huruf opsi yang ada');
    if(b.tipe==='PG'&&k.length!==1)e.push('kunci PG harus tepat satu huruf');
    b.kunci=k.filter(function(x,i){return k.indexOf(x)===i;}).sort();
    if(b.tipe==='PGK'&&b.kunci.length>=b.opsi.length)e.push('PGK perlu minimal satu opsi yang bukan kunci');
  }else if(b.tipe==='BS'){
    if(!b.kiri.length)e.push('isi kolom pernyataan (satu per baris)');
    b.kunci=kt.split(/[\s,;]+/).filter(String).map(function(x){return x==='BENAR'?'B':x==='SALAH'?'S':x;});
    if(b.kunci.length!==b.kiri.length||b.kunci.some(function(x){return x!=='B'&&x!=='S';}))e.push('kunci BS harus B atau S sebanyak pernyataan ('+b.kiri.length+')');
  }else if(b.tipe==='JODOH'){
    if(b.kiri.length<2)e.push('menjodohkan perlu minimal 2 pernyataan');
    if(b.opsi.length<b.kiri.length)e.push('pilihan jawaban harus minimal sebanyak pernyataan');
    var bag=kt.split(/[,;\n]+/).map(function(x){return x.trim();}).filter(String),kj=[];
    bag.forEach(function(x,i){
      var m=/^(\d+)\s*[-=:.)]?\s*([A-Z])$/.exec(x)||(/^([A-Z])$/.exec(x)?[x,String(i+1),x]:null);
      if(!m){e.push('kunci menjodohkan tidak terbaca: "'+x+'" (contoh: 1-B, 2-F)');return;}
      kj[parseInt(m[1],10)-1]=HURUF.indexOf(m[2]);
    });
    for(var j=0;j<b.kiri.length;j++)if(!(kj[j]>=0&&kj[j]<b.opsi.length))e.push('kunci pernyataan '+(j+1)+' kosong atau bukan huruf pilihan yang ada');
    kj=kj.slice(0,b.kiri.length);
    if(kj.some(function(x,i){return kj.indexOf(x)!==i;}))e.push('satu huruf hanya untuk satu pernyataan');
    b.kunci=kj;
  }else if(b.tipe==='ISIAN'){
    var mentah=teks(r[KQ.kunci]).split('|').map(function(x){return x.trim();}).filter(String);
    if(!mentah.length)e.push('kunci isian kosong');
    if(mentah.length&&mentah.every(function(x){return /^\d*√\d+$/.test(normAkar(x));})){b.format='akar';b.kunci=mentah.map(normAkar);}
    else{
      b.format='angka';b.kunci=mentah.map(angkaJawab);
      if(b.kunci.some(function(x){return !isFinite(x);}))e.push('kunci ISIAN harus angka (mis. 1232 atau 452,16) atau bentuk akar (mis. 6√2)');
    }
  }else e.push('tipe harus PG, PGK, BS, JODOH, atau ISIAN');
  b.galat=e;
  return b;
}
function bacaBank(){
  var semua=isi(SH.soal).map(function(r,i){return urai(r,i+2);}).filter(function(b){return b.id||b.soal;});
  var id={},peta={},no={};
  semua.forEach(function(b){
    if(id[b.id])b.galat.push('id ganda dengan baris '+id[b.id]);else id[b.id]=b.baris;
    peta[b.id]=b;
    if(!b.aktif||!(b.nomor>=1))return;
    var n=no[b.nomor]=no[b.nomor]||{};
    if(n[b.paket])b.galat.push('paket '+b.paket+' nomor '+b.nomor+' ganda');
    n[b.paket]=b;
  });
  var bobot={};
  Object.keys(no).forEach(function(n){var pk=Object.keys(no[n]).sort();bobot[n]=no[n][pk[0]].bobot;
    pk.forEach(function(p){if(no[n][p].bobot!==bobot[n])no[n][p].galat.push('bobot berbeda dengan paket '+pk[0]+' nomor '+n);});});
  return {semua:semua,aktif:semua.filter(function(b){return b.aktif;}),peta:peta,nomor:no,bobot:bobot};
}
function daftarNomor(bk){return Object.keys(bk.nomor).map(Number).sort(function(a,b){return a-b;});}
function totalBobot(bk){return daftarNomor(bk).reduce(function(s,n){return s+bk.bobot[n];},0);}

/* ==========================  GAMBAR OTOMATIS (SVG)  ========================== */
/* "tabungKerucut d=14 t=12 T=36" → {jenis:'tabungKerucut', p:{d:14,...}} */
function bacaSpek(s){
  var m=/^\s*([A-Za-z]+)/.exec(String(s||''));
  if(!m)throw gagal('gambar','jenis gambar tidak terbaca');
  var p={},re=/([A-Za-z]+)\s*=\s*(\([^)]*\)|[^\s]+)/g,x;
  while((x=re.exec(s.slice(m[0].length)))){
    var v=x[2];
    if(v.charAt(0)==='('){
      var q=v.slice(1,-1).split(/[,;]/).map(function(t){return angkaId(t.trim());});
      if(q.length!==2||!isFinite(q[0])||!isFinite(q[1]))throw gagal('gambar','titik '+x[1]+' harus berbentuk (x,y)');
      p[x[1]]=q;
    }else{var n=angkaId(v);p[x[1]]=isFinite(n)&&/^-?[\d.,]+$/.test(v)?n:v;}
  }
  return {jenis:m[1],p:p};
}
function escX(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function fId(n){return String(bulat(n,2)).replace('.',',');}
function bil(p,k,min,max){
  var v=p[k];if(typeof v!=='number'||!isFinite(v))throw gagal('gambar',k+'= harus angka');
  if(v<min||v>max)throw gagal('gambar',k+' harus antara '+min+' dan '+max);
  return v;
}
function titik(p,k){var v=p[k];if(!Array.isArray(v))throw gagal('gambar','titik '+k+'=(x,y) belum ada');return v;}
function svgBuka(w,h){return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" role="img" font-family="Arial, Helvetica, sans-serif" font-size="15" fill="none" stroke-linecap="round">';}
function tx(x,y,s,o){o=o||{};return '<text x="'+bulat(x,1)+'" y="'+bulat(y,1)+'" fill="'+(o.warna||'#1b2a41')+'" stroke="none"'+(o.anchor?' text-anchor="'+o.anchor+'"':'')+(o.tebal?' font-weight="700"':'')+(o.ukuran?' font-size="'+o.ukuran+'"':'')+'>'+escX(s)+'</text>';}
function gr(x1,y1,x2,y2,o){o=o||{};return '<line x1="'+bulat(x1,1)+'" y1="'+bulat(y1,1)+'" x2="'+bulat(x2,1)+'" y2="'+bulat(y2,1)+'" stroke="'+(o.warna||'#1b2a41')+'" stroke-width="'+(o.tebal||1.6)+'"'+(o.putus?' stroke-dasharray="5 4"':'')+'/>';}
function jalur(d,o){o=o||{};return '<path d="'+d+'" fill="'+(o.isi||'none')+'" stroke="'+(o.warna||'#1b2a41')+'" stroke-width="'+(o.tebal==null?1.6:o.tebal)+'"'+(o.putus?' stroke-dasharray="5 4"':'')+'/>';}
/* garis ukuran tegak dengan ujung siku */
function ukurTegak(x,y1,y2,label,kiri){
  return gr(x,y1,x,y2,{tebal:1.2})+gr(x-6,y1,x+6,y1,{tebal:1.2})+gr(x-6,y2,x+6,y2,{tebal:1.2})+tx(kiri?x-9:x+9,(y1+y2)/2+5,label,{anchor:kiri?'end':'start'});
}
function ukurDatar(x1,x2,y,label){
  return gr(x1,y,x2,y,{tebal:1.2})+gr(x1,y-6,x1,y+6,{tebal:1.2})+gr(x2,y-6,x2,y+6,{tebal:1.2})+tx((x1+x2)/2,y+20,label,{anchor:'middle'});
}
/* elips: depan (bawah) dan belakang (atas) */
function elipsDepan(cx,cy,rx,ry,o){return jalur('M'+(cx-rx)+','+cy+' A'+rx+','+ry+' 0 0 0 '+(cx+rx)+','+cy,o);}
function elipsBelakang(cx,cy,rx,ry,o){return jalur('M'+(cx-rx)+','+cy+' A'+rx+','+ry+' 0 0 1 '+(cx+rx)+','+cy,o);}
function batas(v,a,b){return Math.max(a,Math.min(b,v));}

var GAMBAR={
  /* tabung dengan kerucut di atasnya: d = diameter, t = tinggi tabung, T = tinggi seluruhnya */
  tabungKerucut:function(p){
    var d=bil(p,'d',1,1000),t=bil(p,'t',1,1000),T=bil(p,'T',1,2000);
    if(T<=t)throw gagal('gambar','T (tinggi seluruh) harus lebih dari t (tinggi tabung)');
    var H=230,s=H/T,rx=batas(d/2*s,45,105),tp=batas(t*s,45,H-55),ry=rx*0.27,cx=185,yb=270,yt=yb-tp,ya=yb-H;
    var o=svgBuka(390,330);
    o+=jalur('M'+(cx-rx)+','+yt+' L'+(cx-rx)+','+yb+' A'+rx+','+ry+' 0 0 0 '+(cx+rx)+','+yb+' L'+(cx+rx)+','+yt+' A'+rx+','+ry+' 0 0 0 '+(cx-rx)+','+yt+' Z',{isi:'#e6f0fb',tebal:0});
    o+=jalur('M'+(cx-rx)+','+yt+' L'+cx+','+ya+' L'+(cx+rx)+','+yt+' A'+rx+','+ry+' 0 0 1 '+(cx-rx)+','+yt+' Z',{isi:'#fdeed9',tebal:0});
    o+=elipsBelakang(cx,yb,rx,ry,{putus:true,tebal:1.2})+elipsDepan(cx,yb,rx,ry);
    o+=gr(cx-rx,yt,cx-rx,yb)+gr(cx+rx,yt,cx+rx,yb);
    o+=elipsBelakang(cx,yt,rx,ry,{putus:true,tebal:1.2})+elipsDepan(cx,yt,rx,ry);
    o+=gr(cx-rx,yt,cx,ya)+gr(cx,ya,cx+rx,yt);
    o+=ukurTegak(cx+rx+40,ya,yb,fId(T)+' cm',false);
    o+=ukurTegak(cx-rx-22,yt,yb,fId(t)+' cm',true);
    o+=ukurDatar(cx-rx,cx+rx,yb+ry+16,fId(d)+' cm');
    return o+'</svg>';
  },
  /* persegi panjang ABCD pada bidang koordinat dengan pusat dilatasi P */
  dilatasi:function(p){
    var A=titik(p,'A'),B=titik(p,'B'),C=titik(p,'C'),D=titik(p,'D'),P=titik(p,'P');
    var xm=bil(p.xmax==null?{xmax:7}:p,'xmax',2,14),ym=bil(p.ymax==null?{ymax:5}:p,'ymax',2,12),u=38,x0=46,y0=24+ym*u+12,W=x0+xm*u+44,Hh=y0+36;
    function X(v){return x0+v*u;}function Y(v){return y0-v*u;}
    var o=svgBuka(W,Hh);
    for(var i=0;i<=xm;i++)o+=gr(X(i),Y(0),X(i),Y(ym),{warna:'#d5deee',tebal:1});
    for(var j=0;j<=ym;j++)o+=gr(X(0),Y(j),X(xm),Y(j),{warna:'#d5deee',tebal:1});
    o+=gr(X(0),Y(0),X(xm)+22,Y(0),{tebal:1.4})+gr(X(0),Y(0),X(0),Y(ym)-20,{tebal:1.4});
    o+=jalur('M'+(X(xm)+22)+','+Y(0)+' l-8,-4 l0,8 Z',{isi:'#1b2a41',tebal:0})+jalur('M'+X(0)+','+(Y(ym)-20)+' l-4,8 l8,0 Z',{isi:'#1b2a41',tebal:0});
    o+=tx(X(xm)+26,Y(0)+5,'x')+tx(X(0)-4,Y(ym)-24,'y',{anchor:'end'})+tx(X(0)-8,Y(0)+18,'O',{anchor:'end'});
    for(var a=1;a<=xm;a++)o+=tx(X(a),Y(0)+19,String(a),{anchor:'middle',ukuran:13});
    for(var b=1;b<=ym;b++)o+=tx(X(0)-8,Y(b)+5,String(b),{anchor:'end',ukuran:13});
    var pts=[A,B,C,D],gx=(A[0]+B[0]+C[0]+D[0])/4,gy=(A[1]+B[1]+C[1]+D[1])/4;
    o+=jalur('M'+pts.map(function(q){return X(q[0])+','+Y(q[1]);}).join(' L')+' Z',{isi:'#fde3c0',warna:'#c2410c',tebal:2.2});
    ['A','B','C','D'].forEach(function(n,k){var q=pts[k],dx=q[0]<gx?-12:12,dy=q[1]<gy?18:-8;o+=tx(X(q[0])+dx,Y(q[1])+dy,n,{anchor:'middle',warna:'#b91c1c',tebal:true});});
    o+='<circle cx="'+X(P[0])+'" cy="'+Y(P[1])+'" r="4" fill="#1b2a41"/>'+tx(X(P[0])+6,Y(P[1])-8,'P('+fId(P[0])+', '+fId(P[1])+')',{tebal:true,ukuran:14});
    return o+'</svg>';
  },
  /* gelas ukur berjari-jari r berisi air setinggi "air", n bola berjari-jari R */
  gelasBola:function(p){
    var r=bil(p,'r',0.5,100),air=bil(p,'air',0.5,500),n=Math.round(bil(p,'n',1,12)),R=bil(p,'R',0.1,100);
    var cx=140,rx=56,ry=14,yb=232,yt=50,yw=yb-104,o=svgBuka(510,300);
    o+='<defs><radialGradient id="gbBola" cx="35%" cy="35%" r="70%"><stop offset="0" stop-color="#e5e7eb"/><stop offset="1" stop-color="#6b7280"/></radialGradient></defs>';
    o+=jalur('M'+(cx-rx)+','+yw+' L'+(cx-rx)+','+yb+' A'+rx+','+ry+' 0 0 0 '+(cx+rx)+','+yb+' L'+(cx+rx)+','+yw+' A'+rx+','+ry+' 0 0 0 '+(cx-rx)+','+yw+' Z',{isi:'#a7d3f2',tebal:0});
    o+=elipsBelakang(cx,yw,rx,ry,{warna:'#2563eb',tebal:1.4})+elipsDepan(cx,yw,rx,ry,{warna:'#2563eb',tebal:1.4});
    o+=gr(cx-rx,yt,cx-rx,yb,{tebal:2})+gr(cx+rx,yt,cx+rx,yb,{tebal:2})+elipsDepan(cx,yb,rx,ry,{tebal:2})+jalur('M'+(cx-rx)+','+yt+' A'+rx+','+ry+' 0 1 0 '+(cx+rx)+','+yt+' A'+rx+','+ry+' 0 1 0 '+(cx-rx)+','+yt,{tebal:2});
    for(var g=yb-16;g>yt+10;g-=16)o+=gr(cx-rx,g,cx-rx+10,g,{tebal:1,warna:'#475569'});
    o+=gr(cx,yt,cx+rx,yt,{warna:'#dc2626',tebal:1.8})+'<circle cx="'+cx+'" cy="'+yt+'" r="2.5" fill="#dc2626"/>'+tx(cx+rx/2,yt-20,'r = '+fId(r)+' cm',{anchor:'middle',warna:'#dc2626',tebal:true,ukuran:14});
    o+=ukurTegak(cx-rx-16,yw,yb,fId(air)+' cm',true);
    var br=18,perBaris=Math.min(n,5),x1=250,y1=96;
    o+=tx(x1,y1-38,n+' bola besi, r = '+fId(R)+' cm',{tebal:true,ukuran:14});
    for(var k=0;k<n;k++){
      var bx=x1+br+(k%perBaris)*(2*br+8),by=y1+Math.floor(k/perBaris)*(2*br+10);
      o+='<circle cx="'+bx+'" cy="'+by+'" r="'+br+'" fill="url(#gbBola)" stroke="#374151" stroke-width="1.4"/>'+jalur('M'+(bx-br)+','+by+' A'+br+','+(br*0.3)+' 0 0 0 '+(bx+br)+','+by,{warna:'#374151',tebal:1});
      if(k===n-1)o+=gr(bx,by,bx+br,by,{warna:'#dc2626',tebal:1.8});
    }
    return o+'</svg>';
  },
  /* tabung yang berisi bola tepat menyinggung alas, tutup, dan selimut */
  tabungBola:function(p){
    var r=bil(p,'r',0.1,1000),cx=170,rx=100,ry=24,yb=262,yt=yb-2*rx,cy=(yb+yt)/2,o=svgBuka(340,300);
    o+='<defs><radialGradient id="gbKaca" cx="38%" cy="35%" r="70%"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#cfe6f7"/><stop offset="1" stop-color="#7fb2d9"/></radialGradient></defs>';
    o+=jalur('M'+(cx-rx)+','+yt+' L'+(cx-rx)+','+yb+' A'+rx+','+ry+' 0 0 0 '+(cx+rx)+','+yb+' L'+(cx+rx)+','+yt+' A'+rx+','+ry+' 0 0 0 '+(cx-rx)+','+yt+' Z',{isi:'#e9c98b',tebal:0});
    o+='<circle cx="'+cx+'" cy="'+cy+'" r="'+rx+'" fill="url(#gbKaca)" stroke="#2b6cb0" stroke-width="2"/>';
    o+=gr(cx-rx,yt,cx-rx,yb,{warna:'#1e40af',tebal:2.2})+gr(cx+rx,yt,cx+rx,yb,{warna:'#1e40af',tebal:2.2});
    o+=elipsDepan(cx,yb,rx,ry,{warna:'#1e40af',tebal:2.2})+elipsBelakang(cx,yb,rx,ry,{warna:'#1e40af',tebal:1.2,putus:true});
    o+=jalur('M'+(cx-rx)+','+yt+' A'+rx+','+ry+' 0 1 0 '+(cx+rx)+','+yt+' A'+rx+','+ry+' 0 1 0 '+(cx-rx)+','+yt,{warna:'#1e40af',tebal:2.2});
    o+='<circle cx="'+cx+'" cy="'+cy+'" r="3.5" fill="#1b2a41"/>'+gr(cx,cy,cx+rx,cy,{putus:true,tebal:1.6});
    o+=tx(cx+rx/2,cy-10,'r = '+fId(r)+' cm',{anchor:'middle',tebal:true});
    return o+'</svg>';
  },
  /* tabung biasa: r = jari-jari, t = tinggi */
  tabung:function(p){
    var r=bil(p,'r',0.1,10000),t=bil(p,'t',0.1,10000),rx=95,ry=24,cx=150,H=batas(t/r*rx,70,210),yb=56+H+ry,yt=yb-H,o=svgBuka(330,yb+ry+18);
    o+=jalur('M'+(cx-rx)+','+yt+' L'+(cx-rx)+','+yb+' A'+rx+','+ry+' 0 0 0 '+(cx+rx)+','+yb+' L'+(cx+rx)+','+yt+' A'+rx+','+ry+' 0 0 0 '+(cx-rx)+','+yt+' Z',{isi:'#dbeafe',tebal:0});
    o+='<ellipse cx="'+cx+'" cy="'+yt+'" rx="'+rx+'" ry="'+ry+'" fill="#eff6ff" stroke="#1b2a41" stroke-width="1.6"/>';
    o+=gr(cx-rx,yt,cx-rx,yb)+gr(cx+rx,yt,cx+rx,yb)+elipsDepan(cx,yb,rx,ry)+elipsBelakang(cx,yb,rx,ry,{putus:true,tebal:1.2});
    o+='<circle cx="'+cx+'" cy="'+yt+'" r="3" fill="#1b2a41"/>'+gr(cx,yt,cx+rx,yt,{warna:'#dc2626',tebal:1.8})+tx(cx+rx/2,yt-ry-8,'r = '+fId(r)+' cm',{anchor:'middle',warna:'#dc2626',tebal:true});
    o+=ukurTegak(cx+rx+18,yt,yb,fId(t)+' cm',false);
    return o+'</svg>';
  },
  /* bidang koordinat dengan titik dan bangun: bangun=PQR,KLM */
  kartesius:function(p){
    var x1=bil(p,'xmin',-20,0),x2=bil(p,'xmax',1,20),y1=bil(p,'ymin',-20,0),y2=bil(p,'ymax',1,20),u=Math.min(30,Math.floor(440/(x2-x1))),pad=30;
    function X(v){return pad+(v-x1)*u;}function Y(v){return pad+(y2-v)*u;}
    var W=2*pad+(x2-x1)*u,H=2*pad+(y2-y1)*u,o=svgBuka(W,H);
    for(var i=x1;i<=x2;i++)o+=gr(X(i),Y(y1),X(i),Y(y2),{warna:'#e2e8f0',tebal:1});
    for(var j=y1;j<=y2;j++)o+=gr(X(x1),Y(j),X(x2),Y(j),{warna:'#e2e8f0',tebal:1});
    o+=gr(X(x1),Y(0),X(x2),Y(0),{tebal:1.3})+gr(X(0),Y(y1),X(0),Y(y2),{tebal:1.3});
    for(var a=x1;a<=x2;a++)if(a)o+=tx(X(a),Y(0)+15,String(a).replace('-','−'),{anchor:'middle',ukuran:11});
    for(var b=y1;b<=y2;b++)if(b)o+=tx(X(0)-5,Y(b)+4,String(b).replace('-','−'),{anchor:'end',ukuran:11});
    o+=tx(X(x2)-4,Y(0)-6,'x',{anchor:'end'})+tx(X(0)+6,Y(y2)+12,'y');
    String(p.bangun||'').split(',').filter(String).forEach(function(nama){
      var q=nama.split('').map(function(c){return titik(p,c);});
      o+=jalur('M'+q.map(function(v){return X(v[0])+','+Y(v[1]);}).join(' L')+' Z',{isi:'rgba(234,150,90,.28)',warna:'#c2410c',tebal:1.8});
    });
    var label={};
    Object.keys(p).forEach(function(k){if(/^[A-Z]$/.test(k)&&Array.isArray(p[k])){var kk=p[k][0]+','+p[k][1];(label[kk]=label[kk]||[]).push(k);}});
    Object.keys(label).forEach(function(kk){
      var v=kk.split(',').map(Number);
      o+='<circle cx="'+X(v[0])+'" cy="'+Y(v[1])+'" r="3.5" fill="#1d4ed8"/>'+tx(X(v[0])+6,Y(v[1])-7,label[kk].join(' = '),{tebal:true,ukuran:13,warna:'#1d4ed8'});
    });
    return o+'</svg>';
  }
};
function gambarSVG(spek){
  var s=bacaSpek(spek),f=GAMBAR[s.jenis];
  if(!f)throw gagal('gambar','jenis "'+s.jenis+'" tidak dikenal (pilih: '+Object.keys(GAMBAR).join(', ')+')');
  return f(s.p);
}

/* ==========================  SISWA & RIWAYAT  ========================== */
function angkaNis(x){return String(x==null?'':x).replace(/\D/g,'');}
function bacaSiswa(){
  var sh=lembar(SH.siswa);if(sh.getLastRow()<2)return [];
  var h=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(x){return teks(x).toLowerCase();});
  var iNis=h.indexOf('nis'),iNama=h.indexOf('nama'),iKelas=h.indexOf('kelas'),iPin=h.indexOf('pin'),iAwal=h.indexOf('nilai_awal'),iUlang=h.indexOf('nomor_ulang'),kolNo={};
  h.forEach(function(x,i){if(/^\d+$/.test(x))kolNo[parseInt(x,10)]=i;});
  return sh.getRange(2,1,sh.getLastRow()-1,h.length).getValues().map(function(r,i){
    var skor={};Object.keys(kolNo).forEach(function(n){var v=r[kolNo[n]];skor[n]=v===''||v==null?null:angkaId(v);});
    var ulang=iUlang<0?[]:String(r[iUlang]||'').split(/[^\d]+/).filter(String).map(Number);
    return {baris:i+2,nis:teks(r[iNis]),nama:teks(r[iNama]),kelas:teks(r[iKelas]),pin:teks(r[iPin]),skor:skor,nilaiAwal:iAwal<0?'':r[iAwal],ulang:ulang};
  }).filter(function(s){return s.nis||s.nama;});
}
/* kode pilihan dropdown: tidak memuat NIS, hanya bisa dibuat server */
function kodeSiswa(s){return tanda('siswa:'+angkaNis(s.nis)).slice(0,16);}
function cariKode(daftar,kode){
  kode=String(kode||'');if(!/^[A-Za-z0-9_-]{16}$/.test(kode))return null;
  for(var i=0;i<daftar.length;i++)if(daftar[i].nis&&sama(kodeSiswa(daftar[i]),kode))return daftar[i];
  return null;
}
function cariSiswa(daftar,masukan){
  var d=angkaNis(masukan);if(d.length<3)return null;
  var cocok=daftar.filter(function(s){return angkaNis(s.nis)===d;});
  if(!cocok.length)cocok=daftar.filter(function(s){var seg=String(s.nis).split(/[^\d]+/);return seg.length>2&&seg[1]===d;});
  return cocok.length===1?cocok[0]:null;
}
/* skor terbaik per nomor dari sheet Hasil: {nis: {nomor: poin}} dan banyak percobaan */
function bacaRiwayat(){
  var out={};
  isi(SH.hasil).forEach(function(r){
    var k=angkaNis(r[KH.nis]),j={};try{j=JSON.parse(r[KH.skor]||'{}');}catch(x){}
    var o=out[k]=out[k]||{terbaik:{},jumlah:0};o.jumlah++;
    Object.keys(j).forEach(function(n){var v=Number(j[n]);if(!(o.terbaik[n]>=v))o.terbaik[n]=v;});
  });
  return out;
}
function skorAwalLengkap(s,bk){
  var o={};daftarNomor(bk).forEach(function(n){var v=s.skor[n];o[n]=v==null||!isFinite(v)?0:v;});return o;
}
/* nomor yang masih harus diulang */
function nomorPerlu(s,bk,riw){
  var awal=skorAwalLengkap(s,bk),terbaik=(riw&&riw.terbaik)||{},semua=daftarNomor(bk);
  var dasar=s.ulang.length?s.ulang.filter(function(n){return bk.nomor[n];}):semua.filter(function(n){return awal[n]<bk.bobot[n]-1e-9;});
  return dasar.filter(function(n){return !(terbaik[n]>=bk.bobot[n]-1e-9);});
}
function ringkasNilai(s,bk,riw,a){
  var awal=skorAwalLengkap(s,bk),terbaik=(riw&&riw.terbaik)||{},tot=totalBobot(bk),sa=0,sb=0,per={};
  daftarNomor(bk).forEach(function(n){var b=Math.max(awal[n],Number(terbaik[n])||0);b=Math.min(b,bk.bobot[n]);per[n]=b;sa+=awal[n];sb+=b;});
  var nAwal=s.nilaiAwal!==''&&isFinite(angkaId(s.nilaiAwal))?angkaId(s.nilaiAwal):bulat(100*sa/tot,2);
  var nBaru=bulat(100*sb/tot,2),akhir=a.nilaiMaks!=null?Math.min(nBaru,Math.max(a.nilaiMaks,nAwal)):nBaru;
  return {per:per,nilaiAwal:nAwal,nilaiPerbaikan:nBaru,nilaiAkhir:bulat(Math.max(nAwal,akhir),2)};
}

/* ==========================  MENU GURU  ========================== */
function onOpen(){
  var u=ui();if(!u)return;
  u.createMenu('Perbaikan ASAS')
    .addItem('Perbarui rekap','perbaruiRekap')
    .addItem('Periksa bank soal','periksaBank')
    .addItem('Lihat gambar soal','lihatGambar')
    .addSeparator()
    .addItem('Buat PIN untuk siswa yang belum punya','buatPin')
    .addItem('Buat token baru','tokenBaru')
    .addItem('Buat kode pembuka baru','kodeBukaBaru')
    .addSeparator()
    .addItem('Aktifkan pembaruan otomatis (tiap 5 menit)','aktifkanOtomatis')
    .addItem('Matikan pembaruan otomatis','matikanOtomatis')
    .addSeparator()
    .addItem('Siapkan / lengkapi sheet','siapkan')
    .addToUi();
}
function onEdit(e){
  try{if(e&&e.range&&e.range.getSheet().getName()===SH.siswa)PropertiesService.getScriptProperties().setProperty('REKAP_KOTOR','1');}catch(x){}
}

/* Jalankan SEKALI dari editor (aman dijalankan ulang; tidak menimpa data). */
function siapkan(diam){
  var book=ss();
  Object.keys(HDR).concat([SH.rekap]).forEach(function(nama){
    var sh=book.getSheetByName(nama)||book.insertSheet(nama),h=HDR[nama];
    if(h&&sh.getLastRow()===0){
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
  at.setColumnWidth(1,190);at.setColumnWidth(2,240);at.setColumnWidth(3,560);
  var so=book.getSheetByName(SH.soal);
  so.getRange(1,8,so.getMaxRows(),6).setWrap(true).setVerticalAlignment('top');
  var sw=book.getSheetByName(SH.siswa);sw.getRange('A:A').setNumberFormat('@');sw.getRange('D:D').setNumberFormat('@');
  book.getSheetByName(SH.sesi).getRange('J:K').setNumberFormat('@');
  book.getSheetByName(SH.sesi).getRange('Q:Q').setNumberFormat('@');
  book.getSheetByName(SH.hasil).getRange('J:K').setNumberFormat('@');
  rahasia();
  var cek=periksaBank(true),pin=buatPin(true);
  if(diam!==true)lapor('Siap.\n\n'+cek+(pin?'\n\n'+pin:'')+'\n\nToken dan kode pembuka ada di sheet Pengaturan. Langkah berikutnya: Deploy sebagai Aplikasi web (lihat petunjuk di bagian atas kode).');
  return cek;
}
function periksaBank(diam){
  var bk=bacaBank(),out=[];
  bk.semua.forEach(function(b){if(b.galat.length)out.push('Baris '+b.baris+' ('+(b.id||'tanpa id')+'): '+b.galat.join('; '));});
  var no=daftarNomor(bk);
  var ring=no.length?(no.length+' nomor · total bobot '+bulat(totalBobot(bk),2)+'\n'+no.map(function(n){return n+'('+Object.keys(bk.nomor[n]).sort().join('')+')';}).join(' ')):'Belum ada soal aktif.';
  var pesan=out.length?('Ada '+out.length+' soal bermasalah (nomor itu tidak bisa dikerjakan sebelum diperbaiki):\n'+out.join('\n')+'\n\n'+ring):('Bank soal baik.\n'+ring);
  if(diam===true)return pesan;
  lapor(pesan);
}
function lihatGambar(){
  var bk=bacaBank(),h='<div style="font:14px Arial,sans-serif">';
  bk.semua.filter(function(b){return b.gambar;}).forEach(function(b){
    h+='<h3 style="margin:18px 0 6px">Nomor '+b.nomor+' paket '+escX(b.paket)+' <small style="color:#64748b">('+escX(b.id)+')</small></h3><code style="color:#64748b">'+escX(b.gambar)+'</code><div style="margin-top:6px">';
    try{h+=gambarSVG(b.gambar);}catch(x){h+='<b style="color:#b91c1c">'+escX(x&&x.pesan?x.pesan:x)+'</b>';}
    h+='</div>';
  });
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(h+'</div>').setWidth(720).setHeight(620),'Gambar soal');
}
function buatPin(diam){
  var sh=lembar(SH.siswa);if(sh.getLastRow()<2)return '';
  var h=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(function(x){return teks(x).toLowerCase();}),iPin=h.indexOf('pin'),iNis=h.indexOf('nis');
  if(iPin<0)return '';
  var r=sh.getRange(2,1,sh.getLastRow()-1,h.length).getValues(),n=0;
  var pins=r.map(function(x){if(teks(x[iPin])||!teks(x[iNis]))return [teks(x[iPin])];n++;return [kodeAcak(4)];});
  if(n){sh.getRange(2,iPin+1,pins.length,1).setNumberFormat('@').setValues(pins);}
  var p=n?n+' PIN baru dibuat di sheet Siswa.':'Semua siswa sudah punya PIN.';
  if(diam!==true)lapor(p);
  return n?p:'';
}
function gantiAtur(kunci,nilai,ket){
  var at=lembar(SH.atur),v=at.getLastRow()<2?[]:at.getRange(2,1,at.getLastRow()-1,1).getValues();
  for(var i=0;i<v.length;i++)if(teks(v[i][0]).toUpperCase()===kunci){at.getRange(i+2,2).setValue(nilai);return;}
  at.appendRow([kunci,nilai,ket]);
}
function kodeBukaBaru(){var t=kodeAcak();gantiAtur('KODE_BUKA',t,'Kode pembuka layar terkunci');lapor('Kode pembuka baru: '+t+'\nKode lama tidak berlaku lagi.');}
function tokenBaru(){var t=tokenAcak();gantiAtur('TOKEN',t,'Kode yang dibagikan guru');lapor('Token baru: '+t+'\nSiswa yang sedang mengerjakan tidak terpengaruh.');}
function aktifkanOtomatis(){
  matikanOtomatis(true);
  ScriptApp.newTrigger('pemicuRekap').timeBased().everyMinutes(5).create();
  lapor('Pembaruan otomatis aktif: Rekap diperbarui setiap 5 menit bila ada hasil baru, dan sesi yang waktunya habis dinilai otomatis.');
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
    if(raw.length>200000)throw gagal('besar','Data terlalu besar.');
    var req;
    try{req=JSON.parse(raw);}catch(x){throw gagal('format','Permintaan tidak valid.');}
    if(!req||typeof req!=='object')throw gagal('format','Permintaan tidak valid.');
    var f={info:aksiInfo,daftar:aksiDaftar,mulai:aksiMulai,lanjut:aksiLanjut,simpan:aksiSimpan,kirim:aksiKirim,kunci:aksiKunci,buka:aksiBuka}[req.action];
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

/* daftar nama untuk dropdown (diambil dari sheet Siswa saat halaman dibuka; bila TOKEN diisi, token wajib benar) */
function aksiDaftar(req){
  var a=atur(),token=teks(req.token).toUpperCase(),cache=CacheService.getScriptCache(),k='daftar:salah';
  if(a.token){
    if(Number(cache.get(k)||0)>=30)throw gagal('kunci','Terlalu banyak token salah. Tunggu beberapa menit.');
    if(!sama(token,a.token)){cache.put(k,String(Number(cache.get(k)||0)+1),KONFIG.KUNCI_MENIT*60);throw gagal('token','Token salah. Periksa token dari gurumu.');}
  }
  var d=bacaSiswa().filter(function(s){return s.nis&&s.nama;}).map(function(s){return {kode:kodeSiswa(s),nama:s.nama,kelas:s.kelas};});
  d.sort(function(x,y){return x.kelas<y.kelas?-1:x.kelas>y.kelas?1:x.nama.toLowerCase()<y.nama.toLowerCase()?-1:1;});
  return {ok:true,siswa:d};
}
function aksiInfo(){
  var a=atur(),bk=bacaBank(),tp={};
  bk.aktif.forEach(function(b){tp[b.tipe]=1;});
  return {ok:true,judul:a.judul,buka:a.buka,menitPerSoal:a.menitPerSoal,durasiMin:a.durasiMin,tipe:Object.keys(tp),perluToken:!!a.token,
    maksPercobaan:a.maksPercobaan,layarPenuh:a.layarPenuh};
}

function bukaSesi(tokenSesi){
  var bagian=String(tokenSesi||'').split('.');
  if(bagian.length!==2||!sama(bagian[1],tanda(bagian[0])))throw gagal('sesi','Sesi tidak valid. Masuk ulang dengan NIS dan PIN-mu.');
  var sh=lembar(SH.sesi),n=sh.getLastRow()-1;
  if(n<1)throw gagal('sesi','Sesi tidak ditemukan. Masuk ulang.');
  var kol=sh.getRange(2,1,n,1).getValues();
  for(var i=0;i<n;i++)if(String(kol[i][0])===bagian[0]){
    return {sh:sh,baris:i+2,row:sh.getRange(i+2,1,1,HDR.Sesi.length).getValues()[0]};
  }
  throw gagal('sesi','Sesi tidak ditemukan (mungkin dihapus guru). Masuk ulang.');
}
function sisaDetik(row){return Math.max(0,Math.floor((Number(row[CS.batas])-agora())/1000));}
/* bentuk soal yang dikirim ke peramban: TANPA kunci dan pembahasan */
function soalKlien(susunan,peta){
  return susunan.map(function(s,i){
    var b=peta[s.id];
    if(!b)throw gagal('setelan','Soal '+s.id+' tidak ditemukan lagi di bank soal. Hubungi gurumu.');
    var q={no:i+1,asal:b.nomor,tipe:b.tipe,soal:b.soal,bobot:b.bobot,opsi:[]};
    if(b.gambar){try{q.gambar=gambarSVG(b.gambar);}catch(x){q.gambar='';}}
    if(b.tipe==='PG'||b.tipe==='PGK')q.opsi=s.p.map(function(k){return b.opsi[k];});
    else if(b.tipe==='BS')q.opsi=b.kiri.slice();
    else if(b.tipe==='JODOH'){q.kiri=b.kiri.slice();q.opsi=s.p.map(function(k){return b.opsi[k];});}
    else if(b.tipe==='ISIAN')q.format=b.format;
    return q;
  });
}
function paketSesi(row,lanjut){
  var bk=bacaBank(),a=atur(),sus=JSON.parse(row[CS.susunan]||'[]'),simp=null;
  try{simp=row[CS.simpanan]?JSON.parse(row[CS.simpanan]):null;}catch(x){simp=null;}
  return {ok:true,sesi:row[CS.nonce]+'.'+tanda(String(row[CS.nonce])),nama:String(row[CS.nama]),kelas:String(row[CS.kelas]),nis:String(row[CS.nis]),percobaan:Number(row[CS.ke]),
    maksPercobaan:a.maksPercobaan,sisaDetik:sisaDetik(row),durasi:Math.round((Number(row[CS.batas])-Number(row[CS.mulai]))/60000),
    soal:soalKlien(sus,bk.peta),simpanan:simp,pindahTab:Number(row[CS.tab]||0),lanjut:!!lanjut,
    kunciOtomatis:a.kunciOtomatis,layarPenuh:a.layarPenuh,kalkulator:false,terkunci:Number(row[CS.kunci]||0)===1};
}

/* Paket per nomor: belum pernah dikerjakan siswa ini; di antaranya, yang paling jarang dipakai. */
function pilihPaket(bk,nomor,data,nis){
  var pakai={},milik={};
  data.forEach(function(row){
    if(String(row[CS.status])==='batal')return;
    var mine=angkaNis(row[CS.nis])===nis;
    String(row[CS.komb]||'').split(' ').forEach(function(t){var m=/^(\d+)([A-Z])$/.exec(t);if(!m)return;pakai[t]=(pakai[t]||0)+1;if(mine)milik[t]=1;});
  });
  return nomor.map(function(n){
    var pk=Object.keys(bk.nomor[n]).filter(function(p){return !bk.nomor[n][p].galat.length;});
    if(!pk.length)throw gagal('setelan','Soal nomor '+n+' belum siap. Hubungi gurumu.');
    var baru=pk.filter(function(p){return !milik[n+p];});if(baru.length)pk=baru;
    var min=Math.min.apply(null,pk.map(function(p){return pakai[n+p]||0;}));
    pk=pk.filter(function(p){return (pakai[n+p]||0)===min;});
    return n+pk[Math.floor(Math.random()*pk.length)];
  }).join(' ');
}

function aksiMulai(req){
  var a=atur();
  var pin=teks(req.pin),token=teks(req.token).toUpperCase(),daftarS=bacaSiswa();
  var s=req.kode?cariKode(daftarS,req.kode):cariSiswa(daftarS,req.nis);
  if(!s)throw gagal('data','Pilih namamu dari daftar.');
  var nisIn=angkaNis(s.nis);
  if(a.layarPenuh&&req.layarPenuh!==true)throw gagal('layar','Buka halaman dalam layar penuh dulu, lalu tekan Mulai lagi. Bila tombol tidak berhasil, muat ulang halaman terbaru.');
  var cache=CacheService.getScriptCache(),kunci='gagal:'+nisIn;
  if(Number(cache.get(kunci)||0)>=KONFIG.MAKS_SALAH_PIN)throw gagal('kunci','Terlalu banyak percobaan salah. Tunggu '+KONFIG.KUNCI_MENIT+' menit atau minta bantuan gurumu.');
  function salah(kode,pesan){cache.put(kunci,String(Number(cache.get(kunci)||0)+1),KONFIG.KUNCI_MENIT*60);throw gagal(kode,pesan);}
  if(a.token&&!sama(token,a.token))salah('token','Token salah. Periksa token dari gurumu.');
  if(!s.pin||!sama(s.pin,pin))salah('masuk','PIN tidak cocok dengan nama yang dipilih. Minta PIN kepada gurumu.');
  cache.remove(kunci);
  var nis=angkaNis(s.nis);

  var lock=LockService.getScriptLock();lock.waitLock(25000);
  try{
    var sh=lembar(SH.sesi),data=sh.getLastRow()<2?[]:sh.getRange(2,1,sh.getLastRow()-1,HDR.Sesi.length).getValues(),now=agora(),pakai=0,terbuka=-1,habis=false;
    for(var r=0;r<data.length;r++){
      var row=data[r];
      if(angkaNis(row[CS.nis])!==nis||String(row[CS.status])==='batal')continue;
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
    if(habis){lock.releaseLock();lock=null;nilaiSesiHabis();return aksiMulai(req);}
    if(!a.buka)throw gagal('tutup','Perbaikan sedang ditutup oleh guru.');
    var bk=bacaBank(),riw=bacaRiwayat()[nis],perlu=nomorPerlu(s,bk,riw);
    if(!perlu.length)throw gagal('tuntas',pakai?'Semua nomor yang perlu diperbaiki sudah kamu jawab dengan benar. Tidak ada lagi yang perlu diulang.':'Kamu tidak memiliki nomor yang perlu diperbaiki.');
    if(pakai>=a.maksPercobaan)throw gagal('sudah','Kesempatan perbaikanmu sudah habis ('+a.maksPercobaan+' kali). Hubungi gurumu bila perlu.');
    var komb=pilihPaket(bk,perlu,data,nis);
    var pilih=komb.split(' ').map(function(t){var m=/^(\d+)([A-Z])$/.exec(t);return bk.nomor[m[1]][m[2]];});
    if(a.acakSoal)acak(pilih);
    var susunan=pilih.map(function(b){
      var n=(b.tipe==='JODOH'||b.tipe==='PG'||b.tipe==='PGK')?b.opsi.length:0,p=rentang(n);
      if(a.acakOpsi)acak(p);
      return {id:b.id,p:p};
    });
    var menit=Math.max(a.durasiMin,a.menitPerSoal*susunan.length);
    var nonce=Utilities.getUuid();
    var baru=[nonce,s.nis,s.nama,s.kelas,pakai+1,komb,now,now+menit*60000,'mulai',JSON.stringify(susunan),'','','',tanggal(now),0,0,'',0,0,''];
    sh.appendRow(baru);
    PropertiesService.getScriptProperties().setProperty('SESI_TERBUKA','1');
    return paketSesi(baru,false);
  }finally{if(lock)lock.releaseLock();}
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
  if(b.format==='akar'){
    var y=/^(\d*)√(\d+)$/.exec(normAkar(jawab));if(!y)return 0;
    for(var i=0;i<b.kunci.length;i++){
      var x=/^(\d*)√(\d+)$/.exec(b.kunci[i]);
      if(x&&parseInt(x[1]||'1',10)===parseInt(y[1]||'1',10)&&parseInt(x[2],10)===parseInt(y[2],10))return 1;
    }
    return 0;
  }
  var v=angkaJawab(jawab);if(!isFinite(v))return 0;
  for(var j=0;j<b.kunci.length;j++)if(Math.abs(v-b.kunci[j])<=1e-6*Math.max(1,Math.abs(b.kunci[j])))return 1;
  return 0;
}
/* skor butir 0–1 */
function nilaiButir(b,jOrig){
  var k=b.kunci;
  if(b.tipe==='PG')return jOrig===k[0]?1:0;
  if(b.tipe==='ISIAN')return cocokIsian(b,jOrig);
  if(b.tipe==='PGK'){
    var benar=0,salah=0,bukan=b.opsi.length-k.length;
    jOrig.forEach(function(x){if(k.indexOf(x)>=0)benar++;else salah++;});
    return bulat(Math.max(0,benar/k.length-(bukan>0?salah/bukan:0)),4);
  }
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
function selesaikan(sh,baris,row,jw,catatan,now){
  var bk=bacaBank(),sus=JSON.parse(row[CS.susunan]),a=atur(),asli=keAsli(sus,jw,bk);
  var skor={},jwb={},per=[],poin=0,maks=0;
  sus.forEach(function(s,i){
    var b=bk.peta[s.id],f=nilaiButir(b,asli[i]),p=bulat(f*b.bobot,2);
    skor[b.nomor]=p;jwb[b.nomor]=b.paket+': '+hurufkan(b,asli[i]);poin+=p;maks+=b.bobot;
    per.push({no:b.nomor,poin:p,bobot:b.bobot,benar:f>=1-1e-9});
  });
  per.sort(function(x,y){return x.no-y.no;});
  var durasi=bulat((Math.min(now,Number(row[CS.batas])+KONFIG.TOLERANSI_MENIT*60000)-Number(row[CS.mulai]))/60000,1);
  var lanjut=Number(row[CS.lanjut]||0),tab=Number(row[CS.tab]||0),cat=catatan.slice();
  if(lanjut>0)cat.push('dibuka ulang '+lanjut+'x');
  if(tab>0)cat.push('keluar halaman '+tab+'x');
  if(Number(row[CS.jmlKunci]||0)>0)cat.push('terkunci '+row[CS.jmlKunci]+'x ('+String(row[CS.riwKunci]||'').slice(0,200)+')');
  lembar(SH.hasil).appendRow([tanggal(now),row[CS.nis],row[CS.nama],row[CS.kelas],row[CS.ke],row[CS.komb],per.map(function(x){return x.no;}).join(', '),bulat(poin,2),maks,JSON.stringify(skor),JSON.stringify(jwb),durasi,tab,cat.join('; '),row[CS.nonce]]);
  /* ringkasan untuk siswa: gabungan ASAS + semua percobaan perbaikan */
  var nis=angkaNis(row[CS.nis]),siswa=cariSiswa(bacaSiswa(),nis);
  var hasil={ok:true,tampil:a.tampilNilai,nama:String(row[CS.nama])};
  if(siswa){
    var riw=bacaRiwayat()[nis],rk=ringkasNilai(siswa,bk,riw,a),sisa=nomorPerlu(siswa,bk,riw);
    var ke=Number(row[CS.ke])||1,boleh=sisa.length>0&&ke<a.maksPercobaan;
    if(a.tampilNilai){hasil.perNomor=per;hasil.nilaiAwal=rk.nilaiAwal;hasil.nilai=rk.nilaiAkhir;hasil.kktp=a.kktp;}
    hasil.sisa=sisa;hasil.bolehUlang=boleh;hasil.percobaan=ke;hasil.maksPercobaan=a.maksPercobaan;
  }
  sh.getRange(baris,CS.status+1).setValue('selesai');
  sh.getRange(baris,CS.simpanan+1,1,3).setValues([[JSON.stringify(jw),now,bulat(poin,2)]]);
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

/* ==========================  REKAP  ========================== */
function perbaruiRekap(diam){
  var habis=nilaiSesiHabis();
  PropertiesService.getScriptProperties().setProperty('REKAP_KOTOR','0');
  var a=atur(),bk=bacaBank(),siswa=bacaSiswa(),riw=bacaRiwayat(),no=daftarNomor(bk),now=agora();
  var sh=lembar(SH.rekap);sh.clear();
  var head=['NIS','Nama','Kelas','Nilai awal','Nomor diulang (awal)','Percobaan'].concat(no.map(function(n){return String(n);})).concat(['Nilai perbaikan','Nilai akhir','Belum benar','Keterangan']);
  var w=head.length,out=[],warna=[];
  out.push(['REKAP PERBAIKAN · '+a.judul].concat(new Array(w-1).join('.').split('.')));
  out.push(['Diperbarui '+tanggal(now)+' · KKTP '+a.kktp+(a.nilaiMaks!=null?' · nilai perbaikan dibatasi '+a.nilaiMaks:'')+' · kolom nomor = skor terbaik (ASAS atau perbaikan) · baris kedua = bobot'].concat(new Array(w-1).join('.').split('.')));
  out.push(head);
  out.push(['','','','','','bobot →'].concat(no.map(function(n){return bk.bobot[n];})).concat(['','','','']));
  warna.push(null,null,null,null);
  var tuntas=0,ikut=0;
  siswa.forEach(function(s){
    var k=angkaNis(s.nis),r=riw[k],rk=ringkasNilai(s,bk,r,a),awal=skorAwalLengkap(s,bk);
    var awalUlang=nomorPerlu(s,bk,null),sisa=nomorPerlu(s,bk,r),jml=r?r.jumlah:0;
    if(jml)ikut++;
    var ket=!awalUlang.length?'Tidak perlu perbaikan':!jml?'Belum mengerjakan':!sisa.length?'Semua nomor sudah benar':'Masih ada nomor yang belum benar';
    if(rk.nilaiAkhir>=a.kktp)tuntas++;
    out.push([s.nis,s.nama,s.kelas,rk.nilaiAwal,awalUlang.join(', '),jml].concat(no.map(function(n){return rk.per[n];})).concat([jml?rk.nilaiPerbaikan:'',rk.nilaiAkhir,sisa.join(', '),ket]));
    var c=['','','','','',''].concat(no.map(function(n){
      if(rk.per[n]>=bk.bobot[n]-1e-9)return rk.per[n]>awal[n]+1e-9?'#bbf7d0':'';
      return awalUlang.indexOf(n)>=0?'#fecaca':'';
    })).concat(['','',sisa.length&&jml?'#fff8e1':'',rk.nilaiAkhir>=a.kktp?'#e8f5e9':'#fdecea']);
    warna.push(c);
  });
  out.push(new Array(w+1).join('.').split('.').slice(0,w));warna.push(null);
  out.push(['Ringkasan: '+siswa.length+' siswa · '+ikut+' sudah mengerjakan perbaikan · '+tuntas+' mencapai KKTP (nilai akhir)'].concat(new Array(w-1).join('.').split('.')));warna.push(null);
  out=out.map(function(r){return r.map(function(x){return x==='.'?'':x;});});
  sh.getRange(1,1,out.length,w).setValues(out);
  sh.getRange(1,1,1,w).setFontWeight('bold');sh.getRange(3,1,1,w).setFontWeight('bold').setBackground('#e8eefc');sh.getRange(4,1,1,w).setFontColor('#64748b');
  sh.getRange(1,1,out.length,w).setBackgrounds(warna.map(function(c){var x=[];for(var i=0;i<w;i++)x.push(c&&c[i]?c[i]:'#ffffff');return x;}));
  sh.setFrozenRows(4);sh.setFrozenColumns(2);sh.setColumnWidth(2,260);sh.setColumnWidth(w,240);
  if(diam!==true)lapor('Rekap diperbarui ('+siswa.length+' siswa, '+ikut+' sudah mengerjakan).'+(habis?'\n'+habis+' sesi yang waktunya habis telah dinilai.':''));
}
