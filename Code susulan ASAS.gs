/* ==========================================================================
   SERVER SUSULAN ASAS MATEMATIKA  (Google Apps Script + Google Sheets)
   Untuk halaman siswa  susulan ASAS.html  · sistemnya sama dengan remedial ASTS
   --------------------------------------------------------------------------
   Soal, kunci, dan data siswa hanya ada di Google Sheet ini (server).
   Halaman siswa hanya menerima soal setelah siswa masuk, tanpa kunci.

   Tipe soal: PG, PGK (pilihan ganda kompleks), BS (benar/salah), JODOH (menjodohkan),
   URAIAN (dinilai guru dengan rubrik). Soal boleh memuat dalil (teks Arab + terjemah)
   dan tabel. Kalkulator bawaan dapat dinyalakan (Pengaturan KALKULATOR).

   PASANG SEKALI SAJA (pakai Google Sheet BARU, terpisah dari remedial ASTS)
   1. Buat Google Sheet baru (mis. "Susulan ASAS XI 2026").
   2. Ekstensi → Apps Script. Hapus isi Code.gs, tempel SELURUH isi file ini, Simpan.
      Lalu File → + → Skrip, beri nama "Soal Susulan ASAS", tempel isi file
      Soal Susulan ASAS.gs  (Simpan). File itu hanya disimpan di komputer guru,
      TIDAK diunggah ke GitHub.
   3. Pilih fungsi  siapkan  → Jalankan → izinkan akses. Terbentuk sheet:
      Pengaturan, Soal, Siswa, Sesi, Skor, Jawaban, Nilai Uraian, Rekap, Analisis Butir.
      Muat ulang Google Sheet: muncul menu "Susulan ASAS".
   4. Isi sheet "Siswa" dengan siswa yang ikut susulan:
        kelas | absen | nama | pin | ujian (XI; boleh kosong bila nama kelas diawali XI)
      Bila sheet Siswa kosong → MODE TERBUKA: siswa masuk dengan kelas + absen + nama.
   5. Deploy → Penerapan baru → Aplikasi web:
        Jalankan sebagai : Saya      Yang memiliki akses : Siapa saja
      Salin URL yang berakhiran /exec.
   6. Di  susulan ASAS.html  isi  window.SUSULAN_CONFIG={ENDPOINT:"URL /exec"}
   7. Uji: buka URL /exec → harus tampil {"ok":true,"layanan":"susulan-asas",...}
   8. Menu Susulan ASAS → "Aktifkan pembaruan otomatis".

   MENULIS / MENGUBAH SOAL (sheet Soal, satu baris = satu paket satu nomor)
   - soal       : teks soal. Baris yang diawali  |  menjadi tabel (baris pertama = judul kolom),
                  mis.  | Bulan ke- | 0 | 1   lalu   | Saldo (Rp) | 3.000.000 | 3.036.000
                  Rumus LaTeX boleh di antara $…$.
   - dalil_*    : pengantar (mis. "Rasulullah saw. bersabda:"), teks Arab, terjemah. Boleh kosong.
   - pernyataan : JODOH = pernyataan kiri, BS = pernyataan; satu per baris (Alt+Enter di sel).
   - opsi       : PG/PGK = pilihan; JODOH = pilihan jawaban (boleh lebih banyak); satu per baris.
   - kunci      : PG  B  · PGK  B,E  · BS  B,S,B  · JODOH  1-B, 2-F, 3-D, 4-A  · URAIAN kosong.
   - subsoal    : khusus URAIAN, satu per baris:  a | 3 | teks pertanyaan   (label | skor maks | teks).
   - pembahasan : untuk guru. Pada URAIAN, baris yang diawali  a:  dst. dipakai sebagai kunci/rubrik
                  di sheet Nilai Uraian.
   - Paket setara: salin baris, ganti huruf paket (mis. B) dan ubah angka serta kuncinya.
     Paket diundi per nomor dan diseimbangkan per kelas (seperti remedial ASTS).
   - Menu "Periksa bank soal" menunjukkan baris yang bermasalah.

   PENILAIAN (di server, sesuai aturan ASAS)
   - PG: benar = bobot.
   - PGK: ((opsi benar dipilih ÷ jumlah kunci) − (opsi salah dipilih ÷ jumlah opsi bukan kunci)) × bobot, min 0.
   - JODOH / BS: (jumlah tepat ÷ jumlah pasangan/pernyataan) × bobot.
   - URAIAN: (skor rubrik ÷ skor maks rubrik) × bobot. Guru mengisi kolom skor_guru di sheet
     "Nilai Uraian" (satu baris per bagian a, b, c, …; kunci dan rubrik tertera di sampingnya),
     lalu menu "Perbarui nilai, rekap & analisis butir".
   - Nilai = 100 × Σ poin ÷ Σ bobot. Selama uraian belum dinilai, status di Skor/Rekap
     "uraian belum dinilai" dan nilainya masih sementara.

   SEHARI-HARI
   - Pengaturan: STATUS, TOKEN, DURASI_MENIT, UJIAN_AKTIF, ACAK_SOAL, ACAK_OPSI, MAKS_PERCOBAAN,
     TAMPILKAN_NILAI, KKTP, KALKULATOR, KUNCI_OTOMATIS, WAJIB_LAYAR_PENUH, KODE_BUKA.
   - Mengizinkan siswa mengulang: di sheet Sesi ubah statusnya menjadi  batal.
   - Hanya bila KODE ini diubah: Deploy → Kelola penerapan → pensil → Versi baru → Terapkan.

   KUNCI OTOMATIS & LAYAR PENUH: sama seperti remedial ASTS (KUNCI_OTOMATIS, KODE_BUKA,
   WAJIB_LAYAR_PENUH). Karena siswa tidak boleh pindah aplikasi, nyalakan KALKULATOR = YA
   agar siswa memakai kalkulator di halaman (atau kalkulator fisik).

   SAFE EXAM BROWSER: jalur formulir (uji dengan ?kirim=form). Izinkan juga cdnjs.cloudflare.com/*.
   ========================================================================== */

