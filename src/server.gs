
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
