// عالم وهمي كبير: كل الأدوار + مجموعات بحجم حقيقي + ترم كامل
import fs from 'fs'; import {load,run} from './lib.mjs';
export const N=load();
const U=(r,code,name,roles,branch,section='teens',g='ذكر',active='نعم')=>[r,{pin:'',code,name,email:'',roles,active,branch,gender:g,classes:'',section,contract:''}];
export const R={admin:'99999999',gm:'90000001',bm:'90000002',quality:'90000003',academic:'90000004',content:'90000005',coord:'60606060',coordTG:'61616161',quranHead:'90000006',quranCoord:'90000007',behavior:'90000008',desk:'90000009',deskTG:'90000019',hr:'90000010',coach:'70010001',coach2:'70010002',off:'90000099'};
const FN=['ليلى','سلمى','جنى','نور','مريم','حبيبة','ملك','فريدة','هنا','تاليا','رقية','جميلة'], MN=['آدم','يوسف','عمر','ياسين','مالك','زياد','حمزة','سليم','علي','كريم','أنس','مازن'], L=['سامح','طارق','كريم','هاني','ياسر','وائل','شريف','عادل','رامي','تامر','ماجد','أيمن'], G=['فؤاد','نبيل','حسن','رضا','جلال','منصور','عثمان','صبري','زكي','فهمي','لطفي','شوقي'];
export function build({groups=4,kids=8,weeks=13,scores=true}={}){
  const b=JSON.parse(fs.readFileSync(new URL('config.json', import.meta.url))); b['الترمات']=b['الترمات'].filter(e=>e[1].code!=='T2_Dar_Meshkat'); b['الترمات'].find(e=>e[1].code==='T26-1')[1].startWeek='';
  const set=(k,v)=>{const e=(b['الإعدادات']||[]).find(e=>e[1].key===k); if(e)e[1].value=v; else b['الإعدادات'].push([Math.max(1,...b['الإعدادات'].map(e=>e[0]))+1,{key:k,value:v,note:''}])}; set('frontDesk',1);
  b['المستخدمين']=[U(2,R.admin,'الأدمن','أدمن','',''),U(3,R.coord,'منسق أكتوبر','منسق','OCT'),U(4,R.coordTG,'منسقة التجمع','منسق','TG','teens','أنثى'),U(5,R.coach,'هدى سالم','مربي','OCT','teens','أنثى'),U(6,R.coach2,'كريم عادل','مربي','OCT'),
   U(7,R.gm,'المدير العام','مدير عام','',''),U(8,R.bm,'مدير أكتوبر','مدير فرع','OCT',''),U(9,R.quality,'الجودة','جودة','',''),U(10,R.academic,'الهيد الأكاديمي','هيد أكاديمي','',''),U(11,R.content,'المحتوى','مسؤول محتوى','',''),U(12,R.quranHead,'هيد القرآن','هيد قرآن','',''),U(13,R.quranCoord,'منسق القرآن','منسق قرآن','OCT',''),U(14,R.behavior,'أخصائي السلوك','أخصائي سلوك','',''),U(15,R.desk,'فرونت أكتوبر','فرونت ديسك','OCT',''),U(16,R.hr,'الموارد البشرية','HR','',''),U(17,R.off,'مستخدم متوقف','مربي','OCT','teens','ذكر','لا'),U(18,R.deskTG,'فرونت التجمع','فرونت ديسك','TG','')];
  let ur=19; const at='2026-09-16T12:00:00+03:00', cls=[];
  for(let i=0;i<groups;i++){ const br=i%2?'TG':'OCT', girl=i%4<2, name=`T1_${i%3===2?'الخميس':'السبت'}_${girl?'بنات':'بنين'}${String(i+1).padStart(2,'0')}`; let coach=i===0?R.coach:i===2?R.coach2:String(71000000+i);
    if(i!==0&&i!==2) b['المستخدمين'].push(U(ur++,coach,(girl?FN:MN)[i%12]+' '+L[(i*5)%12]+' '+(i>11?i:''),'مربي',br,'teens',girl?'أنثى':'ذكر'));
    run(N,b,'saveClass',[R.admin,{name,branch:br,program:'teens-main',level:'السنة الأولى',day:i%3===2?'الخميس':'السبت',coach,assistant:'',quranSlot:'',quranTeach:'',quranTo:''},true],at);
    const ks=[]; for(let k=0;k<kids;k++){ const nm=(girl?FN:MN)[(k+i)%12]+' '+L[(k*3+i)%12]+' '+G[(k*5+i*7)%12]+(groups>12?' '+i:''); ks.push(run(N,b,'addStudent',[R.admin,name,{name:nm,birth:`201${2+(k%3)}-0${1+k%9}-1${k%9}`,quran:'جزء عم',gender:girl?'بنت':'ولد',from:1,force:true}],at).code); }
    cls.push({name,br,coach,day:i%3===2?'الخميس':'السبت',ks,girl}); }
  let rnd=7; const rand=()=>(rnd=(rnd*16807)%2147483647)/2147483647;
  if(scores) for(let w=1;w<=weeks;w++) for(const c of cls){ const d=new Date(Date.parse('2026-09-17T00:00:00+03:00')+(w-1)*7*864e5+(c.day==='السبت'?2*864e5:0)), iso=d.toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'}); if(c!==cls[0]&&rand()<0.12) continue;
    try{ const now=iso+'T21:30:00+03:00'; const g=run(N,b,'getSession',[c.coach,c.name,w,false],now); if(!g.students) continue;
      const pay={date:iso,tasks:{newsletter:rand()<.8?'تم':'',reviewLinks:rand()<.8?'تم':''},qGuests:[],guests:[],students:g.students.map((s,si)=>{const ab=rand()<(si===1?.45:.13),sc={};(g.criteriaByBand[s.band]||g.criteria).forEach(cr=>{const na=g.focus&&cr.na&&!g.focus.includes(cr.key);sc[cr.key]=ab?'':na?'NA':Math.max(1,Math.min(cr.max,Math.round(cr.max*(.45+rand()*.55))))});return{code:s.code,att:ab?'غائب':'حاضر',scores:sc,follow:{},notes:!ab&&rand()<.08?'مشاركته اتحسنت النهارده':'',behavior:!ab&&rand()<.03?'كلام جانبي كتير':'',absReason:'',project:{},support:g.session.support?'لأ':''}})};
      run(N,b,'saveSession',[c.coach,c.name,w,pay,false],now); }catch(e){ if(!/اختبار|تقييم/.test(e.message)) console.log('!',c.name,w,e.message.slice(0,90)); } }
  // درجات الميد والفاينال
  let r=2; const sc=b['درجات_التقييمات']=[]; for(const c of cls) for(const st of c.ks) for(const id of ['E1','E2','E3']){ const def=JSON.parse(b['التقييمات'].find(e=>e[1].id===id)[1].domains),data={}; let sum=0,mxs=0; def.forEach(d=>{ if(d.ql&&d.ql!=='جزء عم')return; const mx=d.max!=null&&d.max!==''?Number(d.max):4; const v=mx===4?Math.max(1,Math.round(mx*(.4+rand()*.6))):Math.round(mx*(.5+rand()*.5)*4)/4; data[d.k]={v}; sum+=v;mxs+=mx; }); const pct=Math.round(sum/mxs*100), nm=b['الطلاب'].find(e=>e[1].code===st)[1].name;
      sc.push([r++,{time:{$d:Date.parse('2026-12-12T20:00:00+02:00')},asmt:id,term:'T26-1',cls:c.name,student:st,studentName:nm,att:'حاضر',data:JSON.stringify(data),complete:'نعم',total:sum,max:mxs,pct,pctQ:id==='E2'?'':pct,pctC:id==='E3'?'':pct}]); }
  b.__cls=cls; return b;
}