/* ==========================  KONFIGURASI  ========================== */
var KONFIG={
  ID_SPREADSHEET:'',     /* kosongkan bila skrip dibuat dari dalam Google Sheet */
  TOLERANSI_MENIT:2,     /* kelonggaran pengiriman setelah waktu habis */
  MAKS_SALAH_PIN:5,
  KUNCI_MENIT:10,
  MAKS_URAIAN:3000,      /* panjang jawaban satu bagian uraian (karakter) */
  LAYANAN:'susulan-asas'
};
var SH={atur:'Pengaturan',soal:'Soal',siswa:'Siswa',sesi:'Sesi',skor:'Skor',jawaban:'Jawaban',uraian:'Nilai Uraian',rekap:'Rekap',analisis:'Analisis Butir'};
var HDR={
  'Pengaturan':['kunci','nilai','keterangan'],
  'Soal':['id','ujian','nomor','paket','tipe','bobot','materi','aktif','dalil_pengantar','dalil_arab','dalil_terjemah','soal','pernyataan','opsi','kunci','subsoal','pembahasan','catatan_guru'],
  'Siswa':['kelas','absen','nama','pin','ujian'],
  'Sesi':['nonce','kelas','absen','nama','ujian','kombinasi','mulai_ms','batas_ms','status','susunan_json','simpanan_json','simpan_ms','nilai','mulai','lanjut','pindah_tab','hasil_json','terkunci','jumlah_kunci','riwayat_kunci'],
  'Skor':['waktu','kelas','absen','nama','ujian','kombinasi','poin_otomatis','maks_otomatis','poin_uraian','maks_uraian','nilai','nilai_akhir','status','per_materi','durasi_menit','pindah_tab','catatan','nonce'],
  'Jawaban':['nonce','waktu','kelas','absen','nama','ujian','kombinasi','nilai','jawaban_json','skor_json'],
  'Nilai Uraian':['nonce','waktu','kelas','absen','nama','id_soal','nomor','bagian','skor_maks','bobot_soal','pertanyaan','jawaban_siswa','skor_guru','kunci_rubrik']
};
var CS={nonce:0,kelas:1,absen:2,nama:3,ujian:4,komb:5,mulai:6,batas:7,status:8,susunan:9,simpanan:10,simpanMs:11,nilai:12,teks:13,lanjut:14,tab:15,hasil:16,kunci:17,jmlKunci:18,riwKunci:19};
var KS={waktu:0,kelas:1,absen:2,nama:3,ujian:4,komb:5,poinO:6,maksO:7,poinU:8,maksU:9,nilai:10,akhir:11,status:12,materi:13,catatan:16,nonce:17};
var KQ={id:0,ujian:1,nomor:2,paket:3,tipe:4,bobot:5,materi:6,aktif:7,dPengantar:8,dArab:9,dTerjemah:10,soal:11,pernyataan:12,opsi:13,kunci:14,sub:15,bahas:16,catatan:17};
var KU={nonce:0,waktu:1,kelas:2,absen:3,nama:4,id:5,nomor:6,bagian:7,maks:8,bobot:9,tanya:10,jawab:11,skor:12,rubrik:13};
var ATUR_AWAL=[
  ['JUDUL','Susulan ASAS Matematika Kelas XI','Judul yang tampil di halaman siswa'],
  ['STATUS','BUKA','BUKA = siswa boleh mulai · TUTUP = siswa tidak bisa mulai (yang sedang mengerjakan tetap bisa menyelesaikan)'],
  ['TOKEN','','Kode yang dibagikan guru saat ujian dimulai. Kosongkan bila tanpa token.'],
  ['DURASI_MENIT','90','Batas waktu mengerjakan, dihitung sejak siswa mulai'],
  ['UJIAN_AKTIF','XI','Ujian yang boleh dikerjakan (pisahkan dengan koma)'],
  ['ACAK_SOAL','TIDAK','TIDAK = urutan nomor tetap · YA = urutan soal diacak per siswa'],
  ['ACAK_OPSI','YA','YA = urutan pilihan PG, PG kompleks, dan jawaban menjodohkan diacak per siswa'],
  ['MAKS_PERCOBAAN','1','Berapa kali satu siswa boleh mengerjakan'],
  ['TAMPILKAN_NILAI','TIDAK','YA = setelah mengirim, siswa melihat poin soal pilihan ganda & menjodohkan (uraian dinilai guru kemudian)'],
  ['KKTP','75','Batas ketuntasan'],
  ['NILAI_MAKS','','Nilai akhir paling tinggi. Kosong = tidak dibatasi'],
  ['KELAS_ANALISIS','','Kelas untuk Analisis Butir, mis. XI MATWA. Kosong = semua kelas'],
  ['KALKULATOR','YA','YA = kalkulator ilmiah sederhana tersedia di halaman siswa'],
  ['KETERANGAN_KALKULATOR','Kalkulator ilmiah boleh dipakai. Selisih pembulatan paling banyak Rp10 atau 0,01 dianggap benar.','Tampil di aturan halaman masuk'],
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
function angkaId(x){var v=parseFloat(String(x==null?'':x).replace(',','.'));return isFinite(v)?v:NaN;}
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
function kodeAcak(){var s='';for(var i=0;i<6;i++)s+=Math.floor(Math.random()*10);return s;}
function ui(){try{return SpreadsheetApp.getUi();}catch(e){return null;}}
function lapor(pesan){var u=ui();if(u)u.alert(pesan);else Logger.log(pesan);}
var HURUF='ABCDEFGHIJ';

/* ==========================  PENGATURAN & BANK SOAL  ========================== */
function atur(){
  var m={};
  isi(SH.atur).forEach(function(r){var k=teks(r[0]).toUpperCase();if(k)m[k]=teks(r[1]);});
  function angka(k,def,min,max){var v=parseInt(m[k],10);if(!(v>=min))v=def;return Math.min(max,v);}
  function des(k){var v=parseFloat(String(m[k]||'').replace(',','.'));return v>=0?v:null;}
  return {
    judul:m.JUDUL||'Susulan ASAS Matematika',
    buka:(m.STATUS||'BUKA').toUpperCase()!=='TUTUP',
    token:(m.TOKEN||'').toUpperCase(),
    durasi:angka('DURASI_MENIT',90,1,600),
    ujianAktif:(m.UJIAN_AKTIF==null?'XI':m.UJIAN_AKTIF).split(/[,;]/).map(norm).filter(String),
    acakSoal:m.ACAK_SOAL==null?false:ya(m.ACAK_SOAL),
    acakOpsi:m.ACAK_OPSI==null?true:ya(m.ACAK_OPSI),
    maksPercobaan:angka('MAKS_PERCOBAAN',1,1,50),
    tampilNilai:m.TAMPILKAN_NILAI==null?false:ya(m.TAMPILKAN_NILAI),
    kktp:des('KKTP')==null?75:des('KKTP'),
    nilaiMaks:des('NILAI_MAKS'),
    kalkulator:m.KALKULATOR==null?true:ya(m.KALKULATOR),
    ketKalkulator:m.KETERANGAN_KALKULATOR||'',
    kunciOtomatis:m.KUNCI_OTOMATIS==null?true:ya(m.KUNCI_OTOMATIS),
    kodeBuka:(m.KODE_BUKA||'').toUpperCase(),
    layarPenuh:m.WAJIB_LAYAR_PENUH==null?true:ya(m.WAJIB_LAYAR_PENUH),
    kelasAnalisis:(m.KELAS_ANALISIS||'').split(/[,;]/).map(norm).filter(String)
  };
}
/* satu baris sheet Soal → objek soal (dengan daftar galat) */
function urai(r,baris){
  var e=[];
  var bobotT=teks(r[KQ.bobot]);
  var b={baris:baris,id:teks(r[KQ.id]),ujian:norm(r[KQ.ujian]),paket:teks(r[KQ.paket]).toUpperCase(),nomor:parseInt(r[KQ.nomor],10),
    tipe:teks(r[KQ.tipe]).toUpperCase(),bobot:bobotT===''?1:angkaId(bobotT),materi:teks(r[KQ.materi])||'Umum',
    aktif:teks(r[KQ.aktif])===''||ya(r[KQ.aktif]),soal:String(r[KQ.soal]==null?'':r[KQ.soal]).replace(/\r/g,'').trim(),
    kiri:barisTeks(r[KQ.pernyataan]),opsi:barisTeks(r[KQ.opsi]),sub:[],kunci:[],pembahasan:teks(r[KQ.bahas])};
  var dp=teks(r[KQ.dPengantar]),da=teks(r[KQ.dArab]),dt=teks(r[KQ.dTerjemah]);
  b.dalil=(dp||da||dt)?{pengantar:dp,arab:da,terjemah:dt}:null;
  var kt=teks(r[KQ.kunci]).toUpperCase();
  if(/^PG\s*K/.test(b.tipe)||b.tipe==='PG_KOMPLEKS')b.tipe='PGK';
  if(b.tipe==='MENJODOHKAN')b.tipe='JODOH';
  if(b.tipe==='BENAR_SALAH'||b.tipe==='B/S')b.tipe='BS';
  if(!b.id)e.push('id kosong');
  if(!b.ujian)e.push('ujian kosong (mis. XI)');
  if(!/^[A-Z]$/.test(b.paket))e.push('paket harus satu huruf, mis. A');
  if(!(b.nomor>=1))e.push('nomor harus angka ≥ 1');
  if(!b.soal)e.push('teks soal kosong');
  if(!(b.bobot>0))e.push('bobot harus angka > 0');
  if(b.opsi.length>HURUF.length)e.push('opsi paling banyak '+HURUF.length);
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
  }else if(b.tipe==='URAIAN'){
    barisTeks(r[KQ.sub]).forEach(function(x,i){
      var p=x.split('|');
      if(p.length<3){e.push('subsoal baris '+(i+1)+' harus berbentuk  a | 3 | teks');return;}
      var lbl=p[0].trim().replace(/[.)]$/,''),sk=angkaId(p[1]);
      if(!lbl)e.push('subsoal baris '+(i+1)+': label kosong');
      if(!(sk>0))e.push('subsoal '+lbl+': skor maks harus angka > 0');
      b.sub.push({label:lbl,skor:sk,teks:p.slice(2).join('|').trim()});
    });
    if(!b.sub.length)e.push('URAIAN perlu kolom subsoal (a | 3 | teks), satu bagian per baris');
    b.maksRubrik=b.sub.reduce(function(s,x){return s+(x.skor>0?x.skor:0);},0);
    var bh=barisTeks(r[KQ.bahas]);
    b.sub.forEach(function(s){
      var re=new RegExp('^'+s.label.replace(/[^\w]/g,'')+'\\s*[:.)]\\s*','i');
      s.rubrik=bh.filter(function(l){return re.test(l);}).map(function(l){return l.replace(re,'');}).join('\n');
    });
    b.aturanUraian=bh.filter(function(l){return !/^[a-z]\s*[:.)]/i.test(l);}).join('\n');
  }else e.push('tipe harus PG, PGK, BS, JODOH, atau URAIAN');
  b.galat=e;
  return b;
}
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
  u.createMenu('Susulan ASAS')
    .addItem('Perbarui nilai, rekap & analisis butir','perbaruiRekap')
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
/* skor uraian diubah guru → rekap diperbarui pada pembaruan otomatis berikutnya */
function onEdit(e){
  try{if(e&&e.range&&e.range.getSheet().getName()===SH.uraian)PropertiesService.getScriptProperties().setProperty('REKAP_KOTOR','1');}catch(x){}
}

