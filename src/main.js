import JSZip from 'jszip';
import './style.css';

const app = document.querySelector('#app');
app.innerHTML = `
<main>
 <header class="top"><div class="logo">APK</div><div><h1>APK Maker</h1><p>حوّل صفحة HTML أو مشروع ZIP إلى تطبيق أندرويد</p></div></header>
 <section class="panel">
  <h2>1. ملف المشروع <span class="pill">HTML + ZIP</span></h2>
  <div class="grid">
   <div class="field wide"><label for="project">ارفع ملف HTML أو ZIP</label><input id="project" type="file" accept=".html,.htm,.zip,application/zip,text/html"></div>
   <div class="field"><label for="appName">اسم التطبيق</label><input id="appName" value="My Android App" maxlength="40"></div>
   <div class="field"><label for="appId">معرّف التطبيق (Package ID)</label><input id="appId" value="com.example.myapp" placeholder="com.company.app"></div>
   <div class="field"><label for="version">رقم الإصدار</label><input id="version" value="1.0.0"></div>
   <div class="field"><label for="icon">أيقونة التطبيق (PNG 512×512 مفضّل)</label><input id="icon" type="file" accept="image/png,image/jpeg,image/webp"></div>
   <div class="field wide"><label for="splash">لون شاشة البداية</label><input id="splash" type="color" value="#101827"></div>
  </div>
  <p class="hint">ملف ZIP يجب أن يحتوي على صفحة index.html في المجلد الرئيسي أو داخل مجلد واحد. لن نرفع ملفاتك إلى أي خادم؛ التجهيز يتم داخل المتصفح.</p>
 </section>
 <section class="panel">
  <h2>2. صلاحيات أندرويد</h2>
  <div class="checks">
   <label class="check"><input type="checkbox" id="internet" checked disabled> الإنترنت (أساسي)</label>
   <label class="check"><input type="checkbox" id="camera"> الكاميرا</label>
   <label class="check"><input type="checkbox" id="location"> الموقع الجغرافي</label>
   <label class="check"><input type="checkbox" id="notifications"> الإشعارات</label>
   <label class="check"><input type="checkbox" id="microphone"> الميكروفون</label>
   <label class="check"><input type="checkbox" id="storage"> الوصول للوسائط والصور</label>
  </div>
  <p class="hint">تحديد الصلاحية يضيف تصريح أندرويد فقط؛ وقد يحتاج المشروع نفسه إلى كود لطلب الإذن وقت الاستخدام. لا نضيف صلاحيات غير لازمة تلقائيًا.</p>
 </section>
 <section class="panel">
  <h2>3. تجهيز مشروع أندرويد</h2>
  <p>اضغط تجهيز المشروع لتنزيل ملف ZIP يحتوي على مشروع Capacitor وملفات GitHub Actions لبناء APK تلقائيًا.</p>
  <div class="actions"><button id="build">تجهيز وتنزيل مشروع Android</button><button class="secondary" id="reset">مسح الاختيارات</button></div>
  <div class="status" id="status" aria-live="polite">في انتظار رفع ملف المشروع.</div>
 </section>
 <section class="panel">
  <h2>4. كيف تحصل على APK؟</h2>
  <p class="hint">بعد تنزيل ZIP: ارفعه إلى مستودع GitHub جديد، ثم افتح تبويب Actions وشغّل سير العمل Android APK Build. عند نجاحه ستجد ملف APK في Artifacts. يلزم حساب GitHub، ولا يلزم تثبيت Android Studio على هاتفك.</p>
 </section>
 <footer>APK Maker — يعمل محليًا في متصفحك. راجع الصلاحيات قبل توزيع التطبيق.</footer>
</main>`;

