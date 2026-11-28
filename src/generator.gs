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