/* Jalankan SEKALI dari editor (aman dijalankan ulang; tidak menimpa data). */
function siapkan(diam){
  var book=ss();
  Object.keys(HDR).concat([SH.rekap,SH.analisis]).forEach(function(nama){
    var sh=book.getSheetByName(nama)||book.insertSheet(nama),h=HDR[nama];
    if(h&&(sh.getLastRow()===0||sh.getLastColumn()<h.length)){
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

  var so=book.getSheetByName(SH.soal),n=HDR.Soal.length;
  so.getRange(1,1,so.getMaxRows(),n).setNumberFormat('@');
  var hasil='';
  if(so.getLastRow()<2){
    if(typeof SOAL_AWAL==='undefined')hasil='File "Soal Susulan ASAS" belum ditempel: sheet Soal dibiarkan kosong.\n\n';
    else{
      var rows=SOAL_AWAL.map(function(r){var x=r.map(function(v){return v==null?'':String(v);});while(x.length<n)x.push('');return x.slice(0,n);});
      so.getRange(2,1,rows.length,n).setValues(rows);
      hasil=rows.length+' soal dimasukkan ke sheet Soal.\n\n';
    }
  }
  so.getRange(1,9,so.getMaxRows(),10).setWrap(true).setVerticalAlignment('top');
  so.setColumnWidth(10,220);so.setColumnWidth(11,260);so.setColumnWidth(12,420);so.setColumnWidth(13,300);so.setColumnWidth(14,300);so.setColumnWidth(16,300);so.setColumnWidth(17,380);
  var sw=book.getSheetByName(SH.siswa);
  sw.getRange('A:A').setNumberFormat('@');sw.getRange('D:E').setNumberFormat('@');
  book.getSheetByName(SH.sesi).getRange('J:K').setNumberFormat('@');
  book.getSheetByName(SH.sesi).getRange('Q:Q').setNumberFormat('@');
  book.getSheetByName(SH.jawaban).getRange('I:J').setNumberFormat('@');
  var ur=book.getSheetByName(SH.uraian);
  ur.getRange('K:L').setWrap(true);ur.getRange('N:N').setWrap(true);ur.getRange('L:L').setNumberFormat('@');
  ur.setColumnWidth(11,260);ur.setColumnWidth(12,360);ur.setColumnWidth(13,90);ur.setColumnWidth(14,420);
  ur.getRange('M1').setBackground('#fff8e1');
  rahasia();
  var cek=periksaBank(true);
  if(diam!==true)lapor('Siap.\n\n'+hasil+cek+'\n\nToken dan kode pembuka ada di sheet Pengaturan. Langkah berikutnya: Deploy sebagai Aplikasi web (lihat petunjuk di bagian atas kode).');
  return cek;
}

function periksaBank(diam){
  var bk=bacaBank(),a=atur(),out=[];
  bk.semua.forEach(function(b){if(b.galat.length)out.push('Baris '+b.baris+' ('+(b.id||'tanpa id')+'): '+b.galat.join('; '));});
  var ring=Object.keys(bk.ujian).sort().map(function(u){
    var no=nomorUjian(bk,u),komb=1,bobot=0;
    var rinci=no.map(function(n){var pk=Object.keys(bk.ujian[u][n]).sort();komb*=pk.length;bobot+=bk.ujian[u][n][pk[0]].bobot;return n+'('+pk.join('')+')';});
    return 'Ujian '+u+': '+no.length+' nomor · '+rinci.join(' ')+' · total bobot '+bulat(bobot,2)+' · '+komb.toLocaleString('id-ID')+' kombinasi'+(a.ujianAktif.indexOf(u)<0?' · TIDAK AKTIF (lihat UJIAN_AKTIF)':'');
  }).join('\n');
  if(!ring)ring='Belum ada soal aktif.';
  var pesan=out.length?('Ada '+out.length+' soal bermasalah (siswa tidak bisa mulai sebelum diperbaiki):\n'+out.join('\n')+'\n\n'+ring):('Bank soal baik.\n'+ring);
  if(diam===true)return pesan;
  lapor(pesan);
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
  lapor('Pembaruan otomatis aktif: nilai, Rekap, dan Analisis Butir diperbarui setiap 5 menit bila ada nilai baru atau skor uraian yang diubah, dan sesi yang waktunya habis dinilai otomatis.');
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
function tebakUjian(kelas,daftarU){
  var k=norm(kelas),cocok=daftarU.filter(function(u){return k.indexOf(u)===0;}).sort(function(a,b){return b.length-a.length;});
  return cocok[0]||'';
}

function aksiInfo(){
  var a=atur(),bk=bacaBank();
  var uj=a.ujianAktif.filter(function(u){return bk.ujian[u];}).map(function(u){
    var no=nomorUjian(bk,u),tipe={};
    no.forEach(function(n){var pk=Object.keys(bk.ujian[u][n]);tipe[bk.ujian[u][n][pk[0]].tipe]=1;});
    return {ujian:u,jumlah:no.length,tipe:Object.keys(tipe)};
  });
  return {ok:true,judul:a.judul,buka:a.buka,durasi:a.durasi,ujian:uj,modeTerbuka:!daftarSiswa().length,perluToken:!!a.token,maksPercobaan:a.maksPercobaan,
    layarPenuh:a.layarPenuh,kalkulator:a.kalkulator,ketKalkulator:a.ketKalkulator};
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
/* bentuk soal yang dikirim ke peramban: TANPA kunci dan pembahasan */
function soalKlien(susunan,peta){
  return susunan.map(function(s,i){
    var b=peta[s.id];
    if(!b)throw gagal('setelan','Soal '+s.id+' tidak ditemukan lagi di bank soal. Hubungi gurumu.');
    var q={no:i+1,tipe:b.tipe,soal:b.soal,bobot:b.bobot,opsi:[]};
    if(b.dalil)q.dalil=b.dalil;
    if(b.tipe==='PG'||b.tipe==='PGK')q.opsi=s.p.map(function(k){return b.opsi[k];});
    else if(b.tipe==='BS')q.opsi=b.kiri.slice();
    else if(b.tipe==='JODOH'){q.kiri=b.kiri.slice();q.opsi=s.p.map(function(k){return b.opsi[k];});}
    else if(b.tipe==='URAIAN')q.sub=b.sub.map(function(x){return {label:x.label,teks:x.teks,skor:x.skor};});
    return q;
  });
}
function paketSesi(row,lanjut){
  var bk=bacaBank(),a=atur(),sus=JSON.parse(row[CS.susunan]||'[]'),simp=null;
  try{simp=row[CS.simpanan]?JSON.parse(row[CS.simpanan]):null;}catch(x){simp=null;}
  return {ok:true,sesi:row[CS.nonce]+'.'+tanda(String(row[CS.nonce])),nama:String(row[CS.nama]),kelas:String(row[CS.kelas]),absen:Number(row[CS.absen]),ujian:String(row[CS.ujian]),
    sisaDetik:sisaDetik(row),durasi:Math.round((Number(row[CS.batas])-Number(row[CS.mulai]))/60000),
    soal:soalKlien(sus,bk.peta),simpanan:simp,pindahTab:Number(row[CS.tab]||0),lanjut:!!lanjut,
    kunciOtomatis:a.kunciOtomatis,layarPenuh:a.layarPenuh,kalkulator:a.kalkulator,terkunci:Number(row[CS.kunci]||0)===1};
}

/* Kombinasi paket per nomor: paket yang paling jarang dipakai di kelas itu didahulukan. */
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
  if(a.layarPenuh&&req.layarPenuh!==true)throw gagal('layar','Buka halaman dalam layar penuh dulu, lalu tekan Mulai lagi. Bila tombol tidak berhasil, muat ulang halaman ujian terbaru.');
  var cache=CacheService.getScriptCache(),kunci='gagal:'+kelas+':'+absen;
  if(Number(cache.get(kunci)||0)>=KONFIG.MAKS_SALAH_PIN)throw gagal('kunci','Terlalu banyak percobaan salah. Tunggu '+KONFIG.KUNCI_MENIT+' menit atau minta bantuan gurumu.');
  function salah(kode,pesan){cache.put(kunci,String(Number(cache.get(kunci)||0)+1),KONFIG.KUNCI_MENIT*60);throw gagal(kode,pesan);}
  if(a.token&&!sama(token,a.token))salah('token','Token salah. Periksa token dari gurumu.');

  var daftar=daftarSiswa(),ujian='';
  if(daftar.length){
    var s=null;
    for(var i=0;i<daftar.length;i++){if(norm(daftar[i][0])===kelas&&parseInt(daftar[i][1],10)===absen){s=daftar[i];break;}}
    if(!s||!sama(teks(s[3]),pin))salah('masuk','Kelas, nomor absen, atau PIN tidak cocok. Hanya siswa yang terdaftar susulan yang dapat masuk.');
    nama=teks(s[2])||('No. '+absen);ujian=norm(s[4]);
  }else if(!nama)throw gagal('nama','Isi nama lengkapmu.');
  cache.remove(kunci);

  var bk=bacaBank();
  if(!ujian)ujian=tebakUjian(kelas,Object.keys(bk.ujian));
  if(!ujian||!bk.ujian[ujian])throw gagal('ujian','Soal untuk kelas '+kelas+' tidak ditemukan. Tulis kelas diawali XI (mis. XI MATWA), atau hubungi gurumu.');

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
    if(!a.buka)throw gagal('tutup','Ujian susulan sedang ditutup oleh guru.');
    if(a.ujianAktif.indexOf(ujian)<0)throw gagal('tutup','Ujian susulan kelas '+ujian+' belum dibuka.');
    if(pakai>=a.maksPercobaan)throw gagal('sudah',habis?'Waktumu sudah habis. Jawaban yang sempat tersimpan akan dinilai. Hubungi gurumu bila perlu.':'Kamu sudah mengerjakan ujian susulan ini.');
    var rusak=bk.aktif.filter(function(b){return b.ujian===ujian&&b.galat.length;});
    if(rusak.length)throw gagal('setelan','Bank soal belum siap (soal '+rusak[0].id+' bermasalah). Hubungi gurumu.');
    var komb=pilihKombinasi(bk,ujian,data,kelas);
    var pilih=komb.split(' ').map(function(t){var m=/^(\d+)([A-Z])$/.exec(t);return bk.ujian[ujian][m[1]][m[2]];});
    if(a.acakSoal)acak(pilih);
    var susunan=pilih.map(function(b){
      var n=(b.tipe==='JODOH'||b.tipe==='PG'||b.tipe==='PGK')?b.opsi.length:0,p=rentang(n);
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
    if(q.tipe==='URAIAN'){var u=[];for(var m=0;m<q.sub.length;m++)u.push(Array.isArray(v)&&typeof v[m]==='string'?v[m].slice(0,KONFIG.MAKS_URAIAN):'');return u;}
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
/* skor butir 0–1; null = URAIAN (dinilai guru) */
function nilaiButir(b,jOrig){
  var k=b.kunci;
  if(b.tipe==='URAIAN')return null;
  if(b.tipe==='PG')return jOrig===k[0]?1:0;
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
  if(b.tipe==='URAIAN')return v.map(function(x,i){return b.sub[i].label+':'+(teks(x)?'diisi':'kosong');}).join(',');
  return v.map(function(x){return x||'-';}).join(',');
}
function hitung(sus,jw,bk){
  var asli=keAsli(sus,jw,bk),po=0,mo=0,mu=0,penuh=0,jmlO=0,grup={},urut=[],perButir={},jwButir={},uraian=[];
  sus.forEach(function(s,i){
    var b=bk.peta[s.id],f=nilaiButir(b,asli[i]);
    jwButir[s.id]=hurufkan(b,asli[i]);
    if(f===null){mu+=b.bobot;uraian.push({b:b,jawab:asli[i]});return;}
    po+=f*b.bobot;mo+=b.bobot;jmlO++;if(f===1)penuh++;
    if(!grup[b.materi]){grup[b.materi]={s:0,m:0};urut.push(b.materi);}
    grup[b.materi].s+=f*b.bobot;grup[b.materi].m+=b.bobot;
    perButir[s.id]=f;
  });
  return {poinO:bulat(po,2),maksO:mo,maksU:mu,penuh:penuh,jumlahO:jmlO,jumlah:sus.length,uraian:uraian,
    perMateri:urut.map(function(m){return {materi:m,persen:bulat(100*grup[m].s/grup[m].m,1)};}),perButir:perButir,jwButir:jwButir};
}
function selesaikan(sh,baris,row,jw,catatan,now){
  var bk=bacaBank(),sus=JSON.parse(row[CS.susunan]),a=atur();
  var h=hitung(sus,jw,bk),durasi=bulat((Math.min(now,Number(row[CS.batas])+KONFIG.TOLERANSI_MENIT*60000)-Number(row[CS.mulai]))/60000,1);
  var lanjut=Number(row[CS.lanjut]||0),tab=Number(row[CS.tab]||0),cat=catatan.slice();
  if(lanjut>0)cat.push('dibuka ulang '+lanjut+'x');
  if(tab>0)cat.push('keluar halaman '+tab+'x');
  if(Number(row[CS.jmlKunci]||0)>0)cat.push('terkunci '+row[CS.jmlKunci]+'x ('+String(row[CS.riwKunci]||'').slice(0,200)+')');
  var total=h.maksO+h.maksU,nilai=total?bulat(100*h.poinO/total,1):0;
  var akhir=a.nilaiMaks!=null?Math.min(nilai,a.nilaiMaks):nilai;
  var status=h.maksU?'uraian belum dinilai':'lengkap';
  var hasil={ok:true,tampil:a.tampilNilai,nama:String(row[CS.nama])};
  if(a.tampilNilai){
    hasil.poin=h.poinO;hasil.maksPoin=h.maksO;hasil.adaUraian=h.maksU>0;hasil.maksUraian=h.maksU;hasil.penuh=h.penuh;hasil.jumlah=h.jumlahO;hasil.perMateri=h.perMateri;hasil.kktp=a.kktp;
    if(!h.maksU)hasil.nilai=nilai;
  }
  var pm=h.perMateri.map(function(x){return x.materi+' '+x.persen+'%';}).join('; ');
  lembar(SH.skor).appendRow([tanggal(now),row[CS.kelas],row[CS.absen],row[CS.nama],row[CS.ujian],row[CS.komb],h.poinO,h.maksO,h.maksU?'':0,h.maksU,nilai,akhir,status,pm,durasi,tab,cat.join('; '),row[CS.nonce]]);
  lembar(SH.jawaban).appendRow([row[CS.nonce],tanggal(now),row[CS.kelas],row[CS.absen],row[CS.nama],row[CS.ujian],row[CS.komb],nilai,JSON.stringify(h.jwButir),JSON.stringify(h.perButir)]);
  /* jawaban uraian: satu baris per bagian, guru mengisi skor_guru */
  var ur=[],val=[];
  h.uraian.forEach(function(x){
    x.b.sub.forEach(function(sb,i){
      var j=Array.isArray(x.jawab)?teks(x.jawab[i]):'';
      ur.push([row[CS.nonce],tanggal(now),row[CS.kelas],row[CS.absen],row[CS.nama],x.b.id,x.b.nomor,sb.label,sb.skor,x.b.bobot,sb.teks,j||'(kosong)',j?'':0,
        (sb.rubrik||'')+(x.b.aturanUraian?'\n'+x.b.aturanUraian:'')]);
      val.push(sb.skor);
    });
  });
  if(ur.length){
    var us=lembar(SH.uraian),r0=us.getLastRow()+1;
    us.getRange(r0,1,ur.length,HDR['Nilai Uraian'].length).setValues(ur);
    val.forEach(function(m,i){
      us.getRange(r0+i,KU.skor+1).setDataValidation(SpreadsheetApp.newDataValidation().requireNumberBetween(0,m).setAllowInvalid(false).setHelpText('Skor 0–'+m).build()).setBackground('#fff8e1');
    });
  }
  sh.getRange(baris,CS.status+1).setValue('selesai');
  sh.getRange(baris,CS.simpanan+1,1,3).setValues([[JSON.stringify(jw),now,nilai]]);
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

/* ==========================  NILAI URAIAN, REKAP & ANALISIS BUTIR  ========================== */
/* skor uraian dari sheet Nilai Uraian → {nonce: {id: {s, m, bobot, lengkap}}} */
function bacaUraian(){
  var out={};
  isi(SH.uraian).forEach(function(r){
    var n=String(r[KU.nonce]),id=teks(r[KU.id]);if(!n||!id)return;
    var x=((out[n]=out[n]||{})[id]=out[n][id]||{s:0,m:0,bobot:Number(r[KU.bobot])||0,lengkap:true});
    var sk=r[KU.skor],m=Number(r[KU.maks])||0;
    x.m+=m;
    if(sk===''||sk==null||!isFinite(Number(sk)))x.lengkap=false;else x.s+=Math.max(0,Math.min(m,Number(sk)));
  });
  return out;
}
/* menghitung ulang nilai di sheet Skor dari skor uraian guru */
function hitungUlangNilai(a){
  var sh=lembar(SH.skor);if(sh.getLastRow()<2)return {jml:0,belum:0};
  var data=sh.getRange(2,1,sh.getLastRow()-1,HDR.Skor.length).getValues(),ur=bacaUraian(),belum=0;
  var tulis=data.map(function(r){
    var po=Number(r[KS.poinO])||0,mo=Number(r[KS.maksO])||0,mu=Number(r[KS.maksU])||0,pu=0,lengkap=true;
    if(mu>0){
      var u=ur[String(r[KS.nonce])]||{},ada=0;
      Object.keys(u).forEach(function(id){var x=u[id];ada+=x.bobot;if(!x.lengkap)lengkap=false;if(x.m>0)pu+=x.s/x.m*x.bobot;});
      if(ada<mu-1e-9)lengkap=false;
    }
    var nilai=(mo+mu)?bulat(100*(po+pu)/(mo+mu),1):0,akhir=a.nilaiMaks!=null?Math.min(nilai,a.nilaiMaks):nilai;
    if(!lengkap)belum++;
    return [mu>0?bulat(pu,2):0,mu,nilai,akhir,lengkap?'lengkap':'uraian belum dinilai'];
  });
  sh.getRange(2,KS.poinU+1,tulis.length,5).setValues(tulis);
  return {jml:tulis.length,belum:belum,ur:ur};
}
function perbaruiRekap(diam){
  var habis=nilaiSesiHabis();
  PropertiesService.getScriptProperties().setProperty('REKAP_KOTOR','0');
  var a=atur(),bk=bacaBank(),hn=hitungUlangNilai(a),skor=isi(SH.skor),now=agora();
  var terbaik={},percobaan={};
  skor.forEach(function(r){
    var k=norm(r[KS.kelas])+'|'+parseInt(r[KS.absen],10);percobaan[k]=(percobaan[k]||0)+1;
    if(!terbaik[k]||Number(r[KS.nilai])>Number(terbaik[k][KS.nilai]))terbaik[k]=r;
  });
  var siswa=Object.keys(terbaik).map(function(k){return terbaik[k];});
  tulisRekap(a,siswa,percobaan,now);
  var n=tulisAnalisis(a,bk,terbaik,hn.ur||{},now);
  if(diam!==true)lapor('Nilai dan rekap diperbarui ('+siswa.length+' siswa).'+(hn.belum?'\n'+hn.belum+' lembar jawaban masih menunggu skor uraian (sheet Nilai Uraian, kolom skor_guru).':'')+'\nAnalisis butir: '+n+' peserta.'+(habis?'\n'+habis+' sesi yang waktunya habis telah dinilai.':''));
}

function tulisRekap(a,siswa,percobaan,now){
  var sh=lembar(SH.rekap);sh.clear();
  var out=[],tebal=[],w=10;
  function baris(arr,b){while(arr.length<w)arr.push('');out.push(arr.slice(0,w));if(b)tebal.push(out.length);}
  function ringkas(lbl,rs){
    var v=rs.map(function(r){return Number(r[KS.akhir]);}),t=v.filter(function(x){return x>=a.kktp;}).length;
    var blm=rs.filter(function(r){return String(r[KS.status])!=='lengkap';}).length;
    var rata=v.length?bulat(v.reduce(function(p,q){return p+q;},0)/v.length,1):'';
    baris([lbl,v.length,rata,v.length?Math.max.apply(null,v):'',v.length?Math.min.apply(null,v):'',t,v.length-t,v.length?bulat(100*t/v.length,1):'',blm||'']);
  }
  baris(['REKAP NILAI · '+a.judul],true);
  baris(['Diperbarui '+tanggal(now)+' · KKTP '+a.kktp+(a.nilaiMaks!=null?' · nilai akhir dibatasi '+a.nilaiMaks:'')+' · nilai siswa yang uraiannya belum dinilai masih SEMENTARA (uraian dihitung 0)']);
  baris([]);
  var kelasL={};siswa.forEach(function(r){kelasL[norm(r[KS.kelas])]=1;});
  var ds=daftarSiswa();ds.forEach(function(r){kelasL[norm(r[0])]=1;});
  var kelas=Object.keys(kelasL).sort();
  baris(['1. Ringkasan per kelas (nilai akhir)'],true);
  baris(['Kelas','Peserta','Rata-rata','Tertinggi','Terendah','Tuntas','Belum tuntas','% Tuntas','Uraian belum dinilai'],true);
  kelas.forEach(function(k){ringkas(k,siswa.filter(function(r){return norm(r[KS.kelas])===k;}));});
  baris([]);
  baris(['2. Daftar nilai siswa'],true);
  baris(['Kelas','Absen','Nama','Poin PG & menjodohkan','Poin uraian','Nilai','Nilai akhir','Status','Keterangan','Catatan'],true);
  var mulai=out.length+1,warna=[];
  var semua={};siswa.forEach(function(r){semua[norm(r[KS.kelas])+'|'+parseInt(r[KS.absen],10)]={r:r};});
  ds.forEach(function(r){var k=norm(r[0])+'|'+parseInt(r[1],10);if(!semua[k])semua[k]={kosong:[norm(r[0]),parseInt(r[1],10),teks(r[2])]};});
  Object.keys(semua).sort(function(x,y){var p=x.split('|'),q=y.split('|');return p[0]<q[0]?-1:p[0]>q[0]?1:Number(p[1])-Number(q[1]);}).forEach(function(k){
    var d=semua[k];
    if(d.r){
      var lengkap=String(d.r[KS.status])==='lengkap',t=Number(d.r[KS.akhir])>=a.kktp;
      baris([d.r[KS.kelas],d.r[KS.absen],d.r[KS.nama],d.r[KS.poinO]+' / '+d.r[KS.maksO],Number(d.r[KS.maksU])?(lengkap?d.r[KS.poinU]:'?')+' / '+d.r[KS.maksU]:'-',d.r[KS.nilai],d.r[KS.akhir],
        d.r[KS.status],lengkap?(t?'Tuntas':'Belum tuntas'):'Menunggu nilai uraian',(percobaan[k]>1?percobaan[k]+' percobaan; ':'')+d.r[KS.catatan]]);
      warna.push(!lengkap?'#fff8e1':t?'#e8f5e9':'#fdecea');
    }else{baris([d.kosong[0],d.kosong[1],d.kosong[2],'','','','','','Belum mengerjakan','']);warna.push('#f3f4f6');}
  });
  sh.getRange(1,1,out.length,w).setValues(out);
  tebal.forEach(function(r){sh.getRange(r,1,1,w).setFontWeight('bold');});
  if(warna.length)sh.getRange(mulai,1,warna.length,w).setBackgrounds(warna.map(function(c){var x=[];for(var i=0;i<w;i++)x.push(c);return x;}));
  sh.setColumnWidth(1,130);sh.setColumnWidth(3,220);sh.setColumnWidth(4,160);sh.setColumnWidth(10,320);
}

/* Analisis butir: per ujian, setiap nomor dirinci per paket. Kelompok atas/bawah = 27% peserta ujian itu.
   Skor uraian diambil dari sheet Nilai Uraian (hanya yang sudah dinilai lengkap). */
function tulisAnalisis(a,bk,terbaik,ur,now){
  var sh=lembar(SH.analisis);sh.clear();
  var nonce={},nilai={};Object.keys(terbaik).forEach(function(k){var r=terbaik[k];if(!a.kelasAnalisis.length||a.kelasAnalisis.indexOf(norm(r[KS.kelas]))>=0){nonce[String(r[KS.nonce])]=1;nilai[String(r[KS.nonce])]=Number(r[KS.nilai]);}});
  var peserta=isi(SH.jawaban).filter(function(r){return nonce[String(r[0])];}).map(function(r){
    var j={},s={},n=String(r[0]);try{j=JSON.parse(r[8]);s=JSON.parse(r[9]);}catch(x){}
    var u=ur[n]||{};Object.keys(u).forEach(function(id){if(u[id].lengkap&&u[id].m>0)s[id]=u[id].s/u[id].m;});
    return {ujian:String(r[5]),nilai:nilai[n],j:j,s:s};
  });
  var w=11,out=[],tebal=[],warna=[];
  function baris(arr,b,c){while(arr.length<w)arr.push('');out.push(arr.slice(0,w));if(b)tebal.push(out.length);warna.push(c||null);}
  baris(['ANALISIS BUTIR · '+a.judul],true);
  baris(['Diperbarui '+tanggal(now)+' · Kelas: '+(a.kelasAnalisis.length?a.kelasAnalisis.join(', '):'semua')+' · Peserta: '+peserta.length]);
  baris(['p = rata-rata skor butir (0–1): > 0,70 mudah; 0,30–0,70 sedang; < 0,30 sukar. D = p kelompok atas − p kelompok bawah (27% nilai tertinggi/terendah): ≥ 0,30 baik; 0,20–0,29 cukup; < 0,20 kurang. Uraian dihitung setelah guru mengisi skornya. Peserta susulan biasanya sedikit; tafsirkan dengan hati-hati.']);
  Object.keys(bk.ujian).sort().forEach(function(u){
    var ps=peserta.filter(function(p){return p.ujian===u;}).sort(function(x,y){return y.nilai-x.nilai;});
    var N=ps.length,g=Math.max(1,Math.round(0.27*N)),atas=ps.slice(0,g),bawah=ps.slice(Math.max(g,N-g));
    baris([]);
    baris(['UJIAN '+u+' · peserta '+N+(N?' · rata-rata '+bulat(ps.reduce(function(x,p){return x+p.nilai;},0)/N,1):'')],true,'#e8eefc');
    baris(['No','Paket','ID','Tipe','Bobot','Kunci','n','p','D','Keputusan','Jawaban terbanyak'],true);
    function rata(kel,id){var v=kel.filter(function(p){return p.s[id]!=null;}).map(function(p){return Number(p.s[id]);});return v.length?v.reduce(function(x,y){return x+y;},0)/v.length:null;}
    nomorUjian(bk,u).forEach(function(n){
      Object.keys(bk.ujian[u][n]).sort().forEach(function(pk){
        var b=bk.ujian[u][n][pk],ikut=ps.filter(function(p){return p.s[b.id]!=null;}),m=ikut.length;
        var p=rata(ps,b.id),pa=rata(atas,b.id),pb=rata(bawah,b.id),D=(pa!=null&&pb!=null&&N>=8)?pa-pb:null;
        var kes=p==null?'':p>0.7?'mudah':p>=0.3?'sedang':'sukar';
        var kp=m===0?(b.tipe==='URAIAN'?'Belum dinilai':'Belum dikerjakan'):D==null?'Data belum cukup':D>=0.3?'Dipakai':D>=0.2?'Diperbaiki':'Diperbaiki / diganti';
        var top='';
        if(b.tipe!=='URAIAN'){
          var hit={};ps.filter(function(q){return q.j[b.id]!=null;}).forEach(function(q){var x=String(q.j[b.id]||'(kosong)');hit[x]=(hit[x]||0)+1;});
          top=Object.keys(hit).sort(function(x,y){return hit[y]-hit[x];}).slice(0,2).map(function(x){return x+' ('+hit[x]+')';}).join('; ');
        }
        var kt=b.tipe==='BS'?b.kunci.join(','):b.tipe==='JODOH'?b.kunci.map(function(x,i){return (i+1)+'-'+HURUF[x];}).join(','):b.tipe==='URAIAN'?'rubrik ('+b.maksRubrik+')':b.kunci.map(function(x){return HURUF[x];}).join(',');
        baris([n,pk,b.id,b.tipe,b.bobot,kt,m,p==null?'':bulat(p,2)+' '+kes,D==null?'':bulat(D,2),kp,top],false,D==null?null:D>=0.3?'#e8f5e9':D>=0.2?'#fff8e1':'#fdecea');
      });
    });
  });
  sh.getRange(1,1,out.length,w).setValues(out);
  tebal.forEach(function(r){sh.getRange(r,1,1,w).setFontWeight('bold');});
  sh.getRange(1,1,out.length,w).setBackgrounds(warna.map(function(c){var x=[];for(var i=0;i<w;i++)x.push(c||'#ffffff');return x;}));
  sh.setFrozenRows(3);sh.setColumnWidth(10,180);sh.setColumnWidth(11,260);
  return peserta.length;
}