const $ = id => document.getElementById(id);
const status = (msg, ok=false) => { $('status').textContent=msg; $('status').className='status'+(ok?' ok':''); };
function safe(s){return s.replace(/[^a-zA-Z0-9._-]/g,'').slice(0,50)}
function escXml(s){return s.replace(/[<>&'"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;',"'":'&apos;','"':'&quot;'}[c]))}
function manifest(name,id,perms){
 const p=['android.permission.INTERNET'];
 const map={camera:'CAMERA',location:'ACCESS_FINE_LOCATION',microphone:'RECORD_AUDIO',storage:'READ_MEDIA_IMAGES',notifications:'POST_NOTIFICATIONS'};
 for(const [k,v] of Object.entries(map)) if(perms.includes(k)) p.push('android.permission.'+v);
 return `<?xml version="1.0" encoding="utf-8"?>\n<manifest xmlns:android="http://schemas.android.com/apk/res/android"><uses-permission android:name="android.permission.INTERNET"/>${p.filter(x=>x!=='android.permission.INTERNET').map(x=>`<uses-permission android:name="${x}"/>`).join('')}<application android:allowBackup="false" android:label="${escXml(name)}" android:theme="@style/AppTheme" android:usesCleartextTraffic="false"><activity android:name=".MainActivity" android:exported="true" android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode" android:theme="@style/AppTheme"><intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter></activity></application></manifest>`;
}
$('build').addEventListener('click', async()=>{
 try{
  const f=$('project').files[0]; if(!f) return status('من فضلك اختر ملف HTML أو ZIP أولًا.');
  const name=$('appName').value.trim(); const id=$('appId').value.trim(); const version=$('version').value.trim();
  if(!name||!/^([a-zA-Z][a-zA-Z0-9_]*)(\.[a-zA-Z][a-zA-Z0-9_]*)+$/.test(id)) return status('راجع اسم التطبيق ومعرّف الحزمة. مثال: com.company.myapp');
  status('جارٍ تجهيز الملفات داخل المتصفح…');
  const zip=new JSZip(); let site;
  if(/\.zip$/i.test(f.name)){
   const incoming=await JSZip.loadAsync(f); const paths=Object.keys(incoming.files).filter(p=>!incoming.files[p].dir);
   let index=paths.find(p=>p.toLowerCase()==='index.html')||paths.find(p=>p.toLowerCase().endsWith('/index.html'));
   if(!index) return status('لم أجد index.html داخل ملف ZIP. أضف صفحة index.html ثم أعد المحاولة.');
   const prefix=index.slice(0,index.lastIndexOf('/')+1);
   for(const p of paths){if(p.startsWith(prefix)) zip.file('www/'+p.slice(prefix.length),await incoming.files[p].async('uint8array'));}
  }else{
   const html=await f.text(); zip.file('www/index.html',html);
  }
  if(!zip.file('www/index.html')) return status('تعذر العثور على صفحة البداية index.html.');
  const icon=$('icon').files[0]; if(icon) zip.file('assets/app-icon.png',await icon.arrayBuffer());
  const perms=['camera','location','microphone','storage','notifications'].filter(k=>$(k).checked);
  zip.file('capacitor.config.json',JSON.stringify({appId:id,appName:name,webDir:'www',bundledWebRuntime:false,plugins:{SplashScreen:{launchShowDuration:1800,backgroundColor:$('splash').value,showSpinner:false}}},null,2));
  zip.file('package.json',JSON.stringify({name:'android-web-wrapper',version:'1.0.0',private:true,scripts:{'build:web':'echo "Web assets are in www"','cap:sync':'cap sync android','android:open':'cap open android'},dependencies:{'@capacitor/android':'^8.0.0','@capacitor/core':'^8.0.0','@capacitor/splash-screen':'^8.0.0'},devDependencies:{'@capacitor/cli':'^8.0.0'}},null,2));
  zip.file('android-manifest-template.xml',manifest(name,id,perms));
  zip.file('README-AR.md',`# ${name}\n\n## بناء APK عبر GitHub Actions\n1. أنشئ مستودع GitHub جديدًا وارفع جميع ملفات هذا المشروع.\n2. افتح تبويب Actions وفعّل GitHub Actions.\n3. شغّل Android APK Build من Run workflow.\n4. بعد انتهاء البناء بنجاح افتح تشغيل workflow وحمّل Artifact باسم APK-debug.\n\n## البناء محليًا\nيتطلب Node.js وJava 21 وAndroid SDK:\n\`\`\`bash\nnpm install\nnpx cap add android\nnpx cap sync android\ncd android\n./gradlew assembleDebug\n\`\`\`\n\nالصلاحيات المحددة: ${perms.join(', ')||'الإنترنت فقط'}.\n\nملاحظة: تصريحات الصلاحيات لا تغني عن طلب الإذن وقت الاستخدام داخل التطبيق. اختبر الكاميرا والموقع والإشعارات على جهاز فعلي. إذا كان مشروع ZIP يستخدم مسارات مطلقة أو خادمًا خارجيًا، فقد يحتاج إلى تعديل.\n`);
          g=g.replace(/applicationId \"[^\"]+\"/, 'applicationId \"'+cfg.appId+'\"');
  zip.file('BUILD-INFO.json',JSON.stringify({appName:name,appId:id,version,permissions:perms,splashColor:$('splash').value,generatedAt:new Date().toISOString()},null,2));
  const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE'});
  const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=safe(name)||'android-project'; a.download+='.zip'; a.click(); URL.revokeObjectURL(url);
  status('تم تجهيز المشروع وتنزيله. الخطوة التالية: ارفع ZIP إلى GitHub ثم شغّل Android APK Build من Actions.',true);
 }catch(e){console.error(e);status('حدث خطأ أثناء تجهيز المشروع: '+e.message);}
});
$('reset').addEventListener('click',()=>{document.querySelectorAll('input').forEach(x=>{if(x.type==='checkbox')x.checked=x.id==='internet';else if(x.type==='file')x.value='';});$('appName').value='My Android App';$('appId').value='com.example.myapp';$('version').value='1.0.0';$('splash').value='#101827';status('تم مسح الاختيارات.');});
if('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
